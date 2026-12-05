package com.kitchencraft.layout;

import com.kitchencraft.dto.response.DesignDetailResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LayoutSelectionResponse {
    private Long projectId;
    private Long suggestionId;
    private KitchenLayoutType selectedLayout;
    private boolean createdNewVersion;
    private DesignDetailResponse design;
}
