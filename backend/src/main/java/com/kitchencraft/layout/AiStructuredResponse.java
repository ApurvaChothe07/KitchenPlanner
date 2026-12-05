package com.kitchencraft.layout;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/**
 * Validated structured JSON contract returned by the backend LLM integration.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiStructuredResponse {

    private KitchenLayoutType recommendedLayout;

    @Builder.Default
    private List<AiLayoutItem> recommendations = new ArrayList<>();

    @Builder.Default
    private List<String> generalAdvice = new ArrayList<>();

    @Builder.Default
    private List<String> missingInformation = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AiLayoutItem {
        private KitchenLayoutType layoutType;
        private boolean feasible;
        private Integer rank;
        private Integer score;
        private String reason;

        @Builder.Default
        private List<String> advantages = new ArrayList<>();

        @Builder.Default
        private List<String> disadvantages = new ArrayList<>();

        private String budgetFit;

        @Builder.Default
        private List<String> warnings = new ArrayList<>();
    }
}
