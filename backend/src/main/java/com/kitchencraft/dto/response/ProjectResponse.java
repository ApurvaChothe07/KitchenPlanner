package com.kitchencraft.dto.response;

import com.kitchencraft.entity.ProjectStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjectResponse {
    private Long id;
    private Long ownerId;
    private String name;
    private String clientName;
    private String clientEmail;
    private String clientPhone;
    private String clientAddress;
    private ProjectStatus status;
    private int designCount;
    private Instant createdAt;
    private Instant updatedAt;

    public ProjectResponse(
            Long id,
            Long ownerId,
            String name,
            String clientName,
            String clientEmail,
            String clientPhone,
            String clientAddress,
            ProjectStatus status,
            long designCount,
            Instant createdAt,
            Instant updatedAt) {
        this.id = id;
        this.ownerId = ownerId;
        this.name = name;
        this.clientName = clientName;
        this.clientEmail = clientEmail;
        this.clientPhone = clientPhone;
        this.clientAddress = clientAddress;
        this.status = status;
        this.designCount = Math.toIntExact(designCount);
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }
}
