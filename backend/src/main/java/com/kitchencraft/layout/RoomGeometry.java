package com.kitchencraft.layout;

import lombok.Builder;
import lombok.Getter;

import java.util.*;

/**
 * Deterministic room geometry model normalized to integer millimetres (mm).
 * Coordinate origin (0, 0) is the top-left interior corner:
 *   - TOP wall: y = 0, x in [0, roomWidthMm]
 *   - BOTTOM wall: y = roomLengthMm, x in [0, roomWidthMm]
 *   - LEFT wall: x = 0, y in [0, roomLengthMm]
 *   - RIGHT wall: x = roomWidthMm, y in [0, roomLengthMm]
 */
@Getter
@Builder
public class RoomGeometry {

    private final int roomWidthMm;
    private final int roomLengthMm;
    private final int ceilingHeightMm;
    private final KitchenLayoutRequest.RoomShape roomShape;
    private final List<KitchenLayoutRequest.OpeningInput> openings;
    private final List<KitchenLayoutRequest.ObstacleInput> obstacles;
    private final List<KitchenLayoutRequest.UtilityPointInput> utilityPoints;
    private final Map<KitchenLayoutRequest.WallSide, List<Segment>> usableFloorSegmentsByWall;
    private final List<String> geometryWarnings;

    public record Segment(int startMm, int endMm) {
        public int lengthMm() {
            return Math.max(0, endMm - startMm);
        }
    }

    public static RoomGeometry fromRequest(KitchenLayoutRequest request, LayoutRulesProperties rules) {
        MeasurementUnit unit = request.getUnit() != null ? request.getUnit() : MeasurementUnit.MM;
        int widthMm = unit.toMillimetres(request.getRoomWidth());
        int lengthMm = unit.toMillimetres(request.getRoomLength());
        int heightMm = unit.toMillimetres(request.getCeilingHeight());

        validateBounds(widthMm, lengthMm, heightMm, request, rules);

        List<KitchenLayoutRequest.OpeningInput> openings = request.getOpenings() != null
                ? request.getOpenings()
                : Collections.emptyList();
        List<KitchenLayoutRequest.ObstacleInput> obstacles = request.getObstacles() != null
                ? request.getObstacles()
                : Collections.emptyList();
        List<KitchenLayoutRequest.UtilityPointInput> utilities = request.getUtilityPoints() != null
                ? request.getUtilityPoints()
                : Collections.emptyList();

        List<String> warnings = new ArrayList<>();
        if (request.getRoomShape() == KitchenLayoutRequest.RoomShape.NON_RECTANGULAR) {
            warnings.add("Non-rectangular room geometry selected: the current 2D/3D engine only models rectangular room boundaries. Dimensions are evaluated against the bounding rectangle.");
        }
        if (heightMm < rules.getMinCeilingHeightMm()) {
            warnings.add(String.format("Ceiling height (%d mm) is below configured minimum (%d mm); tall pantry or overhead cabinets may be constrained.",
                    heightMm, rules.getMinCeilingHeightMm()));
        }

        // Validate opening & obstacle coordinates within room bounds
        for (KitchenLayoutRequest.OpeningInput opening : openings) {
            int wallSpan = wallSpanMm(opening.getWall(), widthMm, lengthMm);
            if (opening.getOffsetMm() + opening.getWidthMm() > wallSpan) {
                throw new IllegalArgumentException(String.format(
                        "%s on %s wall (offset %d + width %d = %d mm) exceeds wall length (%d mm)",
                        opening.getType(), opening.getWall(), opening.getOffsetMm(), opening.getWidthMm(),
                        opening.getOffsetMm() + opening.getWidthMm(), wallSpan));
            }
        }

        for (KitchenLayoutRequest.ObstacleInput obstacle : obstacles) {
            if (obstacle.getPosXMm() + obstacle.getWidthMm() > widthMm ||
                    obstacle.getPosYMm() + obstacle.getDepthMm() > lengthMm) {
                throw new IllegalArgumentException(String.format(
                        "%s obstacle at (%d, %d) with size %dx%d mm extends outside room dimensions (%dx%d mm)",
                        obstacle.getType(), obstacle.getPosXMm(), obstacle.getPosYMm(),
                        obstacle.getWidthMm(), obstacle.getDepthMm(), widthMm, lengthMm));
            }
            if (obstacle.getType() == KitchenLayoutRequest.ObstacleType.BEAM) {
                warnings.add(String.format("Overhead structural beam noted at (%d, %d) mm (%dx%d mm); verify chimney ducting and tall unit clearance.",
                        obstacle.getPosXMm(), obstacle.getPosYMm(), obstacle.getWidthMm(), obstacle.getDepthMm()));
            }
        }

        Map<KitchenLayoutRequest.WallSide, List<Segment>> usableByWall = new EnumMap<>(KitchenLayoutRequest.WallSide.class);
        for (KitchenLayoutRequest.WallSide wall : KitchenLayoutRequest.WallSide.values()) {
            usableByWall.put(wall, computeUsableFloorSegments(wall, widthMm, lengthMm, openings, obstacles, rules, warnings));
        }

        return RoomGeometry.builder()
                .roomWidthMm(widthMm)
                .roomLengthMm(lengthMm)
                .ceilingHeightMm(heightMm)
                .roomShape(request.getRoomShape())
                .openings(openings)
                .obstacles(obstacles)
                .utilityPoints(utilities)
                .usableFloorSegmentsByWall(usableByWall)
                .geometryWarnings(warnings)
                .build();
    }

