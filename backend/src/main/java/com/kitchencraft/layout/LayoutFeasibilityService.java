package com.kitchencraft.layout;

import com.kitchencraft.entity.Material;
import com.kitchencraft.entity.MaterialCategory;
import com.kitchencraft.repository.MaterialRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

/**
 * Deterministic architectural geometry, clearance, storage, and material-budget evaluator.
 * Evaluates physical feasibility in Java so the LLM cannot invent dimensions or override constraints.
 */
@Service
@RequiredArgsConstructor
public class LayoutFeasibilityService {

    private static final BigDecimal MM2_TO_SQFT = new BigDecimal("92903.04");
    private static final BigDecimal LABOR_AND_WASTAGE_FACTOR = new BigDecimal("1.23"); // 5% wastage + 10% labor + 8% install

    private final LayoutRulesProperties rules;
    private final MaterialRepository materialRepository;

    public List<LayoutValidationResult> evaluateAll(RoomGeometry room, KitchenLayoutRequest request) {
        List<Material> activeMaterials = materialRepository.findAllByActiveTrueOrderByCategoryAscNameAsc();
        CatalogRates catalogRates = resolveCatalogRates(activeMaterials, request);

        List<LayoutValidationResult> results = new ArrayList<>();
        for (KitchenLayoutType type : KitchenLayoutType.values()) {
            results.add(evaluateSingleLayout(type, room, request, catalogRates));
        }
        return results;
    }

    public LayoutValidationResult evaluateSingleLayout(
            KitchenLayoutType type,
            RoomGeometry room,
            KitchenLayoutRequest request) {
        List<Material> activeMaterials = materialRepository.findAllByActiveTrueOrderByCategoryAscNameAsc();
        CatalogRates catalogRates = resolveCatalogRates(activeMaterials, request);
        return evaluateSingleLayout(type, room, request, catalogRates);
    }

