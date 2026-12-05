package com.kitchencraft.layout;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configurable architectural rules, ergonomic clearances, and scoring weights.
 * Defaults can be overridden via environment variables or application.yml without code edits.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "kitchencraft.layout-rules")
public class LayoutRulesProperties {

    private int counterDepthMm = 600;
    private int minWallRunMm = 1800;
    private int minModuleSegmentMm = 450;
    private int minIslandWidthMm = 1200;
    private int minIslandDepthMm = 800;
    private int minIslandClearanceMm = 900;
    private int minParallelAisleMm = 1000;
    private int minUShapeAisleMm = 1000;
    private int doorSwingClearanceMm = 900;
    private int pillarBufferMm = 150;
    private int minCeilingHeightMm = 2200;
    private int minRoomDimensionMm = 1500;
    private int maxRoomDimensionMm = 30000;
    private int maxCeilingHeightMm = 6000;

    private ScoringWeights scoringWeights = new ScoringWeights();

    @Getter
    @Setter
    public static class ScoringWeights {
        private int geometry = 25;
        private int wallLength = 20;
        private int appliances = 20;
        private int circulation = 15;
        private int storage = 10;
        private int budget = 10;

        public int totalWeight() {
            return Math.max(1, geometry + wallLength + appliances + circulation + storage + budget);
        }
    }
}