    private static void validateBounds(
            int widthMm,
            int lengthMm,
            int heightMm,
            KitchenLayoutRequest request,
            LayoutRulesProperties rules) {
        if (widthMm < rules.getMinRoomDimensionMm() || widthMm > rules.getMaxRoomDimensionMm()) {
            throw new IllegalArgumentException(String.format(
                    "Room width (%d mm) must be between %d mm and %d mm",
                    widthMm, rules.getMinRoomDimensionMm(), rules.getMaxRoomDimensionMm()));
        }
        if (lengthMm < rules.getMinRoomDimensionMm() || lengthMm > rules.getMaxRoomDimensionMm()) {
            throw new IllegalArgumentException(String.format(
                    "Room length (%d mm) must be between %d mm and %d mm",
                    lengthMm, rules.getMinRoomDimensionMm(), rules.getMaxRoomDimensionMm()));
        }
        if (heightMm < 1800 || heightMm > rules.getMaxCeilingHeightMm()) {
            throw new IllegalArgumentException(String.format(
                    "Ceiling height (%d mm) must be between 1800 mm and %d mm",
                    heightMm, rules.getMaxCeilingHeightMm()));
        }
        if (request.getBudgetMin() != null && request.getBudgetMax() != null &&
                request.getBudgetMin().compareTo(request.getBudgetMax()) > 0) {
            throw new IllegalArgumentException("Minimum budget cannot exceed maximum budget");
        }
    }

    public static int wallSpanMm(KitchenLayoutRequest.WallSide wall, int widthMm, int lengthMm) {
        return (wall == KitchenLayoutRequest.WallSide.TOP || wall == KitchenLayoutRequest.WallSide.BOTTOM)
                ? widthMm
                : lengthMm;
    }