    private LayoutValidationResult evaluateSingleLayout(
            KitchenLayoutType type,
            RoomGeometry room,
            KitchenLayoutRequest request,
            CatalogRates catalogRates) {

        int requiredRunMm = computeRequiredRunLengthMm(request);
        int counterDepth = rules.getCounterDepthMm();

        List<String> rejectionReasons = new ArrayList<>();
        List<String> warnings = new ArrayList<>(room.getGeometryWarnings());
        List<String> assumptions = buildActiveRuleAssumptions();

        List<String> activeWalls = new ArrayList<>();
        int usableRunMm = 0;
        Integer aisleClearanceMm = null;
        Integer islandClearanceMm = null;
        boolean feasible = true;

        switch (type) {
            case STRAIGHT -> {
                BestWall best = findBestSingleWall(room);
                usableRunMm = best.usableMm();
                if (best.wall() != null) {
                    activeWalls.add(best.wall().name());
                }
                if (best.wall() == null || usableRunMm < Math.max(rules.getMinWallRunMm(), requiredRunMm)) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "Best single usable wall run is %d mm (%s), below required %d mm for requested appliances & prep buffer.",
                            usableRunMm,
                            best.wall() != null ? best.wall().name() + " wall" : "no unblocked wall",
                            Math.max(rules.getMinWallRunMm(), requiredRunMm)));
                } else {
                    int remainingDepth = (best.wall() == KitchenLayoutRequest.WallSide.TOP || best.wall() == KitchenLayoutRequest.WallSide.BOTTOM)
                            ? room.getRoomLengthMm() - counterDepth
                            : room.getRoomWidthMm() - counterDepth;
                    aisleClearanceMm = remainingDepth;
                    if (remainingDepth < rules.getMinParallelAisleMm()) {
                        feasible = false;
                        rejectionReasons.add(String.format(
                                "Remaining front clearance (%d mm) is below configured walkway minimum (%d mm).",
                                remainingDepth, rules.getMinParallelAisleMm()));
                    }
                    if (best.wall() != KitchenLayoutRequest.WallSide.TOP) {
                        warnings.add(String.format(
                                "Best unblocked wall is %s (%d mm); starter 2D template defaults to TOP wall and may require rotation in editor.",
                                best.wall().name(), usableRunMm));
                    }
                }
            }
            case L_SHAPED -> {
                AdjacentPair bestPair = findBestAdjacentWallPair(room);
                usableRunMm = bestPair.combinedUsableMm();
                activeWalls.add(bestPair.wallA().name());
                activeWalls.add(bestPair.wallB().name());

                int minLeg = Math.max(900, rules.getMinModuleSegmentMm() * 2);
                if (bestPair.legAMm() < minLeg || bestPair.legBMm() < minLeg) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "Adjoining walls (%s: %d mm, %s: %d mm) do not both meet minimum %d mm leg clearance after openings/pillars.",
                            bestPair.wallA().name(), bestPair.legAMm(),
                            bestPair.wallB().name(), bestPair.legBMm(), minLeg));
                }
                if (usableRunMm < requiredRunMm) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "Combined usable L-shaped run (%d mm) is below required %d mm.",
                            usableRunMm, requiredRunMm));
                }
                int clearX = room.getRoomWidthMm() - counterDepth;
                int clearY = room.getRoomLengthMm() - counterDepth;
                aisleClearanceMm = Math.min(clearX, clearY);
                if (aisleClearanceMm < rules.getMinParallelAisleMm()) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "Working clearance (%d mm) inside the L-corner is below minimum %d mm.",
                            aisleClearanceMm, rules.getMinParallelAisleMm()));
                }
            }
            case U_SHAPED -> {
                UShapeCandidate bestU = findBestUShape(room, counterDepth);
                usableRunMm = bestU.combinedUsableMm();
                aisleClearanceMm = bestU.aisleMm();
                bestU.walls().forEach(w -> activeWalls.add(w.name()));

                if (aisleClearanceMm < rules.getMinUShapeAisleMm()) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "Interior U-shaped aisle width (%d mm) between opposing counters is narrower than configured minimum %d mm.",
                            aisleClearanceMm, rules.getMinUShapeAisleMm()));
                }
                if (bestU.minLegMm() < 900) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "One or more U-shape walls is restricted to %d mm (< 900 mm minimum per run) due to openings/pillars.",
                            bestU.minLegMm()));
                }
                if (usableRunMm < requiredRunMm) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "Combined U-shaped usable run (%d mm) is below required %d mm.",
                            usableRunMm, requiredRunMm));
                }
            }
            case PARALLEL -> {
                ParallelCandidate bestP = findBestParallel(room, counterDepth);
                usableRunMm = bestP.combinedUsableMm();
                aisleClearanceMm = bestP.aisleMm();
                activeWalls.add(bestP.wallA().name());
                activeWalls.add(bestP.wallB().name());

                if (aisleClearanceMm < rules.getMinParallelAisleMm()) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "Parallel aisle width (%d mm) between opposing counters is below configured minimum %d mm.",
                            aisleClearanceMm, rules.getMinParallelAisleMm()));
                }
                if (bestP.minLegMm() < 1200) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "Opposing parallel runs require at least 1200 mm usable wall on each side (shortest usable side is %d mm).",
                            bestP.minLegMm()));
                }
                if (usableRunMm < requiredRunMm) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "Combined parallel wall run (%d mm) is below required %d mm.",
                            usableRunMm, requiredRunMm));
                }
            }
            case ISLAND -> {
                IslandCheck islandCheck = evaluateIslandFeasibility(room, counterDepth);
                usableRunMm = islandCheck.totalUsableMm();
                aisleClearanceMm = islandCheck.frontClearanceMm();
                islandClearanceMm = islandCheck.minPerimeterClearanceMm();
                activeWalls.addAll(islandCheck.activeWalls());

                if (!islandCheck.feasible()) {
                    feasible = false;
                    rejectionReasons.addAll(islandCheck.reasons());
                }
                if (usableRunMm < requiredRunMm) {
                    feasible = false;
                    rejectionReasons.add(String.format(
                            "Perimeter plus island run (%d mm) is below required %d mm.",
                            usableRunMm, requiredRunMm));
                }
            }
        }

        // Plumbing / electrical / gas proximity advisory notes
        appendUtilityWarnings(type, room, warnings);

        boolean accommodatesAppliances = feasible && usableRunMm >= requiredRunMm;
        boolean meetsStorage = checkStorageCapacity(type, usableRunMm, request.getStorageRequirement());
        if (feasible && !meetsStorage) {
            warnings.add(String.format("%s provides limited run length (%d mm) for %s storage preference; consider full-height tall units.",
                    type.getDisplayName(), usableRunMm, request.getStorageRequirement()));
        }

        // Deterministic pricing using database catalog rates only (never fabricated)
        EstimateResult estimate = computeCatalogEstimate(type, usableRunMm, requiredRunMm, request, catalogRates);
        LayoutValidationResult.BudgetFitStatus budgetFit = evaluateBudgetFit(estimate, request);
        if (feasible && budgetFit == LayoutValidationResult.BudgetFitStatus.OVER_BUDGET) {
            warnings.add(String.format(
                    "Indicative baseline cost (₹%s) exceeds maximum budget (₹%s); consider economical carcass/shutter finishes.",
                    estimate.cost(), request.getBudgetMax().setScale(0, RoundingMode.HALF_UP)));
        }

        return LayoutValidationResult.builder()
                .layoutType(type)
                .feasible(feasible)
                .activeWalls(activeWalls)
                .usableRunLengthMm(usableRunMm)
                .requiredRunLengthMm(requiredRunMm)
                .aisleClearanceMm(aisleClearanceMm)
                .islandClearanceMm(islandClearanceMm)
                .accommodatesAllAppliances(accommodatesAppliances)
                .meetsStorageRequirement(meetsStorage)
                .budgetFit(budgetFit)
                .pricingAvailable(estimate.available())
                .estimatedCostInr(estimate.cost())
                .pricingNote(estimate.note())
                .rejectionReasons(rejectionReasons)
                .warnings(warnings)
                .assumptions(assumptions)
                .build();
    }

    private int computeRequiredRunLengthMm(KitchenLayoutRequest request) {
        int totalMm = 0;
        List<KitchenLayoutRequest.ApplianceType> appliances = request.getRequiredAppliances() != null
                ? request.getRequiredAppliances()
                : Collections.emptyList();

        for (KitchenLayoutRequest.ApplianceType app : appliances) {
            totalMm += switch (app) {
                case REFRIGERATOR -> 700;
                case SINK, HOB -> 900;
                case DISHWASHER, OVEN -> 600;
                case CHIMNEY, MICROWAVE -> 0; // Overhead / built-in above counter
            };
        }

        int prepAndStorageBuffer = switch (request.getStorageRequirement() != null
                ? request.getStorageRequirement()
                : KitchenLayoutRequest.StorageRequirement.MEDIUM) {
            case LOW -> 600;
            case MEDIUM -> 900;
            case HIGH -> 1350;
        };

        return Math.max(rules.getMinWallRunMm(), totalMm + prepAndStorageBuffer);
    }

    private record BestWall(KitchenLayoutRequest.WallSide wall, int usableMm) {}

    private BestWall findBestSingleWall(RoomGeometry room) {
        KitchenLayoutRequest.WallSide[] priority = {
                KitchenLayoutRequest.WallSide.TOP,
                KitchenLayoutRequest.WallSide.LEFT,
                KitchenLayoutRequest.WallSide.RIGHT,
                KitchenLayoutRequest.WallSide.BOTTOM
        };
        KitchenLayoutRequest.WallSide bestWall = null;
        int bestMm = 0;
        for (KitchenLayoutRequest.WallSide w : priority) {
            int contiguous = room.getLargestContiguousWallMm(w);
            if (contiguous > bestMm) {
                bestMm = contiguous;
                bestWall = w;
            }
        }
        return new BestWall(bestWall, bestMm);
    }

    private record AdjacentPair(KitchenLayoutRequest.WallSide wallA, KitchenLayoutRequest.WallSide wallB,
                                int legAMm, int legBMm, int combinedUsableMm) {}

    private AdjacentPair findBestAdjacentWallPair(RoomGeometry room) {
        KitchenLayoutRequest.WallSide[][] pairs = {
                {KitchenLayoutRequest.WallSide.TOP, KitchenLayoutRequest.WallSide.LEFT},
                {KitchenLayoutRequest.WallSide.TOP, KitchenLayoutRequest.WallSide.RIGHT},
                {KitchenLayoutRequest.WallSide.BOTTOM, KitchenLayoutRequest.WallSide.LEFT},
                {KitchenLayoutRequest.WallSide.BOTTOM, KitchenLayoutRequest.WallSide.RIGHT}
        };
        AdjacentPair best = null;
        int cornerDeduction = rules.getCounterDepthMm();
        for (KitchenLayoutRequest.WallSide[] p : pairs) {
            int rawA = room.getTotalUsableWallMm(p[0]);
            int rawB = room.getTotalUsableWallMm(p[1]);
            int combined = Math.max(0, rawA + rawB - cornerDeduction);
            AdjacentPair candidate = new AdjacentPair(p[0], p[1], rawA, rawB, combined);
            if (best == null || candidate.combinedUsableMm() > best.combinedUsableMm()) {
                best = candidate;
            }
        }
        return best;
    }

    private record UShapeCandidate(List<KitchenLayoutRequest.WallSide> walls, int aisleMm, int minLegMm, int combinedUsableMm) {}

    private UShapeCandidate findBestUShape(RoomGeometry room, int counterDepth) {
        // Option 1: LEFT + TOP + RIGHT (aisle across X)
        int aisleX = room.getRoomWidthMm() - 2 * counterDepth;
        int leftUsable = room.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.LEFT);
        int topUsable = room.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.TOP);
        int rightUsable = room.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.RIGHT);
        int bottomUsable = room.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.BOTTOM);

        UShapeCandidate c1 = new UShapeCandidate(
                List.of(KitchenLayoutRequest.WallSide.LEFT, KitchenLayoutRequest.WallSide.TOP, KitchenLayoutRequest.WallSide.RIGHT),
                aisleX,
                Math.min(leftUsable, Math.min(topUsable, rightUsable)),
                Math.max(0, leftUsable + topUsable + rightUsable - 2 * counterDepth));

        // Option 2: TOP + RIGHT + BOTTOM (aisle across Y)
        int aisleY = room.getRoomLengthMm() - 2 * counterDepth;
        UShapeCandidate c2 = new UShapeCandidate(
                List.of(KitchenLayoutRequest.WallSide.TOP, KitchenLayoutRequest.WallSide.RIGHT, KitchenLayoutRequest.WallSide.BOTTOM),
                aisleY,
                Math.min(topUsable, Math.min(rightUsable, bottomUsable)),
                Math.max(0, topUsable + rightUsable + bottomUsable - 2 * counterDepth));

        return (c1.aisleMm() >= rules.getMinUShapeAisleMm() && (c1.combinedUsableMm() >= c2.combinedUsableMm() || c2.aisleMm() < rules.getMinUShapeAisleMm()))
                ? c1
                : c2;
    }

    private record ParallelCandidate(KitchenLayoutRequest.WallSide wallA, KitchenLayoutRequest.WallSide wallB,
                                     int aisleMm, int minLegMm, int combinedUsableMm) {}

    private ParallelCandidate findBestParallel(RoomGeometry room, int counterDepth) {
        int leftMm = room.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.LEFT);
        int rightMm = room.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.RIGHT);
        int aisleX = room.getRoomWidthMm() - 2 * counterDepth;
        ParallelCandidate lr = new ParallelCandidate(
                KitchenLayoutRequest.WallSide.LEFT, KitchenLayoutRequest.WallSide.RIGHT,
                aisleX, Math.min(leftMm, rightMm), leftMm + rightMm);

        int topMm = room.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.TOP);
        int bottomMm = room.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.BOTTOM);
        int aisleY = room.getRoomLengthMm() - 2 * counterDepth;
        ParallelCandidate tb = new ParallelCandidate(
                KitchenLayoutRequest.WallSide.TOP, KitchenLayoutRequest.WallSide.BOTTOM,
                aisleY, Math.min(topMm, bottomMm), topMm + bottomMm);

        boolean lrValid = lr.aisleMm() >= rules.getMinParallelAisleMm() && lr.minLegMm() >= 1200;
        boolean tbValid = tb.aisleMm() >= rules.getMinParallelAisleMm() && tb.minLegMm() >= 1200;
        if (lrValid && !tbValid) return lr;
        if (tbValid && !lrValid) return tb;
        return lr.combinedUsableMm() >= tb.combinedUsableMm() ? lr : tb;
    }

    private record IslandCheck(boolean feasible, List<String> activeWalls, int totalUsableMm,
                               int frontClearanceMm, int minPerimeterClearanceMm, List<String> reasons) {}

    private IslandCheck evaluateIslandFeasibility(RoomGeometry room, int counterDepth) {
        List<String> reasons = new ArrayList<>();
        int islandW = rules.getMinIslandWidthMm();
        int islandD = rules.getMinIslandDepthMm();
        int minClear = rules.getMinIslandClearanceMm();

        // Perimeter uses TOP wall + optional LEFT leg if room fits comfortably
        int topUsable = room.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.TOP);
        int leftUsable = room.getTotalUsableWallMm(KitchenLayoutRequest.WallSide.LEFT);
        boolean useLPerimeter = leftUsable >= 1500 &&
                (room.getRoomWidthMm() >= counterDepth + minClear + islandW + minClear);

        int requiredWidth = (useLPerimeter ? counterDepth : 0) + minClear + islandW + minClear;
        int requiredLength = counterDepth + minClear + islandD + minClear;

        int actualSideClearance = (room.getRoomWidthMm() - (useLPerimeter ? counterDepth : 0) - islandW) / 2;
        int actualVerticalClearance = (room.getRoomLengthMm() - counterDepth - islandD) / 2;
        int minObservedClearance = Math.min(actualSideClearance, actualVerticalClearance);

        if (room.getRoomWidthMm() < requiredWidth) {
            reasons.add(String.format(
                    "Room width (%d mm) is insufficient for an island (%d mm wide) with %d mm circulation clearances on both sides (requires at least %d mm).",
                    room.getRoomWidthMm(), islandW, minClear, requiredWidth));
        }
        if (room.getRoomLengthMm() < requiredLength) {
            reasons.add(String.format(
                    "Room length (%d mm) is insufficient for perimeter counter (%d mm), front clearance (%d mm), island (%d mm), and rear walkway (%d mm) (requires %d mm).",
                    room.getRoomLengthMm(), counterDepth, minClear, islandD, minClear, requiredLength));
        }
        if (topUsable < 1800) {
            reasons.add(String.format(
                    "Primary perimeter wall (TOP: %d mm usable) is below 1800 mm minimum for an island kitchen anchor wall.",
                    topUsable));
        }

        // Check if center island zone overlaps a structural pillar
        int islandX = useLPerimeter
                ? counterDepth + minClear
                : Math.max(0, (room.getRoomWidthMm() - islandW) / 2);
        int islandY = counterDepth + minClear;
        if (room.overlapsAnyPillar(islandX, islandY, islandW, islandD, rules.getPillarBufferMm())) {
            reasons.add(String.format(
                    "A structural pillar intersects the central island footprint (%dx%d mm at %d,%d mm).",
                    islandW, islandD, islandX, islandY));
        }

        List<String> walls = new ArrayList<>();
        walls.add("TOP");
        if (useLPerimeter) walls.add("LEFT");
        walls.add("ISLAND");

        int totalUsable = topUsable + (useLPerimeter ? Math.max(0, leftUsable - counterDepth) : 0) + islandW;
        return new IslandCheck(reasons.isEmpty(), walls, totalUsable, actualVerticalClearance, minObservedClearance, reasons);
    }

    private void appendUtilityWarnings(KitchenLayoutType type, RoomGeometry room, List<String> warnings) {
        if (room.getUtilityPoints().isEmpty()) {
            return;
        }
        for (KitchenLayoutRequest.UtilityPointInput util : room.getUtilityPoints()) {
            if (util.getType() == KitchenLayoutRequest.UtilityType.PLUMBING && util.getWall() != null) {
                boolean wallUsed = switch (type) {
                    case STRAIGHT -> util.getWall() == findBestSingleWall(room).wall();
                    case L_SHAPED -> util.getWall() == KitchenLayoutRequest.WallSide.TOP || util.getWall() == KitchenLayoutRequest.WallSide.LEFT;
                    case U_SHAPED -> util.getWall() != KitchenLayoutRequest.WallSide.BOTTOM;
                    case PARALLEL -> util.getWall() == KitchenLayoutRequest.WallSide.LEFT || util.getWall() == KitchenLayoutRequest.WallSide.RIGHT;
                    case ISLAND -> util.getWall() == KitchenLayoutRequest.WallSide.TOP || util.getWall() == KitchenLayoutRequest.WallSide.LEFT;
                };
                if (!wallUsed) {
                    warnings.add(String.format("Existing plumbing point on %s wall may require rerouting for %s layout.",
                            util.getWall(), type.getDisplayName()));
                }
            }
        }
    }

    private boolean checkStorageCapacity(
            KitchenLayoutType type,
            int usableRunMm,
            KitchenLayoutRequest.StorageRequirement req) {
        if (req == null || req == KitchenLayoutRequest.StorageRequirement.LOW) {
            return true;
        }
        if (req == KitchenLayoutRequest.StorageRequirement.MEDIUM) {
            return usableRunMm >= 2700;
        }
        return usableRunMm >= 3900 || type == KitchenLayoutType.U_SHAPED || type == KitchenLayoutType.ISLAND;
    }

    private record CatalogRates(Material carcass, Material shutter, Material countertop, boolean available) {}

    private CatalogRates resolveCatalogRates(List<Material> materials, KitchenLayoutRequest request) {
        if (materials == null || materials.isEmpty()) {
            return new CatalogRates(null, null, null, false);
        }
        Material carcass = matchMaterial(materials, MaterialCategory.CARCASS, request.getPreferredCabinetMaterial());
        Material shutter = matchMaterial(materials, MaterialCategory.SHUTTER, request.getPreferredCabinetMaterial());
        Material countertop = matchMaterial(materials, MaterialCategory.COUNTERTOP, request.getPreferredCountertopMaterial());
        boolean available = carcass != null && shutter != null && countertop != null;
        return new CatalogRates(carcass, shutter, countertop, available);
    }

    private Material matchMaterial(List<Material> materials, MaterialCategory category, String preference) {
        List<Material> candidates = materials.stream()
                .filter(m -> m.getCategory() == category && m.isActive() && m.getUnitPrice() != null)
                .toList();
        if (candidates.isEmpty()) {
            return null;
        }
        if (preference != null && !preference.isBlank()) {
            String lowerPref = preference.trim().toLowerCase();
            for (Material m : candidates) {
                if (m.getName().toLowerCase().contains(lowerPref)) {
                    return m;
                }
            }
        }
        return candidates.get(0);
    }

    private record EstimateResult(boolean available, BigDecimal cost, String note) {}

    private EstimateResult computeCatalogEstimate(
            KitchenLayoutType type,
            int usableRunMm,
            int requiredRunMm,
            KitchenLayoutRequest request,
            CatalogRates rates) {
        if (!rates.available()) {
            return new EstimateResult(false, null, "Pricing data unavailable: no active catalog material rates found.");
        }

        // Estimate modular linear run bounded by usable wall space and desired storage tier
        int targetRunMm = switch (type) {
            case STRAIGHT -> Math.min(usableRunMm, Math.max(requiredRunMm, 3000));
            case L_SHAPED -> Math.min(usableRunMm, Math.max(requiredRunMm, 4200));
            case PARALLEL -> Math.min(usableRunMm, Math.max(requiredRunMm, 4500));
            case U_SHAPED -> Math.min(usableRunMm, Math.max(requiredRunMm, 5400));
            case ISLAND -> Math.min(usableRunMm, Math.max(requiredRunMm, 5400));
        };
        if (targetRunMm <= 0) {
            targetRunMm = requiredRunMm;
        }

        BigDecimal runW = BigDecimal.valueOf(targetRunMm);
        BigDecimal baseD = BigDecimal.valueOf(rules.getCounterDepthMm());
        BigDecimal baseH = BigDecimal.valueOf(860);

        // Same deterministic geometry formula as CostEstimationServiceImpl for base + 60% overhead wall modules
        BigDecimal baseCarcassMm2 = baseD.multiply(baseH).multiply(BigDecimal.valueOf(2))
                .add(runW.multiply(baseD).multiply(BigDecimal.valueOf(3)))
                .add(runW.multiply(baseH));
        BigDecimal wallCarcassMm2 = baseCarcassMm2.multiply(new BigDecimal("0.45"));
        BigDecimal totalCarcassSqft = baseCarcassMm2.add(wallCarcassMm2).divide(MM2_TO_SQFT, 4, RoundingMode.HALF_UP);

        BigDecimal baseShutterMm2 = runW.multiply(baseH);
        BigDecimal wallShutterMm2 = runW.multiply(BigDecimal.valueOf(720)).multiply(new BigDecimal("0.60"));
        BigDecimal totalShutterSqft = baseShutterMm2.add(wallShutterMm2).divide(MM2_TO_SQFT, 4, RoundingMode.HALF_UP);

        BigDecimal topSqft = runW.multiply(baseD.add(BigDecimal.valueOf(20))).divide(MM2_TO_SQFT, 4, RoundingMode.HALF_UP);

        BigDecimal materialCost = totalCarcassSqft.multiply(rates.carcass().getUnitPrice())
                .add(totalShutterSqft.multiply(rates.shutter().getUnitPrice()))
                .add(topSqft.multiply(rates.countertop().getUnitPrice()));

        BigDecimal indicativeTotal = materialCost.multiply(LABOR_AND_WASTAGE_FACTOR).setScale(2, RoundingMode.HALF_UP);
        String note = String.format("Indicative cabinetry baseline using %s + %s + %s (excludes standalone appliances & GST).",
                rates.carcass().getName(), rates.shutter().getName(), rates.countertop().getName());
        return new EstimateResult(true, indicativeTotal, note);
    }

    private LayoutValidationResult.BudgetFitStatus evaluateBudgetFit(EstimateResult estimate, KitchenLayoutRequest request) {
        if (!estimate.available() || estimate.cost() == null) {
            return LayoutValidationResult.BudgetFitStatus.PRICING_UNAVAILABLE;
        }
        if (request.getBudgetMax() == null && request.getBudgetMin() == null) {
            return LayoutValidationResult.BudgetFitStatus.BUDGET_NOT_SPECIFIED;
        }
        BigDecimal cost = estimate.cost();
        if (request.getBudgetMax() != null && cost.compareTo(request.getBudgetMax()) > 0) {
            return LayoutValidationResult.BudgetFitStatus.OVER_BUDGET;
        }
        if (request.getBudgetMax() != null &&
                cost.compareTo(request.getBudgetMax().multiply(new BigDecimal("0.85"))) >= 0) {
            return LayoutValidationResult.BudgetFitStatus.NEAR_BUDGET_UPPER_LIMIT;
        }
        if (request.getBudgetMin() != null && cost.compareTo(request.getBudgetMin().multiply(new BigDecimal("0.65"))) < 0) {
            return LayoutValidationResult.BudgetFitStatus.UNDER_UTILIZED_BUDGET;
        }
        return LayoutValidationResult.BudgetFitStatus.WITHIN_BUDGET;
    }

    private List<String> buildActiveRuleAssumptions() {
        return List.of(
                String.format("Configured counter depth: %d mm; minimum single-wall run: %d mm",
                        rules.getCounterDepthMm(), rules.getMinWallRunMm()),
                String.format("Configured aisle clearance: %d mm (Parallel) / %d mm (U-Shape); Island perimeter clearance: %d mm",
                        rules.getMinParallelAisleMm(), rules.getMinUShapeAisleMm(), rules.getMinIslandClearanceMm()),
                String.format("Door swing buffer: %d mm; Pillar structural buffer: %d mm",
                        rules.getDoorSwingClearanceMm(), rules.getPillarBufferMm())
        );
    }
}
