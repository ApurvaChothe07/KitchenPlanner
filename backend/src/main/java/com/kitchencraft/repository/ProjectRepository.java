package com.kitchencraft.repository;

import com.kitchencraft.dto.response.ProjectResponse;
import com.kitchencraft.entity.Project;
import com.kitchencraft.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findAllByOwnerOrderByUpdatedAtDesc(User owner);

    @Query("""
            SELECT new com.kitchencraft.dto.response.ProjectResponse(
                p.id,
                p.owner.id,
                p.name,
                p.clientName,
                p.clientEmail,
                p.clientPhone,
                p.clientAddress,
                p.status,
                COUNT(d.id),
                p.createdAt,
                p.updatedAt
            )
            FROM Project p
            LEFT JOIN p.designs d
            WHERE LOWER(p.owner.email) = LOWER(:email)
            GROUP BY p.id, p.owner.id, p.name, p.clientName, p.clientEmail, p.clientPhone, p.clientAddress, p.status, p.createdAt, p.updatedAt
            ORDER BY p.updatedAt DESC
            """)
    List<ProjectResponse> findProjectResponsesByOwnerEmail(@Param("email") String email);

    @Query("SELECT p FROM Project p JOIN FETCH p.owner WHERE p.id = :id")
    Optional<Project> findWithOwnerById(@Param("id") Long id);

    Optional<Project> findByIdAndOwner(Long id, User owner);

    boolean existsByIdAndOwner(Long id, User owner);
}