    private static List<Segment> computeUsableFloorSegments(
            KitchenLayoutRequest.WallSide wall,
            int widthMm,
            int lengthMm,
            List<KitchenLayoutRequest.OpeningInput> openings,
            List<KitchenLayoutRequest.ObstacleInput> obstacles,
            LayoutRulesProperties rules,
            List<String> warnings) {

        int span = wallSpanMm(wall, widthMm, lengthMm);
        List<Segment> blocked = new ArrayList<>();
        int counterDepth = rules.getCounterDepthMm();
        int doorBuffer = Math.max(0, Math.min(200, rules.getDoorSwingClearanceMm() / 4));

        // 1. Doors on this wall block base/tall floor cabinet placement
        for (KitchenLayoutRequest.OpeningInput opening : openings) {
            if (opening.getWall() == wall && opening.getType() == KitchenLayoutRequest.OpeningType.DOOR) {
                int start = Math.max(0, opening.getOffsetMm() - doorBuffer);
                int end = Math.min(span, opening.getOffsetMm() + opening.getWidthMm() + doorBuffer);
                blocked.add(new Segment(start, end));
            } else if (opening.getWall() != wall && opening.getType() == KitchenLayoutRequest.OpeningType.DOOR) {
                // If an adjacent perpendicular wall has a door right inside this wall's counter depth corner zone, block that corner
                boolean blocksStartCorner = isAdjacentDoorBlockingStartCorner(wall, opening, widthMm, lengthMm, counterDepth);
                boolean blocksEndCorner = isAdjacentDoorBlockingEndCorner(wall, opening, widthMm, lengthMm, counterDepth);
                if (blocksStartCorner) {
                    blocked.add(new Segment(0, Math.min(span, counterDepth)));
                }
                if (blocksEndCorner) {
                    blocked.add(new Segment(Math.max(0, span - counterDepth), span));
                }
            } else if (opening.getWall() == wall && opening.getType() == KitchenLayoutRequest.OpeningType.WINDOW) {
                int sill = opening.getSillHeightMm() != null ? opening.getSillHeightMm() : 900;
                if (sill < 860) {
                    // Low floor-to-ceiling window blocks base cabinets as well
                    blocked.add(new Segment(opening.getOffsetMm(), Math.min(span, opening.getOffsetMm() + opening.getWidthMm())));
                    warnings.add(String.format("Low window on %s wall (sill %d mm < 860 mm) blocks base cabinets along %d-%d mm.",
                            wall, sill, opening.getOffsetMm(), opening.getOffsetMm() + opening.getWidthMm()));
                }
            }
        }

        // 2. Structural pillars protruding into this wall's counter-depth zone block cabinet runs
        for (KitchenLayoutRequest.ObstacleInput obs : obstacles) {
            if (obs.getType() != KitchenLayoutRequest.ObstacleType.PILLAR) {
                continue;
            }
            int buffer = rules.getPillarBufferMm();
            switch (wall) {
                case TOP -> {
                    if (obs.getPosYMm() < counterDepth + buffer) {
                        blocked.add(new Segment(Math.max(0, obs.getPosXMm() - buffer),
                                Math.min(span, obs.getPosXMm() + obs.getWidthMm() + buffer)));
                    }
                }
                case BOTTOM -> {
                    if (obs.getPosYMm() + obs.getDepthMm() > lengthMm - (counterDepth + buffer)) {
                        blocked.add(new Segment(Math.max(0, obs.getPosXMm() - buffer),
                                Math.min(span, obs.getPosXMm() + obs.getWidthMm() + buffer)));
                    }
                }
                case LEFT -> {
                    if (obs.getPosXMm() < counterDepth + buffer) {
                        blocked.add(new Segment(Math.max(0, obs.getPosYMm() - buffer),
                                Math.min(span, obs.getPosYMm() + obs.getDepthMm() + buffer)));
                    }
                }
                case RIGHT -> {
                    if (obs.getPosXMm() + obs.getWidthMm() > widthMm - (counterDepth + buffer)) {
                        blocked.add(new Segment(Math.max(0, obs.getPosYMm() - buffer),
                                Math.min(span, obs.getPosYMm() + obs.getDepthMm() + buffer)));
                    }
                }
            }
        }

        // Merge blocked segments and subtract from [0, span]
        blocked.sort(Comparator.comparingInt(Segment::startMm));
        List<Segment> merged = new ArrayList<>();
        for (Segment s : blocked) {
            if (merged.isEmpty() || s.startMm() > merged.get(merged.size() - 1).endMm()) {
                merged.add(s);
            } else {
                Segment prev = merged.get(merged.size() - 1);
                merged.set(merged.size() - 1, new Segment(prev.startMm(), Math.max(prev.endMm(), s.endMm())));
            }
        }

        List<Segment> usable = new ArrayList<>();
        int cursor = 0;
        for (Segment b : merged) {
            if (b.startMm() > cursor) {
                Segment free = new Segment(cursor, b.startMm());
                if (free.lengthMm() >= rules.getMinModuleSegmentMm()) {
                    usable.add(free);
                }
            }
            cursor = Math.max(cursor, b.endMm());
        }
        if (cursor < span) {
            Segment free = new Segment(cursor, span);
            if (free.lengthMm() >= rules.getMinModuleSegmentMm()) {
                usable.add(free);
            }
        }
        return usable;
    }

