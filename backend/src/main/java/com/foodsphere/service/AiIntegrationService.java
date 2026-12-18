package com.foodsphere.service;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AiIntegrationService {

    private final RestClient aiRestClient;

    public AiIntegrationService(RestClient aiRestClient) {
        this.aiRestClient = aiRestClient;
    }

    public Map<String, Object> getSalesForecast(int horizonDays) {
        return getFromAi("/api/ai/sales-forecast?days=" + horizonDays);
    }

    public Map<String, Object> getRecommendations(Long customerId, int limit, boolean vegOnly) {
        StringBuilder path = new StringBuilder("/api/ai/recommendations?limit=").append(limit)
                .append("&veg_only=").append(vegOnly);
        if (customerId != null) {
            path.append("&customer_id=").append(customerId);
        }
        return getFromAi(path.toString());
    }

    public Map<String, Object> getInventoryPredictions(int horizonDays) {
        return getFromAi("/api/ai/inventory-predictions?days=" + horizonDays);
    }

    public Map<String, Object> getBusinessInsights() {
        return getFromAi("/api/ai/business-insights");
    }

    public Map<String, Object> askAssistant(String query) {
        try {
            Map<String, Object> response = aiRestClient.post()
                    .uri("/api/ai/assistant")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("question", query))
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
            return response != null ? response : Map.of("status", "empty");
        } catch (Exception ex) {
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("status", "unavailable");
            err.put("answer", "FoodSphere AI service is currently unreachable (" + ex.getMessage() + "). Ensure the FastAPI AI service is running on port 8000.");
            err.put("intent", "error");
            err.put("data", Map.of());
            return err;
        }
    }

    private Map<String, Object> getFromAi(String uri) {
        try {
            Map<String, Object> response = aiRestClient.get()
                    .uri(uri)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
            return response != null ? response : Map.of("status", "empty");
        } catch (Exception ex) {
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("status", "unavailable");
            err.put("message", "AI service unavailable: " + ex.getMessage());
            return err;
        }
    }
}
