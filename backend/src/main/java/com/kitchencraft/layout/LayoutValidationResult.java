package com.kitchencraft.layout;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Deterministic engineering & physical feasibility evaluation for one kitchen layout option.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LayoutValidationResult {

    private KitchenLayoutType layoutType;
    private boolean feasible;
    private int deterministicScore;
    private Map<String, Integer> scoreBreakdown;

    private List<String> activeWalls;
    private int usableRunLengthMm;
    private int requiredRunLengthMm;
    private Integer aisleClearanceMm;
    private Integer islandClearanceMm;
    private boolean accommodatesAllAppliances;
    private boolean meetsStorageRequirement;

    private BudgetFitStatus budgetFit;
    private boolean pricingAvailable;
    private BigDecimal estimatedCostInr;
    private String pricingNote;

    @Builder.Default
    private List<String> rejectionReasons = new ArrayList<>();

    @Builder.Default
    private List<String> warnings = new ArrayList<>();

    @Builder.Default
    private List<String> assumptions = new ArrayList<>();

    public enum BudgetFitStatus {
        WITHIN_BUDGET,
        NEAR_BUDGET_UPPER_LIMIT,
        OVER_BUDGET,
        UNDER_UTILIZED_BUDGET,
        BUDGET_NOT_SPECIFIED,
        PRICING_UNAVAILABLE
    }
}
