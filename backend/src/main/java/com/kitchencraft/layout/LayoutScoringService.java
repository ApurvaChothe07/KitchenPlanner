package com.kitchencraft.layout;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Transparent weighted layout scoring engine.
 * Computes deterministic 0–100 indicative recommendation scores from physical feasibility,
 * usable run length, appliance accommodation, circulation, storage capacity, and budget fit.
 * Mandatory rule: infeasible layouts can never rank above feasible layouts.
 */
@Service
@RequiredArgsConstructor
public class LayoutScoringService {

    private final LayoutRulesProperties rules;

    public List<LayoutValidationResult> scoreAndRank(
            List<LayoutValidationResult> validations,
            RoomGeometry room,
            KitchenLayoutRequest request) {

        LayoutRulesProperties.ScoringWeights w = rules.getScoringWeights();
        int totalWeight = w.totalWeight();

        for (LayoutValidationResult v : validations) {
            Map<String, Integer> breakdown = new LinkedHashMap<>();

            int geometryPts = v.isFeasible() ? w.getGeometry() : 0;
            double wallRatio = v.getRequiredRunLengthMm() > 0
                    ? Math.min(1.3, (double) v.getUsableRunLengthMm() / v.getRequiredRunLengthMm())
                    : 1.0;
            int wallPts = (int) Math.round(Math.min(1.0, wallRatio / 1.2) * w.getWallLength());
            int appliancePts = v.isAccommodatesAllAppliances() ? w.getAppliances() : (v.isFeasible() ? w.getAppliances() / 2 : 0);
            int circulationPts = computeCirculationPoints(v, w.getCirculation());
            int storagePts = v.isMeetsStorageRequirement() ? w.getStorage() : (w.getStorage() / 2);
            int budgetPts = computeBudgetPoints(v.getBudgetFit(), w.getBudget());

            // Bonus/affinity adjustment inside budget/geometry balance for optimal style & room proportions
            int rawScore = (int) Math.round(((geometryPts + wallPts + appliancePts + circulationPts + storagePts + budgetPts) * 100.0) / totalWeight);

            if (!v.isFeasible()) {
                // Hard cap so physically infeasible layouts never score high or compete with feasible layouts
                rawScore = Math.min(rawScore, 35);
            } else {
                rawScore = Math.max(40, Math.min(100, rawScore));
            }

            breakdown.put("geometry", geometryPts);
            breakdown.put("wallLength", wallPts);
            breakdown.put("appliances", appliancePts);
            breakdown.put("circulation", circulationPts);
            breakdown.put("storage", storagePts);
            breakdown.put("budget", budgetPts);

            v.setDeterministicScore(rawScore);
            v.setScoreBreakdown(breakdown);
        }

        // Deterministic sort: feasible first, then highest score, then usable run length
        return validations.stream()
                .sorted(Comparator
                        .comparing(LayoutValidationResult::isFeasible, Comparator.reverseOrder())
                        .thenComparing(LayoutValidationResult::getDeterministicScore, Comparator.reverseOrder())
                        .thenComparing(LayoutValidationResult::getUsableRunLengthMm, Comparator.reverseOrder()))
                .toList();
    }

    private int computeCirculationPoints(LayoutValidationResult v, int maxPts) {
        if (!v.isFeasible()) {
            return 0;
        }
        Integer clearance = v.getIslandClearanceMm() != null ? v.getIslandClearanceMm() : v.getAisleClearanceMm();
        if (clearance == null) {
            return (int) Math.round(maxPts * 0.8);
        }
        if (clearance >= 1400) {
            return maxPts;
        }
        if (clearance >= 1100) {
            return (int) Math.round(maxPts * 0.85);
        }
        return (int) Math.round(maxPts * 0.65);
    }

    private int computeBudgetPoints(LayoutValidationResult.BudgetFitStatus status, int maxPts) {
        if (status == null) {
            return (int) Math.round(maxPts * 0.6);
        }
        return switch (status) {
            case WITHIN_BUDGET -> maxPts;
            case NEAR_BUDGET_UPPER_LIMIT, UNDER_UTILIZED_BUDGET -> (int) Math.round(maxPts * 0.75);
            case BUDGET_NOT_SPECIFIED, PRICING_UNAVAILABLE -> (int) Math.round(maxPts * 0.6);
            case OVER_BUDGET -> (int) Math.round(maxPts * 0.2);
        };
    }
}