    private static boolean isAdjacentDoorBlockingStartCorner(
            KitchenLayoutRequest.WallSide wall,
            KitchenLayoutRequest.OpeningInput door,
            int widthMm,
            int lengthMm,
            int counterDepth) {
        int start = door.getOffsetMm();
        int end = door.getOffsetMm() + door.getWidthMm();
        return switch (wall) {
            case TOP -> door.getWall() == KitchenLayoutRequest.WallSide.LEFT && start < counterDepth;
            case BOTTOM -> door.getWall() == KitchenLayoutRequest.WallSide.LEFT && end > lengthMm - counterDepth;
            case LEFT -> door.getWall() == KitchenLayoutRequest.WallSide.TOP && start < counterDepth;
            case RIGHT -> door.getWall() == KitchenLayoutRequest.WallSide.TOP && end > widthMm - counterDepth;
        };
    }

    private static boolean isAdjacentDoorBlockingEndCorner(
            KitchenLayoutRequest.WallSide wall,
            KitchenLayoutRequest.OpeningInput door,
            int widthMm,
            int lengthMm,
            int counterDepth) {
        int start = door.getOffsetMm();
        int end = door.getOffsetMm() + door.getWidthMm();
        return switch (wall) {
            case TOP -> door.getWall() == KitchenLayoutRequest.WallSide.RIGHT && start < counterDepth;
            case BOTTOM -> door.getWall() == KitchenLayoutRequest.WallSide.RIGHT && end > lengthMm - counterDepth;
            case LEFT -> door.getWall() == KitchenLayoutRequest.WallSide.BOTTOM && start < counterDepth;
            case RIGHT -> door.getWall() == KitchenLayoutRequest.WallSide.BOTTOM && end > widthMm - counterDepth;
        };
    }

    public int getTotalUsableWallMm(KitchenLayoutRequest.WallSide wall) {
        return usableFloorSegmentsByWall.getOrDefault(wall, Collections.emptyList())
                .stream()
                .mapToInt(Segment::lengthMm)
                .sum();
    }

    public int getLargestContiguousWallMm(KitchenLayoutRequest.WallSide wall) {
        return usableFloorSegmentsByWall.getOrDefault(wall, Collections.emptyList())
                .stream()
                .mapToInt(Segment::lengthMm)
                .max()
                .orElse(0);
    }

    public boolean hasWindowOnWall(KitchenLayoutRequest.WallSide wall) {
        return openings.stream().anyMatch(o -> o.getWall() == wall && o.getType() == KitchenLayoutRequest.OpeningType.WINDOW);
    }

    public boolean overlapsAnyPillar(int rectX, int rectY, int rectW, int rectD, int bufferMm) {
        for (KitchenLayoutRequest.ObstacleInput obs : obstacles) {
            if (obs.getType() != KitchenLayoutRequest.ObstacleType.PILLAR) {
                continue;
            }
            int ox1 = obs.getPosXMm() - bufferMm;
            int oy1 = obs.getPosYMm() - bufferMm;
            int ox2 = obs.getPosXMm() + obs.getWidthMm() + bufferMm;
            int oy2 = obs.getPosYMm() + obs.getDepthMm() + bufferMm;
            if (rectX < ox2 && rectX + rectW > ox1 && rectY < oy2 && rectY + rectD > oy1) {
                return true;
            }
        }
        return false;
    }

    public int getFloorAreaSqft() {
        return (int) Math.round((roomWidthMm * (double) roomLengthMm) / 92903.04);
    }
}
