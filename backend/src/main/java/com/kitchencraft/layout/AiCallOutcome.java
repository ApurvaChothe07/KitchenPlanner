package com.kitchencraft.layout;

import lombok.Builder;
import lombok.Getter;

/**
 * Encapsulates the outcome of a backend LLM call, including validation and usage telemetry.
 */
@Getter
@Builder
public class AiCallOutcome {
    private final LayoutSuggestionResponse.AiStatus status;
    private final AiStructuredResponse parsedResponse;
    private final String rawResponseJson;
    private final String provider;
    private final String model;
    private final Long latencyMs;
    private final Integer tokensUsed;
    private final String statusMessage;
}
