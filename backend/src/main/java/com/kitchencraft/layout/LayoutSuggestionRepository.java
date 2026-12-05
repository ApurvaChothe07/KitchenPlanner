package com.kitchencraft.layout;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LayoutSuggestionRepository extends JpaRepository<LayoutSuggestionEntity, Long> {

    List<LayoutSuggestionEntity> findAllByProjectIdOrderByCreatedAtDesc(Long projectId);

    Optional<LayoutSuggestionEntity> findByIdAndProjectId(Long id, Long projectId);
}
