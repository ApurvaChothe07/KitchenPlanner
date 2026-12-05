package com.kitchencraft.layout;

import java.util.List;

/**
 * Abstraction for backend-only AI kitchen layout advisory calls.
 */
public interface AiLayoutClient {

    AiCallOutcome generateRecommendations(
            KitchenLayoutRequest request,
            RoomGeometry room,
            List<LayoutValidationResult> deterministicResults,
            List<String> catalogMaterialSummary);
}
