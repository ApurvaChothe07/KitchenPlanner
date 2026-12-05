package com.kitchencraft.layout;

import com.kitchencraft.entity.Design;
import com.kitchencraft.entity.LayoutType;
import com.kitchencraft.entity.Project;
import com.kitchencraft.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

/**
 * Persists AI layout suggestion sessions separately from approved kitchen designs.
 */
@Entity
@Table(name = "layout_suggestions", indexes = {
        @Index(name = "idx_layout_suggestions_project", columnList = "project_id"),
        @Index(name = "idx_layout_suggestions_owner", columnList = "owner_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LayoutSuggestionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(name = "request_payload_json", nullable = false, columnDefinition = "TEXT")
    private String requestPayloadJson;

    @Column(name = "feasibility_summary_json", nullable = false, columnDefinition = "TEXT")
    private String feasibilitySummaryJson;

    @Column(name = "ai_response_json", columnDefinition = "TEXT")
    private String aiResponseJson;

    @Column(name = "recommendations_json", nullable = false, columnDefinition = "TEXT")
    private String recommendationsJson;

    @Enumerated(EnumType.STRING)
    @Column(name = "recommended_layout", length = 50)
    private LayoutType recommendedLayout;

    @Enumerated(EnumType.STRING)
    @Column(name = "selected_layout", length = 50)
    private LayoutType selectedLayout;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "selected_design_id")
    private Design selectedDesign;

    @Column(name = "ai_provider", length = 100)
    private String aiProvider;

    @Column(name = "ai_model", length = 100)
    private String aiModel;

    @Enumerated(EnumType.STRING)
    @Column(name = "ai_status", nullable = false, length = 50)
    private LayoutSuggestionResponse.AiStatus aiStatus;

    @Column(name = "ai_latency_ms")
    private Long aiLatencyMs;

    @Column(name = "ai_tokens_used")
    private Integer aiTokensUsed;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
