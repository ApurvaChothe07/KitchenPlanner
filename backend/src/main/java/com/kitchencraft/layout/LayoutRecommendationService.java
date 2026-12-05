package com.kitchencraft.layout;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kitchencraft.dto.response.CabinetResponse;
import com.kitchencraft.dto.response.DesignDetailResponse;
import com.kitchencraft.entity.*;
import com.kitchencraft.exception.DuplicateResourceException;
import com.kitchencraft.exception.ResourceNotFoundException;
import com.kitchencraft.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

/**
 * Orchestrates deterministic room validation, layout scoring, backend AI advisory,
 * persistence of suggestion records, and safe selection into the 2D/3D editor.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class LayoutRecommendationService {

    private static final String SCORE_DISCLAIMER =
            "Scores (0-100) are indicative design suitability scores based on configurable architectural rules, not structural engineering certifications.";

    private final LayoutFeasibilityService feasibilityService;
    private final LayoutScoringService scoringService;
    private final AiLayoutClient aiLayoutClient;
    private final AiRateLimiter aiRateLimiter;
    private final LayoutStarterCabinetGenerator cabinetGenerator;

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final DesignRepository designRepository;
    private final MaterialRepository materialRepository;
    private final LayoutSuggestionRepository suggestionRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public LayoutSuggestionResponse validateLayouts(KitchenLayoutRequest request, String userEmail) {
        User user = getUserOrThrow(userEmail);
        if (request.getProjectId() != null) {
            getOwnedProjectOrThrow(request.getProjectId(), user);
        }

        RoomGeometry room = buildRoomGeometry(request);
        List<LayoutValidationResult> ranked = scoringService.scoreAndRank(
                feasibilityService.evaluateAll(room, request), room, request);

        List<KitchenLayoutSuggestion> suggestions = buildSuggestionsFromDeterministicOnly(ranked, request);
        KitchenLayoutType bestFeasible = findTopFeasible(ranked);

        return LayoutSuggestionResponse.builder()
                .projectId(request.getProjectId())
                .roomWidthMm(room.getRoomWidthMm())
                .roomLengthMm(room.getRoomLengthMm())
                .ceilingHeightMm(room.getCeilingHeightMm())
                .roomShape(room.getRoomShape())
                .recommendedLayout(bestFeasible)
                .allLayoutsInfeasible(bestFeasible == null)
                .aiStatus(LayoutSuggestionResponse.AiStatus.VALIDATION_ONLY)
                .aiMessage("Deterministic physical feasibility and clearance validation completed.")
                .scoreDisclaimer(SCORE_DISCLAIMER)
                .recommendations(suggestions)
                .generalAdvice(buildFallbackAdvice(room, bestFeasible == null))
                .missingInformation(collectMissingInformation(request))
                .assumptions(collectAssumptions(ranked))
                .generatedAt(Instant.now())
                .build();
    }

    @Transactional
    public LayoutSuggestionResponse generateSuggestions(KitchenLayoutRequest request, String userEmail) {
        User user = getUserOrThrow(userEmail);
        Project project = request.getProjectId() != null
                ? getOwnedProjectOrThrow(request.getProjectId(), user)
                : null;

        aiRateLimiter.checkRateLimit(userEmail);

        RoomGeometry room = buildRoomGeometry(request);
        List<LayoutValidationResult> ranked = scoringService.scoreAndRank(
                feasibilityService.evaluateAll(room, request), room, request);

        List<String> catalogSummary = materialRepository.findAllByActiveTrueOrderByCategoryAscNameAsc()
                .stream()
                .limit(20)
                .map(m -> String.format("%s (%s: ₹%s/%s)", m.getName(), m.getCategory(), m.getUnitPrice(), m.getUnit()))
                .toList();

        AiCallOutcome aiOutcome = aiLayoutClient.generateRecommendations(request, room, ranked, catalogSummary);
        List<KitchenLayoutSuggestion> merged = mergeDeterministicAndAi(ranked, aiOutcome, request);
        KitchenLayoutType topFeasible = findTopFeasible(ranked);

        // Enforce Java feasibility authority over AI recommendedLayout
        KitchenLayoutType finalRecommended = topFeasible;
        List<String> generalAdvice = new ArrayList<>();
        List<String> missingInfo = new ArrayList<>(collectMissingInformation(request));

        if (aiOutcome.getStatus() == LayoutSuggestionResponse.AiStatus.SUCCESS && aiOutcome.getParsedResponse() != null) {
            AiStructuredResponse ai = aiOutcome.getParsedResponse();
            if (ai.getRecommendedLayout() != null && isLayoutFeasible(ranked, ai.getRecommendedLayout())) {
                // Only accept AI's top pick if it is genuinely feasible and matches top tier
                int aiPickScore = scoreFor(ranked, ai.getRecommendedLayout());
                int topScore = scoreFor(ranked, topFeasible);
                if (topScore - aiPickScore <= 5) {
                    finalRecommended = ai.getRecommendedLayout();
                }
            }
            if (ai.getGeneralAdvice() != null) {
                generalAdvice.addAll(ai.getGeneralAdvice());
            }
            if (ai.getMissingInformation() != null) {
                for (String item : ai.getMissingInformation()) {
                    if (item != null && !item.isBlank() && !missingInfo.contains(item)) {
                        missingInfo.add(item);
                    }
                }
            }
        }
        if (generalAdvice.isEmpty()) {
            generalAdvice.addAll(buildFallbackAdvice(room, topFeasible == null));
        }

        Long savedSuggestionId = null;
        if (project != null) {
            LayoutSuggestionEntity entity = LayoutSuggestionEntity.builder()
                    .project(project)
                    .owner(user)
                    .requestPayloadJson(toJson(request))
                    .feasibilitySummaryJson(toJson(ranked))
                    .aiResponseJson(aiOutcome.getRawResponseJson())
                    .recommendationsJson(toJson(merged))
                    .recommendedLayout(finalRecommended != null ? finalRecommended.toEntityLayoutType() : null)
                    .aiProvider(aiOutcome.getProvider())
                    .aiModel(aiOutcome.getModel())
                    .aiStatus(aiOutcome.getStatus())
                    .aiLatencyMs(aiOutcome.getLatencyMs())
                    .aiTokensUsed(aiOutcome.getTokensUsed())
                    .build();
            savedSuggestionId = suggestionRepository.save(entity).getId();
        }

        return LayoutSuggestionResponse.builder()
                .suggestionId(savedSuggestionId)
                .projectId(project != null ? project.getId() : null)
                .roomWidthMm(room.getRoomWidthMm())
                .roomLengthMm(room.getRoomLengthMm())
                .ceilingHeightMm(room.getCeilingHeightMm())
                .roomShape(room.getRoomShape())
                .recommendedLayout(finalRecommended)
                .allLayoutsInfeasible(topFeasible == null)
                .aiStatus(aiOutcome.getStatus())
                .aiProvider(aiOutcome.getProvider())
                .aiModel(aiOutcome.getModel())
                .aiMessage(aiOutcome.getStatusMessage())
                .scoreDisclaimer(SCORE_DISCLAIMER)
                .recommendations(merged)
                .generalAdvice(generalAdvice)
                .missingInformation(missingInfo)
                .assumptions(collectAssumptions(ranked))
                .generatedAt(Instant.now())
                .build();
    }

    @Transactional
    public LayoutSelectionResponse selectLayout(Long projectId, LayoutSelectionRequest request, String userEmail) {
        User user = getUserOrThrow(userEmail);
        Project project = getOwnedProjectOrThrow(projectId, user);
        RoomGeometry room = buildRoomGeometry(request.getRoomRequest());

        LayoutValidationResult check = feasibilityService.evaluateSingleLayout(request.getLayoutType(), room, request.getRoomRequest());
        if (!check.isFeasible()) {
            throw new IllegalArgumentException("Cannot select infeasible layout " + request.getLayoutType().getDisplayName()
                    + ": " + String.join("; ", check.getRejectionReasons()));
        }

        List<Design> existingDesigns = designRepository.findAllByProjectIdOrderByVersionDesc(projectId);

        Design targetDesign;
        boolean createdNew;

        if (request.getTargetDesignId() != null) {
            if (!request.isConfirmOverwriteExisting()) {
                throw new DuplicateResourceException(
                        "Confirmation required: set confirmOverwriteExisting=true before overwriting an existing saved design.");
            }
            targetDesign = designRepository.findWithDetailsById(request.getTargetDesignId())
                    .orElseThrow(() -> new ResourceNotFoundException("Design not found with ID: " + request.getTargetDesignId()));
            if (!targetDesign.getProject().getId().equals(projectId)) {
                throw new AccessDeniedException("Design does not belong to project ID: " + projectId);
            }
            targetDesign.setRoomWidthMm(room.getRoomWidthMm());
            targetDesign.setRoomLengthMm(room.getRoomLengthMm());
            targetDesign.setRoomHeightMm(room.getCeilingHeightMm());
            targetDesign.setLayoutType(request.getLayoutType().toEntityLayoutType());
            if (request.getDesignName() != null && !request.getDesignName().isBlank()) {
                targetDesign.setName(request.getDesignName().trim());
            }
            targetDesign.setLayoutDataJson(buildPreservedLayoutDataJson(room, request.getSuggestionId()));
            targetDesign.getCabinets().clear();
            List<DesignCabinet> starterCabinets = cabinetGenerator.generateStarterCabinets(
                    targetDesign, request.getLayoutType(), room, request.getRoomRequest());
            starterCabinets.forEach(targetDesign::addCabinet);
            targetDesign = designRepository.save(targetDesign);
            createdNew = false;
        } else if (!existingDesigns.isEmpty() && !request.isCreateNewVersion()) {
            if (!request.isConfirmOverwriteExisting()) {
                throw new DuplicateResourceException(
                        "Project already has saved designs. Confirm overwrite or set createNewVersion=true to avoid losing work.");
            }
            Design latest = designRepository.findWithDetailsById(existingDesigns.get(0).getId()).orElseThrow();
            latest.setRoomWidthMm(room.getRoomWidthMm());
            latest.setRoomLengthMm(room.getRoomLengthMm());
            latest.setRoomHeightMm(room.getCeilingHeightMm());
            latest.setLayoutType(request.getLayoutType().toEntityLayoutType());
            latest.setLayoutDataJson(buildPreservedLayoutDataJson(room, request.getSuggestionId()));
            latest.getCabinets().clear();
            cabinetGenerator.generateStarterCabinets(latest, request.getLayoutType(), room, request.getRoomRequest())
                    .forEach(latest::addCabinet);
            targetDesign = designRepository.save(latest);
            createdNew = false;
        } else {
            int nextVersion = designRepository.findMaxVersionByProjectId(projectId).orElse(0) + 1;
            String designName = (request.getDesignName() != null && !request.getDesignName().isBlank())
                    ? request.getDesignName().trim()
                    : String.format("%s (AI Layout) - v%d", request.getLayoutType().getDisplayName(), nextVersion);

            Design newDesign = Design.builder()
                    .project(project)
                    .name(designName)
                    .version(nextVersion)
                    .roomWidthMm(room.getRoomWidthMm())
                    .roomLengthMm(room.getRoomLengthMm())
                    .roomHeightMm(room.getCeilingHeightMm())
                    .layoutType(request.getLayoutType().toEntityLayoutType())
                    .layoutDataJson(buildPreservedLayoutDataJson(room, request.getSuggestionId()))
                    .build();

            cabinetGenerator.generateStarterCabinets(newDesign, request.getLayoutType(), room, request.getRoomRequest())
                    .forEach(newDesign::addCabinet);

            targetDesign = designRepository.save(newDesign);
            createdNew = true;
        }

        if (request.getSuggestionId() != null) {
            Design finalDesign = targetDesign;
            suggestionRepository.findByIdAndProjectId(request.getSuggestionId(), projectId)
                    .ifPresent(s -> {
                        s.setSelectedLayout(request.getLayoutType().toEntityLayoutType());
                        s.setSelectedDesign(finalDesign);
                        suggestionRepository.save(s);
                    });
        }

        log.info("Selected layout [{}] for project [{}], design [{}] (createdNewVersion={})",
                request.getLayoutType(), projectId, targetDesign.getId(), createdNew);

        return LayoutSelectionResponse.builder()
                .projectId(projectId)
                .suggestionId(request.getSuggestionId())
                .selectedLayout(request.getLayoutType())
                .createdNewVersion(createdNew)
                .design(mapToDesignDetailResponse(targetDesign))
                .build();
    }

    @Transactional(readOnly = true)
    public List<LayoutSuggestionSummaryResponse> getProjectSuggestions(Long projectId, String userEmail) {
        User user = getUserOrThrow(userEmail);
        getOwnedProjectOrThrow(projectId, user);

        return suggestionRepository.findAllByProjectIdOrderByCreatedAtDesc(projectId)
                .stream()
                .map(entity -> LayoutSuggestionSummaryResponse.builder()
                        .suggestionId(entity.getId())
                        .projectId(projectId)
                        .recommendedLayout(entity.getRecommendedLayout())
                        .selectedLayout(entity.getSelectedLayout())
                        .selectedDesignId(entity.getSelectedDesign() != null ? entity.getSelectedDesign().getId() : null)
                        .aiStatus(entity.getAiStatus())
                        .aiProvider(entity.getAiProvider())
                        .aiModel(entity.getAiModel())
                        .recommendations(parseRecommendations(entity.getRecommendationsJson()))
                        .createdAt(entity.getCreatedAt())
                        .updatedAt(entity.getUpdatedAt())
                        .build())
                .toList();
    }

    // Hook method so FeasibilityService's injected rules govern RoomGeometry
    private final LayoutRulesProperties rulesProperties;

    private RoomGeometry buildRoomGeometry(KitchenLayoutRequest request) {
        return RoomGeometry.fromRequest(request, rulesProperties);
    }

    private List<KitchenLayoutSuggestion> buildSuggestionsFromDeterministicOnly(
            List<LayoutValidationResult> ranked,
            KitchenLayoutRequest request) {
        boolean needsInfo = !collectMissingInformation(request).isEmpty();
        List<KitchenLayoutSuggestion> list = new ArrayList<>();
        int rank = 1;
        for (LayoutValidationResult v : ranked) {
            list.add(KitchenLayoutSuggestion.builder()
                    .layoutType(v.getLayoutType())
                    .displayName(v.getLayoutType().getDisplayName())
                    .feasible(v.isFeasible())
                    .needsAdditionalInfo(v.isFeasible() && needsInfo)
                    .rank(rank++)
                    .score(v.getDeterministicScore())
                    .scoreBreakdown(v.getScoreBreakdown())
                    .reason(buildDeterministicReason(v))
                    .advantages(defaultAdvantages(v))
                    .disadvantages(defaultDisadvantages(v))
                    .budgetFit(v.getBudgetFit())
                    .pricingAvailable(v.isPricingAvailable())
                    .estimatedCostInr(v.getEstimatedCostInr())
                    .pricingNote(v.getPricingNote())
                    .activeWalls(v.getActiveWalls())
                    .usableRunLengthMm(v.getUsableRunLengthMm())
                    .aisleClearanceMm(v.getAisleClearanceMm())
                    .islandClearanceMm(v.getIslandClearanceMm())
                    .warnings(new ArrayList<>(v.getWarnings()))
                    .assumptions(v.getAssumptions())
                    .build());
        }
        return list;
    }

    private List<KitchenLayoutSuggestion> mergeDeterministicAndAi(
            List<LayoutValidationResult> ranked,
            AiCallOutcome aiOutcome,
            KitchenLayoutRequest request) {

        List<KitchenLayoutSuggestion> base = buildSuggestionsFromDeterministicOnly(ranked, request);
        if (aiOutcome.getStatus() != LayoutSuggestionResponse.AiStatus.SUCCESS || aiOutcome.getParsedResponse() == null) {
            return base;
        }

        Map<KitchenLayoutType, AiStructuredResponse.AiLayoutItem> aiByType = new EnumMap<>(KitchenLayoutType.class);
        for (AiStructuredResponse.AiLayoutItem item : aiOutcome.getParsedResponse().getRecommendations()) {
            if (item != null && item.getLayoutType() != null) {
                aiByType.put(item.getLayoutType(), item);
            }
        }

        for (KitchenLayoutSuggestion s : base) {
            AiStructuredResponse.AiLayoutItem aiItem = aiByType.get(s.getLayoutType());
            if (aiItem == null) {
                continue;
            }

            // Never allow AI to mark a physically infeasible layout as feasible
            if (!s.isFeasible() && aiItem.isFeasible()) {
                s.getWarnings().add("AI commentary suggested feasibility, overridden by deterministic Java physical geometry constraints.");
                continue;
            }

            if (aiItem.getReason() != null && !aiItem.getReason().isBlank()) {
                s.setReason(s.isFeasible()
                        ? aiItem.getReason().trim()
                        : s.getReason() + " (AI note: " + aiItem.getReason().trim() + ")");
            }
            if (aiItem.getAdvantages() != null && !aiItem.getAdvantages().isEmpty()) {
                s.setAdvantages(aiItem.getAdvantages());
            }
            if (aiItem.getDisadvantages() != null && !aiItem.getDisadvantages().isEmpty()) {
                s.setDisadvantages(aiItem.getDisadvantages());
            }
            if (aiItem.getWarnings() != null) {
                for (String w : aiItem.getWarnings()) {
                    if (w != null && !w.isBlank() && !s.getWarnings().contains(w)) {
                        s.getWarnings().add(w);
                    }
                }
            }
        }
        return base;
    }

    private String buildDeterministicReason(LayoutValidationResult v) {
        if (!v.isFeasible()) {
            return "Rejected: " + String.join(" ", v.getRejectionReasons());
        }
        return String.format("Feasible for room geometry with %d mm usable counter run across %s.",
                v.getUsableRunLengthMm(), String.join(" + ", v.getActiveWalls()));
    }

    private List<String> defaultAdvantages(LayoutValidationResult v) {
        if (!v.isFeasible()) return Collections.emptyList();
        return switch (v.getLayoutType()) {
            case STRAIGHT -> List.of("Compact single-wall plumbing & electrical routing", "Maximizes open floor circulation");
            case L_SHAPED -> List.of("Efficient ergonomic work triangle", "Adapts cleanly to open-plan spaces");
            case U_SHAPED -> List.of("Maximum counter prep surface & storage capacity", "Dedicated cooking, washing, and pantry zones");
            case PARALLEL -> List.of("Two opposing work stations minimize walking distance", "High storage efficiency without corner blind spots");
            case ISLAND -> List.of("Dedicated center prep & social dining island", "Generous multi-cook workflow circulation");
        };
    }

    private List<String> defaultDisadvantages(LayoutValidationResult v) {
        if (!v.isFeasible()) {
            return v.getRejectionReasons();
        }
        return switch (v.getLayoutType()) {
            case STRAIGHT -> List.of("Limited simultaneous multi-cook counter space");
            case L_SHAPED -> List.of("Corner cabinet junction needs magic-corner or carousel hardware");
            case U_SHAPED -> List.of("Two corners increase hardware cost; requires wider room width");
            case PARALLEL -> List.of("Not suited for dining seating inside the galley aisle");
            case ISLAND -> List.of("Requires larger floor area and higher cabinetry/countertop budget");
        };
    }

    private KitchenLayoutType findTopFeasible(List<LayoutValidationResult> ranked) {
        return ranked.stream()
                .filter(LayoutValidationResult::isFeasible)
                .map(LayoutValidationResult::getLayoutType)
                .findFirst()
                .orElse(null);
    }

    private boolean isLayoutFeasible(List<LayoutValidationResult> ranked, KitchenLayoutType type) {
        return ranked.stream().anyMatch(r -> r.getLayoutType() == type && r.isFeasible());
    }

    private int scoreFor(List<LayoutValidationResult> ranked, KitchenLayoutType type) {
        if (type == null) return 0;
        return ranked.stream()
                .filter(r -> r.getLayoutType() == type)
                .mapToInt(LayoutValidationResult::getDeterministicScore)
                .findFirst()
                .orElse(0);
    }

    private List<String> collectMissingInformation(KitchenLayoutRequest request) {
        List<String> missing = new ArrayList<>();
        if (request.getUtilityPoints() == null || request.getUtilityPoints().isEmpty()) {
            missing.add("Plumbing, electrical, and gas connection positions were not specified; sink/hob placement is provisional.");
        }
        if (request.getBudgetMax() == null && request.getBudgetMin() == null) {
            missing.add("Customer budget range was not provided; budget suitability could not be scored against a target.");
        }
        if (request.getRequiredAppliances() == null || request.getRequiredAppliances().isEmpty()) {
            missing.add("Required appliances were not explicitly checked; assumed standard sink + hob + tall pantry footprint.");
        }
        return missing;
    }

    private List<String> collectAssumptions(List<LayoutValidationResult> ranked) {
        if (ranked.isEmpty()) return Collections.emptyList();
        return ranked.get(0).getAssumptions();
    }

    private List<String> buildFallbackAdvice(RoomGeometry room, boolean allInfeasible) {
        if (allInfeasible) {
            return List.of(
                    "No standard kitchen layout satisfies the configured minimum clearances and obstacle buffers for these exact dimensions.",
                    "Try reducing door swing obstructions, shortening required appliance list, or widening the room dimensions."
            );
        }
        List<String> advice = new ArrayList<>();
        advice.add("Keep at least 900 mm clearance in front of appliances and door openings for safe workflow.");
        if (!room.getOpenings().isEmpty()) {
            advice.add("Place sink workstations beneath high-sill windows where natural light and ventilation are available.");
        }
        return advice;
    }

    private String buildPreservedLayoutDataJson(RoomGeometry room, Long suggestionId) {
        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("savedAt", Instant.now().toString());
        meta.put("origin", "TOP_LEFT_MM");
        meta.put("roomShape", room.getRoomShape());
        meta.put("openings", room.getOpenings());
        meta.put("obstacles", room.getObstacles());
        meta.put("utilityPoints", room.getUtilityPoints());
        if (suggestionId != null) {
            meta.put("sourceSuggestionId", suggestionId);
        }
        return toJson(meta);
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Failed to serialize layout JSON payload", e);
        }
    }

    private List<KitchenLayoutSuggestion> parseRecommendations(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private User getUserOrThrow(String email) {
        return userRepository.findByEmail(email.toLowerCase().trim())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
    }

    private Project getOwnedProjectOrThrow(Long projectId, User user) {
        Project project = projectRepository.findWithOwnerById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with ID: " + projectId));
        if (!project.getOwner().getId().equals(user.getId())) {
            throw new AccessDeniedException("You do not have permission to access project with ID: " + projectId);
        }
        return project;
    }

    private DesignDetailResponse mapToDesignDetailResponse(Design design) {
        List<CabinetResponse> cabinetResponses = design.getCabinets() != null
                ? design.getCabinets().stream().map(cab -> CabinetResponse.builder()
                        .id(cab.getId())
                        .designId(design.getId())
                        .cabinetType(cab.getCabinetType())
                        .widthMm(cab.getWidthMm())
                        .depthMm(cab.getDepthMm())
                        .heightMm(cab.getHeightMm())
                        .posX(cab.getPosX())
                        .posY(cab.getPosY())
                        .posZ(cab.getPosZ())
                        .rotation(cab.getRotation())
                        .carcassMaterial(cab.getCarcassMaterial())
                        .shutterMaterial(cab.getShutterMaterial())
                        .finishColor(cab.getFinishColor())
                        .notes(cab.getNotes())
                        .createdAt(cab.getCreatedAt())
                        .updatedAt(cab.getUpdatedAt())
                        .build()).toList()
                : Collections.emptyList();

        return DesignDetailResponse.builder()
                .id(design.getId())
                .projectId(design.getProject().getId())
                .name(design.getName())
                .version(design.getVersion())
                .roomWidthMm(design.getRoomWidthMm())
                .roomLengthMm(design.getRoomLengthMm())
                .roomHeightMm(design.getRoomHeightMm())
                .layoutType(design.getLayoutType())
                .layoutDataJson(design.getLayoutDataJson())
                .cabinets(cabinetResponses)
                .createdAt(design.getCreatedAt())
                .updatedAt(design.getUpdatedAt())
                .build();
    }
}
