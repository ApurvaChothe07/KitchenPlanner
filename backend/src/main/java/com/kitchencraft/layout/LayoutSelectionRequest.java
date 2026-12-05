package com.kitchencraft.layout;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request payload to apply a chosen layout suggestion into a project's design workspace.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LayoutSelectionRequest {

    @NotNull(message = "Selected layout type is required")
    private KitchenLayoutType layoutType;

    private Long suggestionId;

    /**
     * Optional existing design ID if the user explicitly confirms overwriting an existing design.
     */
    private Long targetDesignId;

    @Builder.Default
    private boolean createNewVersion = true;

    /**
     * Safety guard: existing saved designs can never be overwritten unless explicitly set to true.
     */
    @Builder.Default
    private boolean confirmOverwriteExisting = false;

    @Size(max = 200, message = "Design name cannot exceed 200 characters")
    private String designName;

    @Valid
    @NotNull(message = "Room geometry request is required to initialize layout")
    private KitchenLayoutRequest roomRequest;
}
