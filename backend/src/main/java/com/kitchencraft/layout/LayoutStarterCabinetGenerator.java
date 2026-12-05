package com.kitchencraft.layout;

import com.kitchencraft.entity.CabinetType;
import com.kitchencraft.entity.Design;
import com.kitchencraft.entity.DesignCabinet;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Deterministically generates collision-free starter cabinets for a selected kitchen layout,
 * respecting room measurements, active walls, and door/pillar obstacle segments.
 */
@Component
@RequiredArgsConstructor
public class LayoutStarterCabinetGenerator {

    private final LayoutRulesProperties rules;

    public List<DesignCabinet> generateStarterCabinets(
            Design design,
            KitchenLayoutType layoutType,
            RoomGeometry room,
            KitchenLayoutRequest request) {

        List<DesignCabinet> placed = new ArrayList<>();
        int depth = rules.getCounterDepthMm();
        int roomW = room.getRoomWidthMm();
        int roomL = room.getRoomLengthMm();
        String carcass = resolveCarcassCode(request != null ? request.getPreferredCabinetMaterial() : null);
        String shutter = resolveShutterCode(request != null ? request.getPreferredCabinetMaterial() : null);

        List<CabinetSpec> queue = buildDesiredModules(request);

        switch (layoutType) {
            case STRAIGHT -> placeAlongWall(design, placed, queue, KitchenLayoutRequest.WallSide.TOP, room, depth, carcass, shutter);
            case L_SHAPED -> {
                placeAlongWall(design, placed, queue, KitchenLayoutRequest.WallSide.TOP, room, depth, carcass, shutter);
                placeAlongWall(design, placed, queue, KitchenLayoutRequest.WallSide.LEFT, room, depth, carcass, shutter);
            }
            case U_SHAPED -> {
                placeAlongWall(design, placed, queue, KitchenLayoutRequest.WallSide.TOP, room, depth, carcass, shutter);
                placeAlongWall(design, placed, queue, KitchenLayoutRequest.WallSide.LEFT, room, depth, carcass, shutter);
                placeAlongWall(design, placed, queue, KitchenLayoutRequest.WallSide.RIGHT, room, depth, carcass, shutter);
            }
            case PARALLEL -> {
                placeAlongWall(design, placed, queue, KitchenLayoutRequest.WallSide.LEFT, room, depth, carcass, shutter);
                placeAlongWall(design, placed, queue, KitchenLayoutRequest.WallSide.RIGHT, room, depth, carcass, shutter);
            }
            case ISLAND -> {
                placeAlongWall(design, placed, queue, KitchenLayoutRequest.WallSide.TOP, room, depth, carcass, shutter);
                placeAlongWall(design, placed, queue, KitchenLayoutRequest.WallSide.LEFT, room, depth, carcass, shutter);
                placeIslandModules(design, placed, roomW, roomL, depth, carcass, shutter);
            }
        }
        return placed;
    }

    private record CabinetSpec(CabinetType type, int widthMm, int depthMm, int heightMm, String color, String notes) {}

    private List<CabinetSpec> buildDesiredModules(KitchenLayoutRequest request) {
        List<CabinetSpec> specs = new ArrayList<>();
        List<KitchenLayoutRequest.ApplianceType> apps = request != null && request.getRequiredAppliances() != null
                ? request.getRequiredAppliances()
                : Collections.emptyList();

        int depth = rules.getCounterDepthMm();
        specs.add(new CabinetSpec(CabinetType.TALL, 600, depth, 2100, "#1e293b", "Tall pantry / appliance tower"));

        if (apps.isEmpty() || apps.contains(KitchenLayoutRequest.ApplianceType.SINK)) {
            specs.add(new CabinetSpec(CabinetType.SINK_BASE, 900, depth, 860, "#0284c7", "Sink base workstation"));
        } else {
            specs.add(new CabinetSpec(CabinetType.BASE, 600, depth, 860, "#38bdf8", "Prep base cabinet"));
        }

        specs.add(new CabinetSpec(CabinetType.DRAWER_BASE, 600, depth, 860, "#64748b", "3-Drawer cutlery & utensil unit"));

        if (apps.isEmpty() || apps.contains(KitchenLayoutRequest.ApplianceType.HOB)) {
            specs.add(new CabinetSpec(CabinetType.HOB_BASE, 900, depth, 860, "#f97316", "Hob & cooktop base"));
        }

        specs.add(new CabinetSpec(CabinetType.BASE, 600, depth, 860, "#38bdf8", "Standard double-door base cabinet"));
        specs.add(new CabinetSpec(CabinetType.BASE, 600, depth, 860, "#475569", "Storage base unit"));
        return specs;
    }

