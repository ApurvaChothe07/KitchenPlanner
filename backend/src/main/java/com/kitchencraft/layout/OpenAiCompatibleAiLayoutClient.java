package com.kitchencraft.layout;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.SocketTimeoutException;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Provider-agnostic OpenAI-compatible Chat Completions client (supports Gemini OpenAI endpoint,
 * OpenAI, Groq, and OpenRouter) with strict timeout, JSON validation, PII exclusion, and no fake fallbacks.
 */
@Service
@Slf4j
public class OpenAiCompatibleAiLayoutClient implements AiLayoutClient {

    @FunctionalInterface
    interface JsonHttpTransport {
        ResponseEntity<String> post(String endpoint, String apiKey, String requestBody, int timeoutSeconds);
    }

    private final AiProviderProperties properties;
    private final ObjectMapper objectMapper;
    private final JsonHttpTransport transport;

    @Autowired
    public OpenAiCompatibleAiLayoutClient(AiProviderProperties properties, ObjectMapper objectMapper) {
        this(properties, objectMapper, (endpoint, apiKey, requestBody, timeoutSeconds) -> {
            int timeoutMs = Math.max(3000, timeoutSeconds * 1000);
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(Duration.ofMillis(Math.min(10000, timeoutMs)));
            factory.setReadTimeout(Duration.ofMillis(timeoutMs));

            RestClient client = RestClient.builder()
                    .requestFactory(factory)
                    .build();

            return client.post()
                    .uri(endpoint)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("Authorization", "Bearer " + apiKey)
                    .body(requestBody)
                    .retrieve()
                    .toEntity(String.class);
        });
    }

