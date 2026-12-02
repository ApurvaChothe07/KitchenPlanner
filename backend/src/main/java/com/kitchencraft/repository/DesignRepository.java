package com.kitchencraft.repository;

import com.kitchencraft.dto.response.DesignSummaryResponse;
import com.kitchencraft.entity.Design;
import com.kitchencraft.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DesignRepository extends JpaRepository<Design, Long> {

    List<Design> findAllByProjectIdOrderByVersionDesc(Long projectId);

    @Query("""
            SELECT new com.kitchencraft.dto.response.DesignSummaryResponse(
                d.id,
                d.project.id,
                d.name,
                d.version,
                d.roomWidthMm,
                d.roomLengthMm,
                d.roomHeightMm,
                d.layoutType,
                COUNT(c.id),
                d.createdAt,
                d.updatedAt
            )
            FROM Design d
            LEFT JOIN d.cabinets c
            WHERE d.project.id = :projectId
            GROUP BY d.id, d.project.id, d.name, d.version, d.roomWidthMm, d.roomLengthMm, d.roomHeightMm, d.layoutType, d.createdAt, d.updatedAt
            ORDER BY d.version DESC
            """)
    List<DesignSummaryResponse> findDesignSummariesByProjectId(@Param("projectId") Long projectId);

    @EntityGraph(attributePaths = {"cabinets", "project", "project.owner"})
    Optional<Design> findWithDetailsById(Long id);

    long countByProjectId(Long projectId);

    Optional<Design> findByIdAndProjectOwner(Long id, User owner);

    boolean existsByProjectIdAndVersion(Long projectId, Integer version);

    @Query("SELECT MAX(d.version) FROM Design d WHERE d.project.id = :projectId")
    Optional<Integer> findMaxVersionByProjectId(@Param("projectId") Long projectId);
}