    private void placeAlongWall(
            Design design,
            List<DesignCabinet> placed,
            List<CabinetSpec> queue,
            KitchenLayoutRequest.WallSide wall,
            RoomGeometry room,
            int depth,
            String carcass,
            String shutter) {

        List<RoomGeometry.Segment> segments = room.getUsableFloorSegmentsByWall().getOrDefault(wall, Collections.emptyList());
        int roomW = room.getRoomWidthMm();
        int roomL = room.getRoomLengthMm();
        double rotation = switch (wall) {
            case TOP -> 0.0;
            case LEFT -> 270.0;
            case RIGHT -> 90.0;
            case BOTTOM -> 180.0;
        };

        for (RoomGeometry.Segment seg : segments) {
            int cursor = seg.startMm();
            while (cursor < seg.endMm() && !queue.isEmpty()) {
                CabinetSpec spec = queue.get(0);
                if (cursor + spec.widthMm() > seg.endMm()) {
                    // Try smaller fallback module if remaining gap fits 450mm
                    if (seg.endMm() - cursor >= 600) {
                        spec = new CabinetSpec(CabinetType.BASE, 600, depth, 860, "#38bdf8", "Filler base module");
                    } else {
                        break;
                    }
                } else {
                    queue.remove(0);
                }

                double posX;
                double posY;
                switch (wall) {
                    case TOP -> {
                        posX = cursor;
                        posY = 0;
                    }
                    case BOTTOM -> {
                        posX = cursor;
                        posY = Math.max(0, roomL - depth);
                    }
                    case LEFT -> {
                        posX = 0;
                        posY = cursor;
                    }
                    case RIGHT -> {
                        posX = Math.max(0, roomW - depth);
                        posY = cursor;
                    }
                    default -> {
                        posX = cursor;
                        posY = 0;
                    }
                }

                DesignCabinet candidate = DesignCabinet.builder()
                        .design(design)
                        .cabinetType(spec.type())
                        .widthMm(spec.widthMm())
                        .depthMm(spec.depthMm())
                        .heightMm(spec.heightMm())
                        .posX(posX)
                        .posY(posY)
                        .posZ(0.0)
                        .rotation(rotation)
                        .carcassMaterial(carcass)
                        .shutterMaterial(shutter)
                        .finishColor(spec.color())
                        .notes(spec.notes())
                        .build();

                if (!overlapsAny(candidate, placed)) {
                    placed.add(candidate);
                    if (spec.type() != CabinetType.TALL) {
                        DesignCabinet overhead = DesignCabinet.builder()
                                .design(design)
                                .cabinetType(CabinetType.WALL)
                                .widthMm(spec.widthMm())
                                .depthMm(350)
                                .heightMm(720)
                                .posX(wall == KitchenLayoutRequest.WallSide.RIGHT ? Math.max(0, roomW - 350) : posX)
                                .posY(wall == KitchenLayoutRequest.WallSide.BOTTOM ? Math.max(0, roomL - 350) : posY)
                                .posZ(1450.0)
                                .rotation(rotation)
                                .carcassMaterial(carcass)
                                .shutterMaterial(shutter)
                                .finishColor("#94a3b8")
                                .notes("Overhead wall storage unit")
                                .build();
                        if (!overlapsAny(overhead, placed)) {
                            placed.add(overhead);
                        }
                    }
                }
                cursor += spec.widthMm();
            }
        }
    }

    private void placeIslandModules(
            Design design,
            List<DesignCabinet> placed,
            int roomW,
            int roomL,
            int depth,
            String carcass,
            String shutter) {

        int islandW = Math.min(1800, Math.max(rules.getMinIslandWidthMm(), roomW - 2 * (depth + rules.getMinIslandClearanceMm())));
        int islandModuleW = Math.min(900, islandW / 2);
        int startX = Math.max(depth + rules.getMinIslandClearanceMm(), (roomW - islandModuleW * 2) / 2);
        int startY = Math.max(depth + rules.getMinIslandClearanceMm(), (roomL - depth) / 2);

        for (int i = 0; i < 2; i++) {
            DesignCabinet islandUnit = DesignCabinet.builder()
                    .design(design)
                    .cabinetType(i == 0 ? CabinetType.DRAWER_BASE : CabinetType.BASE)
                    .widthMm(islandModuleW)
                    .depthMm(depth)
                    .heightMm(860)
                    .posX((double) startX + i * islandModuleW)
                    .posY((double) startY)
                    .posZ(0.0)
                    .rotation(0.0)
                    .carcassMaterial(carcass)
                    .shutterMaterial(shutter)
                    .finishColor("#0f766e")
                    .notes("Center island module")
                    .build();
            if (!overlapsAny(islandUnit, placed)) {
                placed.add(islandUnit);
            }
        }
    }

    private boolean overlapsAny(DesignCabinet a, List<DesignCabinet> others) {
        double aBottomZ = a.getPosZ();
        double aTopZ = aBottomZ + a.getHeightMm();
        boolean aRot = a.getRotation() == 90.0 || a.getRotation() == 270.0;
        double aW = aRot ? a.getDepthMm() : a.getWidthMm();
        double aD = aRot ? a.getWidthMm() : a.getDepthMm();

        for (DesignCabinet b : others) {
            double bBottomZ = b.getPosZ();
            double bTopZ = bBottomZ + b.getHeightMm();
            if (aTopZ <= bBottomZ || aBottomZ >= bTopZ) continue;

            boolean bRot = b.getRotation() == 90.0 || b.getRotation() == 270.0;
            double bW = bRot ? b.getDepthMm() : b.getWidthMm();
            double bD = bRot ? b.getWidthMm() : b.getDepthMm();

            if (a.getPosX() < b.getPosX() + bW && a.getPosX() + aW > b.getPosX() &&
                    a.getPosY() < b.getPosY() + bD && a.getPosY() + aD > b.getPosY()) {
                return true;
            }
        }
        return false;
    }

    private String resolveCarcassCode(String pref) {
        if (pref == null) return "BWR_PLYWOOD";
        String lower = pref.toLowerCase();
        if (lower.contains("hdhmr")) return "HDHMR";
        if (lower.contains("marine") || lower.contains("710")) return "BWP_PLYWOOD";
        if (lower.contains("mdf")) return "MDF";
        return "BWR_PLYWOOD";
    }

    private String resolveShutterCode(String pref) {
        if (pref == null) return "ACRYLIC";
        String lower = pref.toLowerCase();
        if (lower.contains("laminate") || lower.contains("matte")) return "LAMINATE";
        if (lower.contains("lacquer") || lower.contains("pu")) return "PU_LACQUER";
        if (lower.contains("membrane") || lower.contains("foil")) return "MEMBRANE";
        return "ACRYLIC";
    }
}
