package com.kitchencraft.layout;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kitchencraft.entity.Material;
import com.kitchencraft.entity.MaterialCategory;
import com.kitchencraft.entity.MaterialUnit;
import com.kitchencraft.repository.DesignRepository;
import com.kitchencraft.repository.MaterialRepository;
import com.kitchencraft.repository.ProjectRepository;
import com.kitchencraft.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.net.SocketTimeoutException;
import java.util.List;
import java.util.Optional;

import org.springframework.http.ResponseEntity;
import org.springframework.web.client.ResourceAccessException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LayoutEngineAndAiUnitTest {

    private LayoutRulesProperties rules;
    private LayoutFeasibilityService feasibilityService;
    private LayoutScoringService scoringService;
    private ObjectMapper objectMapper;

    @Mock
    private MaterialRepository materialRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private DesignRepository designRepository;

    @Mock
    private LayoutSuggestionRepository suggestionRepository;

    @BeforeEach
    void setUp() {
        rules = new LayoutRulesProperties();
        objectMapper = new ObjectMapper();
        feasibilityService = new LayoutFeasibilityService(rules, materialRepository);
        scoringService = new LayoutScoringService(rules);

        lenient().when(materialRepository.findAllByActiveTrueOrderByCategoryAscNameAsc()).thenReturn(List.of(
                Material.builder().name("BWR Plywood").category(MaterialCategory.CARCASS).unit(MaterialUnit.SQFT).unitPrice(new BigDecimal("95.00")).active(true).build(),
                Material.builder().name("Acrylic").category(MaterialCategory.SHUTTER).unit(MaterialUnit.SQFT).unitPrice(new BigDecimal("220.00")).active(true).build(),
                Material.builder().name("Granite").category(MaterialCategory.COUNTERTOP).unit(MaterialUnit.SQFT).unitPrice(new BigDecimal("260.00")).active(true).build()
        ));
    }

    @Test
    @DisplayName("1. Valid rectangular room yields feasible layouts with scores and rankings")
    void shouldEvaluateValidRectangularRoom() {
        KitchenLayoutRequest req = baseRequest(4500.0, 3600.0, 2800.0, MeasurementUnit.MM);
        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        List<LayoutValidationResult> ranked = scoringService.scoreAndRank(feasibilityService.evaluateAll(room, req), room, req);

        assertThat(room.getRoomWidthMm()).isEqualTo(4500);
        assertThat(ranked).hasSize(5);
        assertThat(ranked.stream().filter(LayoutValidationResult::isFeasible)).isNotEmpty();
        assertThat(ranked.get(0).isFeasible()).isTrue();
        for (int i = 0; i < ranked.size() - 1; i++) {
            LayoutValidationResult current = ranked.get(i);
            LayoutValidationResult next = ranked.get(i + 1);
            if (current.isFeasible() == next.isFeasible()) {
                assertThat(current.getDeterministicScore()).isGreaterThanOrEqualTo(next.getDeterministicScore());
            } else {
                assertThat(current.isFeasible()).isTrue();
            }
        }
    }

    @Test
    @DisplayName("2. Very small room restricts larger layouts while evaluating clearance")
    void shouldRestrictLargeLayoutsInVerySmallRoom() {
        KitchenLayoutRequest req = baseRequest(1800.0, 1700.0, 2600.0, MeasurementUnit.MM);
        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        List<LayoutValidationResult> results = feasibilityService.evaluateAll(room, req);

        LayoutValidationResult uShape = findByType(results, KitchenLayoutType.U_SHAPED);
        LayoutValidationResult island = findByType(results, KitchenLayoutType.ISLAND);
        LayoutValidationResult parallel = findByType(results, KitchenLayoutType.PARALLEL);

        assertThat(uShape.isFeasible()).isFalse();
        assertThat(island.isFeasible()).isFalse();
        assertThat(parallel.isFeasible()).isFalse();
    }

    @Test
    @DisplayName("3. Invalid room dimensions throw IllegalArgumentException")
    void shouldRejectInvalidRoomDimensions() {
        KitchenLayoutRequest tooSmall = baseRequest(800.0, 2000.0, 2800.0, MeasurementUnit.MM);
        assertThatThrownBy(() -> RoomGeometry.fromRequest(tooSmall, rules))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("between");

        KitchenLayoutRequest negativeBudget = baseRequest(4000.0, 3500.0, 2800.0, MeasurementUnit.MM);
        negativeBudget.setBudgetMin(new BigDecimal("500000"));
        negativeBudget.setBudgetMax(new BigDecimal("200000"));
        assertThatThrownBy(() -> RoomGeometry.fromRequest(negativeBudget, rules))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Minimum budget");
    }

    @Test
    @DisplayName("4. Feet-to-millimetres conversion computes exact mm geometry")
    void shouldConvertFeetToMillimetresAccurately() {
        KitchenLayoutRequest req = baseRequest(15.0, 12.0, 9.0, MeasurementUnit.FEET);
        RoomGeometry room = RoomGeometry.fromRequest(req, rules);

        assertThat(room.getRoomWidthMm()).isEqualTo(4572);
        assertThat(room.getRoomLengthMm()).isEqualTo(3658);
        assertThat(room.getCeilingHeightMm()).isEqualTo(2743);
    }

    @Test
    @DisplayName("5. Door obstruction reduces usable wall segments")
    void shouldAccountForDoorObstruction() {
        KitchenLayoutRequest req = baseRequest(3000.0, 3000.0, 2800.0, MeasurementUnit.MM);
        req.setOpenings(List.of(
                KitchenLayoutRequest.OpeningInput.builder()
                        .type(KitchenLayoutRequest.OpeningType.DOOR)
                        .wall(KitchenLayoutRequest.WallSide.TOP)
                        .offsetMm(900)
                        .widthMm(1000)
                        .heightMm(2100)
                        .build()
        ));

        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        // TOP wall 3000mm split by 1000mm door + buffer -> largest contiguous segment <= 900mm
        assertThat(room.getLargestContiguousWallMm(KitchenLayoutRequest.WallSide.TOP)).isLessThan(1000);
    }

    @Test
    @DisplayName("6. High-sill window preserves floor wall run while low-sill window blocks base run")
    void shouldDifferentiateWindowSillHeights() {
        KitchenLayoutRequest highWindow = baseRequest(3600.0, 3000.0, 2800.0, MeasurementUnit.MM);
        highWindow.setOpenings(List.of(
                KitchenLayoutRequest.OpeningInput.builder()
                        .type(KitchenLayoutRequest.OpeningType.WINDOW)
                        .wall(KitchenLayoutRequest.WallSide.TOP)
                        .offsetMm(1000)
                        .widthMm(1200)
                        .sillHeightMm(1000)
                        .build()
        ));
        RoomGeometry highRoom = RoomGeometry.fromRequest(highWindow, rules);
        assertThat(highRoom.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.TOP)).isEqualTo(3600);

        KitchenLayoutRequest lowWindow = baseRequest(3600.0, 3000.0, 2800.0, MeasurementUnit.MM);
        lowWindow.setOpenings(List.of(
                KitchenLayoutRequest.OpeningInput.builder()
                        .type(KitchenLayoutRequest.OpeningType.WINDOW)
                        .wall(KitchenLayoutRequest.WallSide.TOP)
                        .offsetMm(1000)
                        .widthMm(1200)
                        .sillHeightMm(400)
                        .build()
        ));
        RoomGeometry lowRoom = RoomGeometry.fromRequest(lowWindow, rules);
        assertThat(lowRoom.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.TOP)).isLessThan(3600);
    }

    @Test
    @DisplayName("7. Pillar obstruction blocks wall segment or central island placement")
    void shouldDetectPillarObstruction() {
        KitchenLayoutRequest req = baseRequest(5000.0, 4500.0, 2800.0, MeasurementUnit.MM);
        req.setObstacles(List.of(
                KitchenLayoutRequest.ObstacleInput.builder()
                        .type(KitchenLayoutRequest.ObstacleType.PILLAR)
                        .posXMm(2100)
                        .posYMm(1700)
                        .widthMm(450)
                        .depthMm(450)
                        .build()
        ));

        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        LayoutValidationResult island = feasibilityService.evaluateSingleLayout(KitchenLayoutType.ISLAND, room, req);
        assertThat(island.isFeasible()).isFalse();
        assertThat(String.join(" ", island.getRejectionReasons())).containsIgnoringCase("pillar");
    }

    @Test
    @DisplayName("8. L-shaped layout feasibility check")
    void shouldEvaluateLShapedFeasibility() {
        KitchenLayoutRequest req = baseRequest(3500.0, 3000.0, 2800.0, MeasurementUnit.MM);
        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        LayoutValidationResult lShape = feasibilityService.evaluateSingleLayout(KitchenLayoutType.L_SHAPED, room, req);
        assertThat(lShape.isFeasible()).isTrue();
    }

    @Test
    @DisplayName("9. U-shaped layout feasibility check")
    void shouldEvaluateUShapedFeasibility() {
        KitchenLayoutRequest req = baseRequest(3200.0, 3200.0, 2800.0, MeasurementUnit.MM);
        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        LayoutValidationResult uShape = feasibilityService.evaluateSingleLayout(KitchenLayoutType.U_SHAPED, room, req);
        assertThat(uShape.isFeasible()).isTrue();
        assertThat(uShape.getAisleClearanceMm()).isGreaterThanOrEqualTo(rules.getMinUShapeAisleMm());
    }

    @Test
    @DisplayName("10. Parallel layout feasibility check")
    void shouldEvaluateParallelFeasibility() {
        KitchenLayoutRequest req = baseRequest(2600.0, 3600.0, 2800.0, MeasurementUnit.MM);
        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        LayoutValidationResult parallel = feasibilityService.evaluateSingleLayout(KitchenLayoutType.PARALLEL, room, req);
        assertThat(parallel.isFeasible()).isTrue();
        assertThat(parallel.getAisleClearanceMm()).isEqualTo(1400);
    }

    @Test
    @DisplayName("11. Island layout rejected due to insufficient clearance")
    void shouldRejectIslandWhenClearanceInsufficient() {
        KitchenLayoutRequest req = baseRequest(3200.0, 3000.0, 2800.0, MeasurementUnit.MM);
        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        LayoutValidationResult island = feasibilityService.evaluateSingleLayout(KitchenLayoutType.ISLAND, room, req);

        assertThat(island.isFeasible()).isFalse();
        assertThat(island.getRejectionReasons()).isNotEmpty();
    }

    @Test
    @DisplayName("12. All layouts infeasible returns informative guidance")
    void shouldHandleAllLayoutsInfeasible() {
        KitchenLayoutRequest req = baseRequest(1600.0, 1600.0, 2400.0, MeasurementUnit.MM);
        req.setRequiredAppliances(List.of(
                KitchenLayoutRequest.ApplianceType.REFRIGERATOR,
                KitchenLayoutRequest.ApplianceType.SINK,
                KitchenLayoutRequest.ApplianceType.HOB,
                KitchenLayoutRequest.ApplianceType.DISHWASHER
        ));
        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        List<LayoutValidationResult> ranked = scoringService.scoreAndRank(feasibilityService.evaluateAll(room, req), room, req);

        assertThat(ranked).allMatch(r -> !r.isFeasible());
        assertThat(ranked).allMatch(r -> r.getDeterministicScore() <= 35);
    }

    @Test
    @DisplayName("13. AI provider timeout returns TIMEOUT gracefully without retrying or crashing")
    void shouldHandleAiProviderTimeout() {
        AiProviderProperties aiProps = configuredAiProps();
        OpenAiCompatibleAiLayoutClient.JsonHttpTransport timeoutTransport = (url, key, body, timeout) -> {
            throw new ResourceAccessException("Read timed out", new SocketTimeoutException("Read timed out"));
        };

        OpenAiCompatibleAiLayoutClient client = new OpenAiCompatibleAiLayoutClient(aiProps, objectMapper, timeoutTransport);
        KitchenLayoutRequest req = baseRequest(4500.0, 3600.0, 2800.0, MeasurementUnit.MM);
        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        AiCallOutcome outcome = client.generateRecommendations(req, room, feasibilityService.evaluateAll(room, req), List.of());

        assertThat(outcome.getStatus()).isEqualTo(LayoutSuggestionResponse.AiStatus.TIMEOUT);
        assertThat(outcome.getStatusMessage()).containsIgnoringCase("timed out");
    }

    @Test
    @DisplayName("14. Malformed AI JSON returns INVALID_RESPONSE gracefully")
    void shouldHandleMalformedAiJson() {
        AiProviderProperties aiProps = configuredAiProps();
        OpenAiCompatibleAiLayoutClient.JsonHttpTransport malformedTransport = (url, key, body, timeout) ->
                ResponseEntity.ok("""
                        {"choices":[{"message":{"content":"{not valid json!!!"}}]}
                        """);

        OpenAiCompatibleAiLayoutClient client = new OpenAiCompatibleAiLayoutClient(aiProps, objectMapper, malformedTransport);
        KitchenLayoutRequest req = baseRequest(4500.0, 3600.0, 2800.0, MeasurementUnit.MM);
        RoomGeometry room = RoomGeometry.fromRequest(req, rules);
        AiCallOutcome outcome = client.generateRecommendations(req, room, feasibilityService.evaluateAll(room, req), List.of());

        assertThat(outcome.getStatus()).isEqualTo(LayoutSuggestionResponse.AiStatus.INVALID_RESPONSE);
    }

    @Test
    @DisplayName("15. AI response contradicting Java feasibility results is overridden by deterministic engine")
    void shouldPreventAiFromOverridingJavaFeasibility() {
        com.kitchencraft.entity.User user = com.kitchencraft.entity.User.builder()
                .id(1L).email("designer@kitchencraft.com").fullName("Designer").passwordHash("x").build();
        when(userRepository.findByEmail("designer@kitchencraft.com")).thenReturn(Optional.of(user));

        AiLayoutClient contradictingClient = (request, room, results, catalog) -> AiCallOutcome.builder()
                .status(LayoutSuggestionResponse.AiStatus.SUCCESS)
                .provider("mock")
                .model("mock-model")
                .parsedResponse(AiStructuredResponse.builder()
                        .recommendedLayout(KitchenLayoutType.ISLAND)
                        .recommendations(List.of(
                                AiStructuredResponse.AiLayoutItem.builder()
                                        .layoutType(KitchenLayoutType.ISLAND)
                                        .feasible(true)
                                        .score(99)
                                        .rank(1)
                                        .reason("Island looks stylish!")
                                        .build()
                        ))
                        .build())
                .build();

        AiProviderProperties aiProps = configuredAiProps();
        LayoutRecommendationService service = new LayoutRecommendationService(
                feasibilityService,
                scoringService,
                contradictingClient,
                new AiRateLimiter(aiProps),
                new LayoutStarterCabinetGenerator(rules),
                userRepository,
                projectRepository,
                designRepository,
                materialRepository,
                suggestionRepository,
                objectMapper,
                rules
        );

        // Compact room where ISLAND is physically impossible
        KitchenLayoutRequest req = baseRequest(3000.0, 2800.0, 2800.0, MeasurementUnit.MM);
        LayoutSuggestionResponse resp = service.generateSuggestions(req, "designer@kitchencraft.com");

        assertThat(resp.getRecommendedLayout()).isNotEqualTo(KitchenLayoutType.ISLAND);
        KitchenLayoutSuggestion islandCard = resp.getRecommendations().stream()
                .filter(r -> r.getLayoutType() == KitchenLayoutType.ISLAND)
                .findFirst().orElseThrow();
        assertThat(islandCard.isFeasible()).isFalse();
        assertThat(islandCard.getScore()).isLessThanOrEqualTo(35);
        assertThat(String.join(" ", islandCard.getWarnings())).containsIgnoringCase("overridden");
    }

    private KitchenLayoutRequest baseRequest(Double w, Double l, Double h, MeasurementUnit unit) {
        return KitchenLayoutRequest.builder()
                .roomWidth(w)
                .roomLength(l)
                .ceilingHeight(h)
                .unit(unit)
                .roomShape(KitchenLayoutRequest.RoomShape.RECTANGULAR)
                .requiredAppliances(List.of(
                        KitchenLayoutRequest.ApplianceType.SINK,
                        KitchenLayoutRequest.ApplianceType.HOB
                ))
                .build();
    }

    private LayoutValidationResult findByType(List<LayoutValidationResult> list, KitchenLayoutType type) {
        return list.stream().filter(r -> r.getLayoutType() == type).findFirst().orElseThrow();
    }

    private AiProviderProperties configuredAiProps() {
        AiProviderProperties p = new AiProviderProperties();
        p.setEnabled(true);
        p.setApiKey("test-key-never-logged");
        p.setBaseUrl("https://api.example.com/v1");
        p.setModel("test-model");
        p.setTimeoutSeconds(5);
        return p;
    }
}
