-- ==============================================================================
-- V5: Create AI Layout Suggestions Schema
-- Persists room measurement requests, deterministic feasibility evaluations,
-- validated AI commentary, and layout selection links separately from designs.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS layout_suggestions (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    request_payload_json TEXT NOT NULL,
    feasibility_summary_json TEXT NOT NULL,
    ai_response_json TEXT,
    recommendations_json TEXT NOT NULL,
    recommended_layout VARCHAR(50),
    selected_layout VARCHAR(50),
    selected_design_id BIGINT REFERENCES designs(id) ON DELETE SET NULL,
    ai_provider VARCHAR(100),
    ai_model VARCHAR(100),
    ai_status VARCHAR(50) NOT NULL DEFAULT 'UNCONFIGURED',
    ai_latency_ms BIGINT,
    ai_tokens_used INT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_layout_suggestions_project ON layout_suggestions(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_layout_suggestions_owner ON layout_suggestions(owner_id);
