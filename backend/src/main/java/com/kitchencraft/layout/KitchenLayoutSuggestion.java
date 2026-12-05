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
 * Combined deterministic + AI-explained recommendation item for a single layout topology.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class KitchenLayoutSuggestion {

    private KitchenLayoutType layoutType;
    private String displayName;
    private boolean feasible;
    private boolean needsAdditionalInfo;
    private int rank;
    private int score;
    private Map<String, Integer> scoreBreakdown;

    private String reason;

    @Builder.Default
    private List<String> advantages = new ArrayList<>();

    @Builder.Default
    private List<String> disadvantages = new ArrayList<>();

    private LayoutValidationResult.BudgetFitStatus budgetFit;
    private boolean pricingAvailable;
    private BigDecimal estimatedCostInr;
    private String pricingNote;

    private List<String> activeWalls;
    private int usableRunLengthMm;
    private Integer aisleClearanceMm;
    private Integer islandClearanceMm;

    @Builder.Default
    private List<String> warnings = new ArrayList<>();

    @Builder.Default
    private List<String> assumptions = new ArrayList<>();
}
