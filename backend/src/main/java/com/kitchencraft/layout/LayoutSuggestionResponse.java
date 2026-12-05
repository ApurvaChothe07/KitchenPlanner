package com.kitchencraft.layout;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Top-level API response returned for AI layout suggestions and deterministic validation.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LayoutSuggestionResponse {

    private Long suggestionId;
    private Long projectId;

    private int roomWidthMm;
    private int roomLengthMm;
    private int ceilingHeightMm;
    private KitchenLayoutRequest.RoomShape roomShape;

    private KitchenLayoutType recommendedLayout;
    private boolean allLayoutsInfeasible;

    private AiStatus aiStatus;
    private String aiProvider;
    private String aiModel;
    private String aiMessage;
    private String scoreDisclaimer;

    @Builder.Default
    private List<KitchenLayoutSuggestion> recommendations = new ArrayList<>();

    @Builder.Default
    private List<String> generalAdvice = new ArrayList<>();

    @Builder.Default
    private List<String> missingInformation = new ArrayList<>();

    @Builder.Default
    private List<String> assumptions = new ArrayList<>();

    private Instant generatedAt;

    public enum AiStatus {
        SUCCESS,
        UNCONFIGURED,
        TIMEOUT,
        UNAVAILABLE,
        INVALID_RESPONSE,
        VALIDATION_ONLY
    }
}
