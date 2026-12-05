package com.kitchencraft.layout;

import com.kitchencraft.entity.LayoutType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

/**
 * Persisted layout suggestion history record returned by GET /api/v1/projects/{projectId}/layouts.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LayoutSuggestionSummaryResponse {
    private Long suggestionId;
    private Long projectId;
    private LayoutType recommendedLayout;
    private LayoutType selectedLayout;
    private Long selectedDesignId;
    private LayoutSuggestionResponse.AiStatus aiStatus;
    private String aiProvider;
    private String aiModel;
    private List<KitchenLayoutSuggestion> recommendations;
    private Instant createdAt;
    private Instant updatedAt;
}
