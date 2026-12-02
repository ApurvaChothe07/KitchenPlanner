package com.kitchencraft.dto.response;

import com.kitchencraft.entity.LayoutType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DesignSummaryResponse {
    private Long id;
    private Long projectId;
    private String name;
    private Integer version;
    private Integer roomWidthMm;
    private Integer roomLengthMm;
    private Integer roomHeightMm;
    private LayoutType layoutType;
    private int cabinetCount;
    private Instant createdAt;
    private Instant updatedAt;

    public DesignSummaryResponse(
            Long id,
            Long projectId,
            String name,
            Integer version,
            Integer roomWidthMm,
            Integer roomLengthMm,
            Integer roomHeightMm,
            LayoutType layoutType,
            long cabinetCount,
            Instant createdAt,
            Instant updatedAt) {
        this.id = id;
        this.projectId = projectId;
        this.name = name;
        this.version = version;
        this.roomWidthMm = roomWidthMm;
        this.roomLengthMm = roomLengthMm;
        this.roomHeightMm = roomHeightMm;
        this.layoutType = layoutType;
        this.cabinetCount = Math.toIntExact(cabinetCount);
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }
}
