package com.kitchencraft.layout;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Backend-only LLM provider settings. API keys must be injected via environment variables
 * and are never exposed to the React frontend.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "kitchencraft.ai")
public class AiProviderProperties {

    private boolean enabled = true;
    private String baseUrl = "https://generativelanguage.googleapis.com/v1beta/openai";
    private String apiKey = "";
    private String model = "gemini-2.5-flash";
    private int timeoutSeconds = 15;
    private int maxTokens = 1400;
    private int rateLimitPerMinute = 10;
    private boolean devFallbackEnabled = false;

    public boolean hasConfiguredApiKey() {
        return enabled && apiKey != null && !apiKey.isBlank();
    }
}
