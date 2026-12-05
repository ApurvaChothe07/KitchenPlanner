package com.kitchencraft.layout;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Request payload for deterministic layout feasibility validation and AI-assisted layout suggestions.
 * Contains only geometric dimensions, obstacles, utilities, budget, and functional preferences (no customer PII).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class KitchenLayoutRequest {

    private Long projectId;

    @NotNull(message = "Measurement unit is required")
    @Builder.Default
    private MeasurementUnit unit = MeasurementUnit.MM;

    @NotNull(message = "Room shape is required")
    @Builder.Default
    private RoomShape roomShape = RoomShape.RECTANGULAR;

    @NotNull(message = "Room width is required")
    @Positive(message = "Room width must be greater than zero")
    private Double roomWidth;

    @NotNull(message = "Room length is required")
    @Positive(message = "Room length must be greater than zero")
    private Double roomLength;

    @NotNull(message = "Ceiling height is required")
    @Positive(message = "Ceiling height must be greater than zero")
    private Double ceilingHeight;

    @Valid
    @Size(max = 30, message = "Maximum 30 openings allowed per room")
    @Builder.Default
    private List<OpeningInput> openings = new ArrayList<>();

    @Valid
    @Size(max = 30, message = "Maximum 30 structural obstacles allowed per room")
    @Builder.Default
    private List<ObstacleInput> obstacles = new ArrayList<>();

    @Valid
    @Size(max = 30, message = "Maximum 30 utility points allowed per room")
    @Builder.Default
    private List<UtilityPointInput> utilityPoints = new ArrayList<>();

    @DecimalMin(value = "0.00", message = "Minimum budget cannot be negative")
    private BigDecimal budgetMin;

    @DecimalMin(value = "0.00", message = "Maximum budget cannot be negative")
    private BigDecimal budgetMax;

    @Builder.Default
    private KitchenStyle preferredStyle = KitchenStyle.MODERN;

    @Size(max = 100, message = "Custom style description cannot exceed 100 characters")
    private String customStyleName;

    @Builder.Default
    private StorageRequirement storageRequirement = StorageRequirement.MEDIUM;

    @Size(max = 120, message = "Preferred cabinet material cannot exceed 120 characters")
    private String preferredCabinetMaterial;

    @Size(max = 120, message = "Preferred countertop material cannot exceed 120 characters")
    private String preferredCountertopMaterial;

    @Min(value = 1, message = "Number of users must be at least 1")
    @Max(value = 20, message = "Number of users cannot exceed 20")
    private Integer numberOfUsers;

    @Size(max = 15, message = "Maximum 15 appliance requirements allowed")
    @Builder.Default
    private List<ApplianceType> requiredAppliances = new ArrayList<>();

    @Size(max = 1000, message = "Additional notes cannot exceed 1000 characters")
    private String notes;

    public enum RoomShape {
        RECTANGULAR,
        NON_RECTANGULAR
    }

    public enum WallSide {
        TOP,
        BOTTOM,
        LEFT,
        RIGHT
    }

    public enum OpeningType {
        DOOR,
        WINDOW
    }

    public enum ObstacleType {
        PILLAR,
        BEAM
    }

    public enum UtilityType {
        PLUMBING,
        ELECTRICAL,
        GAS
    }

    public enum KitchenStyle {
        MODERN,
        MINIMALIST,
        TRADITIONAL,
        CONTEMPORARY,
        CUSTOM
    }

    public enum StorageRequirement {
        LOW,
        MEDIUM,
        HIGH
    }

    public enum ApplianceType {
        REFRIGERATOR,
        SINK,
        HOB,
        CHIMNEY,
        OVEN,
        DISHWASHER,
        MICROWAVE
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OpeningInput {
        @NotNull(message = "Opening type is required")
        private OpeningType type;

        @NotNull(message = "Wall side is required")
        private WallSide wall;

        @NotNull(message = "Opening offset along wall (mm) is required")
        @Min(value = 0, message = "Opening offset cannot be negative")
        private Integer offsetMm;

        @NotNull(message = "Opening width (mm) is required")
        @Min(value = 200, message = "Opening width must be at least 200 mm")
        @Max(value = 10000, message = "Opening width cannot exceed 10000 mm")
        private Integer widthMm;

        @Min(value = 200, message = "Opening height must be at least 200 mm")
        @Max(value = 5000, message = "Opening height cannot exceed 5000 mm")
        private Integer heightMm;

        @Min(value = 0, message = "Sill height cannot be negative")
        @Max(value = 3000, message = "Sill height cannot exceed 3000 mm")
        private Integer sillHeightMm;

        @Size(max = 40)
        private String label;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ObstacleInput {
        @NotNull(message = "Obstacle type is required")
        private ObstacleType type;

        @NotNull(message = "Obstacle X position (mm) is required")
        @Min(value = 0, message = "Obstacle X position cannot be negative")
        private Integer posXMm;

        @NotNull(message = "Obstacle Y position (mm) is required")
        @Min(value = 0, message = "Obstacle Y position cannot be negative")
        private Integer posYMm;

        @NotNull(message = "Obstacle width (mm) is required")
        @Min(value = 50, message = "Obstacle width must be at least 50 mm")
        @Max(value = 5000, message = "Obstacle width cannot exceed 5000 mm")
        private Integer widthMm;

        @NotNull(message = "Obstacle depth (mm) is required")
        @Min(value = 50, message = "Obstacle depth must be at least 50 mm")
        @Max(value = 5000, message = "Obstacle depth cannot exceed 5000 mm")
        private Integer depthMm;

        @Min(value = 50, message = "Obstacle height must be at least 50 mm")
        @Max(value = 6000, message = "Obstacle height cannot exceed 6000 mm")
        private Integer heightMm;

        @Size(max = 60)
        private String label;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UtilityPointInput {
        @NotNull(message = "Utility type is required")
        private UtilityType type;

        private WallSide wall;

        @NotNull(message = "Utility X position (mm) is required")
        @Min(value = 0, message = "Utility X position cannot be negative")
        private Integer posXMm;

        @NotNull(message = "Utility Y position (mm) is required")
        @Min(value = 0, message = "Utility Y position cannot be negative")
        private Integer posYMm;

        @Size(max = 60)
        private String label;
    }
}