    OpenAiCompatibleAiLayoutClient(
            AiProviderProperties properties,
            ObjectMapper objectMapper,
            JsonHttpTransport transport) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.transport = transport;
    }

    @Override
    public AiCallOutcome generateRecommendations(
            KitchenLayoutRequest request,
            RoomGeometry room,
            List<LayoutValidationResult> deterministicResults,
            List<String> catalogMaterialSummary) {

        if (!properties.hasConfiguredApiKey()) {
            return AiCallOutcome.builder()
                    .status(LayoutSuggestionResponse.AiStatus.UNCONFIGURED)
                    .provider(resolveProviderName(properties.getBaseUrl()))
                    .model(properties.getModel())
                    .statusMessage("AI provider API key (AI_API_KEY) is not configured on the server. Showing verified Java engineering feasibility & scoring results.")
                    .build();
        }

        long startMs = System.currentTimeMillis();
        String endpoint = normalizeChatCompletionsUrl(properties.getBaseUrl());

        try {
            String requestBodyJson = buildChatCompletionsPayload(request, room, deterministicResults, catalogMaterialSummary);
            ResponseEntity<String> response = transport.post(
                    endpoint,
                    properties.getApiKey().trim(),
                    requestBodyJson,
                    properties.getTimeoutSeconds()
            );
            long latencyMs = System.currentTimeMillis() - startMs;

            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                log.warn("AI provider returned HTTP status [{}] in {} ms", response.getStatusCode().value(), latencyMs);
                return AiCallOutcome.builder()
                        .status(LayoutSuggestionResponse.AiStatus.UNAVAILABLE)
                        .provider(resolveProviderName(properties.getBaseUrl()))
                        .model(properties.getModel())
                        .latencyMs(latencyMs)
                        .statusMessage("AI provider temporarily unavailable (HTTP " + response.getStatusCode().value() + "). Showing deterministic Java feasibility results.")
                        .build();
            }

            JsonNode root = objectMapper.readTree(response.getBody());
            Integer tokensUsed = root.path("usage").path("total_tokens").isInt()
                    ? root.path("usage").path("total_tokens").asInt()
                    : null;

            String content = root.path("choices").path(0).path("message").path("content").asText(null);
            if (content == null || content.isBlank()) {
                return AiCallOutcome.builder()
                        .status(LayoutSuggestionResponse.AiStatus.INVALID_RESPONSE)
                        .provider(resolveProviderName(properties.getBaseUrl()))
                        .model(properties.getModel())
                        .latencyMs(latencyMs)
                        .tokensUsed(tokensUsed)
                        .statusMessage("AI provider returned an empty response. Showing deterministic Java feasibility results.")
                        .build();
            }

            String cleanedJson = stripMarkdownFences(content);
            AiStructuredResponse parsed = objectMapper.readValue(cleanedJson, AiStructuredResponse.class);
            if (parsed == null || parsed.getRecommendations() == null) {
                throw new IllegalArgumentException("Parsed AI response missing recommendations array");
            }

            log.info("AI layout evaluation succeeded: provider=[{}], model=[{}], latencyMs=[{}], tokens=[{}]",
                    resolveProviderName(properties.getBaseUrl()), properties.getModel(), latencyMs, tokensUsed);

            return AiCallOutcome.builder()
                    .status(LayoutSuggestionResponse.AiStatus.SUCCESS)
                    .parsedResponse(parsed)
                    .rawResponseJson(cleanedJson)
                    .provider(resolveProviderName(properties.getBaseUrl()))
                    .model(properties.getModel())
                    .latencyMs(latencyMs)
                    .tokensUsed(tokensUsed)
                    .statusMessage("AI layout advisory combined with deterministic engineering checks.")
                    .build();

        } catch (ResourceAccessException ex) {
            long latencyMs = System.currentTimeMillis() - startMs;
            if (isTimeoutException(ex)) {
                log.warn("AI provider timed out after {} ms", latencyMs);
                return AiCallOutcome.builder()
                        .status(LayoutSuggestionResponse.AiStatus.TIMEOUT)
                        .provider(resolveProviderName(properties.getBaseUrl()))
                        .model(properties.getModel())
                        .latencyMs(latencyMs)
                        .statusMessage("AI provider request timed out after " + properties.getTimeoutSeconds() + "s. Showing deterministic Java feasibility results.")
                        .build();
            }
            log.warn("AI provider network failure: {}", ex.getMessage());
            return AiCallOutcome.builder()
                    .status(LayoutSuggestionResponse.AiStatus.UNAVAILABLE)
                    .provider(resolveProviderName(properties.getBaseUrl()))
                    .model(properties.getModel())
                    .latencyMs(latencyMs)
                    .statusMessage("AI service unavailable. Showing deterministic Java feasibility results.")
                    .build();
        } catch (RestClientResponseException ex) {
            long latencyMs = System.currentTimeMillis() - startMs;
            log.warn("AI provider returned HTTP status [{}] in {} ms", ex.getStatusCode().value(), latencyMs);
            return AiCallOutcome.builder()
                    .status(LayoutSuggestionResponse.AiStatus.UNAVAILABLE)
                    .provider(resolveProviderName(properties.getBaseUrl()))
                    .model(properties.getModel())
                    .latencyMs(latencyMs)
                    .statusMessage("AI provider temporarily unavailable (HTTP " + ex.getStatusCode().value() + "). Showing deterministic Java feasibility results.")
                    .build();
        } catch (JsonProcessingException | IllegalArgumentException ex) {
            long latencyMs = System.currentTimeMillis() - startMs;
            log.warn("AI provider returned malformed JSON payload: {}", ex.getMessage());
            return AiCallOutcome.builder()
                    .status(LayoutSuggestionResponse.AiStatus.INVALID_RESPONSE)
                    .provider(resolveProviderName(properties.getBaseUrl()))
                    .model(properties.getModel())
                    .latencyMs(latencyMs)
                    .statusMessage("AI returned malformed structured JSON. Showing verified deterministic Java feasibility results.")
                    .build();
        } catch (Exception ex) {
            long latencyMs = System.currentTimeMillis() - startMs;
            log.warn("AI provider call failed: {}", ex.getMessage());
            return AiCallOutcome.builder()
                    .status(LayoutSuggestionResponse.AiStatus.UNAVAILABLE)
                    .provider(resolveProviderName(properties.getBaseUrl()))
                    .model(properties.getModel())
                    .latencyMs(latencyMs)
                    .statusMessage("AI service unavailable. Showing deterministic Java feasibility results.")
                    .build();
        }
    }

    private boolean isTimeoutException(Throwable ex) {
        Throwable cursor = ex;
        while (cursor != null) {
            if (cursor instanceof SocketTimeoutException) {
                return true;
            }
            cursor = cursor.getCause();
        }
        return ex.getMessage() != null && ex.getMessage().toLowerCase().contains("timed out");
    }

    String buildChatCompletionsPayload(
            KitchenLayoutRequest request,
            RoomGeometry room,
            List<LayoutValidationResult> deterministicResults,
            List<String> catalogMaterialSummary) throws JsonProcessingException {

        String systemPrompt = """
                You are a senior modular kitchen interior planning assistant.
                Analyze the deterministic room geometry, physical feasibility checks, budget constraints, and preferences.
                CRITICAL RULES:
                1. NEVER override deterministic Java feasibility (`feasible: false` must stay `feasible: false`).
                2. NEVER invent dimensions, clearances, or prices. Only reference provided numbers and catalog rates.
                3. Return ONLY valid JSON matching this schema:
                   {
                     "recommendedLayout": "STRAIGHT|L_SHAPED|U_SHAPED|PARALLEL|ISLAND|null",
                     "recommendations": [
                       {
                         "layoutType": "STRAIGHT|L_SHAPED|U_SHAPED|PARALLEL|ISLAND",
                         "feasible": true,
                         "rank": 1,
                         "score": 88,
                         "reason": "Clear architectural explanation",
                         "advantages": ["..."],
                         "disadvantages": ["..."],
                         "budgetFit": "WITHIN_BUDGET|NEAR_BUDGET_UPPER_LIMIT|OVER_BUDGET|UNDER_UTILIZED_BUDGET|BUDGET_NOT_SPECIFIED|PRICING_UNAVAILABLE",
                         "warnings": ["..."]
                       }
                     ],
                     "generalAdvice": ["..."],
                     "missingInformation": ["..."]
                   }
                """;

        // Strictly anonymized, PII-free architectural payload
        Map<String, Object> roomMm = new LinkedHashMap<>();
        roomMm.put("widthMm", room.getRoomWidthMm());
        roomMm.put("lengthMm", room.getRoomLengthMm());
        roomMm.put("ceilingHeightMm", room.getCeilingHeightMm());
        roomMm.put("shape", room.getRoomShape());
        roomMm.put("openings", room.getOpenings());
        roomMm.put("obstacles", room.getObstacles());
        roomMm.put("utilityPoints", room.getUtilityPoints());

        Map<String, Object> preferences = new LinkedHashMap<>();
        preferences.put("style", request.getPreferredStyle() != null ? request.getPreferredStyle().name() : "MODERN");
        preferences.put("customStyle", request.getCustomStyleName() != null ? request.getCustomStyleName() : "");
        preferences.put("storage", request.getStorageRequirement() != null ? request.getStorageRequirement().name() : "MEDIUM");
        preferences.put("preferredCabinetMaterial", request.getPreferredCabinetMaterial() != null ? request.getPreferredCabinetMaterial() : "");
        preferences.put("preferredCountertopMaterial", request.getPreferredCountertopMaterial() != null ? request.getPreferredCountertopMaterial() : "");
        preferences.put("numberOfUsers", request.getNumberOfUsers() != null ? request.getNumberOfUsers() : 2);
        preferences.put("requiredAppliances", request.getRequiredAppliances());
        preferences.put("budgetMin", request.getBudgetMin());
        preferences.put("budgetMax", request.getBudgetMax());
        preferences.put("notes", request.getNotes() != null ? request.getNotes() : "");

        Map<String, Object> userContext = new LinkedHashMap<>();
        userContext.put("roomMm", roomMm);
        userContext.put("preferences", preferences);
        userContext.put("javaFeasibilityEvaluations", deterministicResults);
        userContext.put("catalogMaterials", catalogMaterialSummary);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", properties.getModel());
        body.put("temperature", 0.2);
        body.put("max_tokens", properties.getMaxTokens());
        body.put("response_format", Map.of("type", "json_object"));
        body.put("messages", List.of(
                Map.of("role", "system", "content", systemPrompt),
                Map.of("role", "user", "content", objectMapper.writeValueAsString(userContext))
        ));
        return objectMapper.writeValueAsString(body);
    }

    private String stripMarkdownFences(String content) {
        String trimmed = content.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline != -1) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }

    private String normalizeChatCompletionsUrl(String baseUrl) {
        String trimmed = (baseUrl == null || baseUrl.isBlank())
                ? "https://generativelanguage.googleapis.com/v1beta/openai"
                : baseUrl.trim();
        if (trimmed.endsWith("/chat/completions")) {
            return trimmed;
        }
        if (trimmed.endsWith("/")) {
            return trimmed + "chat/completions";
        }
        return trimmed + "/chat/completions";
    }

    private String resolveProviderName(String baseUrl) {
        if (baseUrl == null) return "openai-compatible";
        String lower = baseUrl.toLowerCase();
        if (lower.contains("generativelanguage.googleapis.com")) return "google-gemini";
        if (lower.contains("api.openai.com")) return "openai";
        if (lower.contains("api.groq.com")) return "groq";
        if (lower.contains("openrouter.ai")) return "openrouter";
        return "openai-compatible";
    }
}
