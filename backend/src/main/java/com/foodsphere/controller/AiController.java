package com.foodsphere.controller;

import com.foodsphere.service.AiIntegrationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiIntegrationService aiService;

    public AiController(AiIntegrationService aiService) {
        this.aiService = aiService;
    }

    @GetMapping("/sales-forecast")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<Map<String, Object>> salesForecast(@RequestParam(defaultValue = "7") int days) {
        return ResponseEntity.ok(aiService.getSalesForecast(days));
    }

    @GetMapping("/recommendations")
    public ResponseEntity<Map<String, Object>> recommendations(
            @RequestParam(required = false) Long customerId,
            @RequestParam(defaultValue = "6") int limit,
            @RequestParam(defaultValue = "false") boolean vegOnly) {
        return ResponseEntity.ok(aiService.getRecommendations(customerId, limit, vegOnly));
    }

    @GetMapping("/inventory-predictions")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<Map<String, Object>> inventoryPredictions(@RequestParam(defaultValue = "7") int days) {
        return ResponseEntity.ok(aiService.getInventoryPredictions(days));
    }

    @GetMapping("/business-insights")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<Map<String, Object>> businessInsights() {
        return ResponseEntity.ok(aiService.getBusinessInsights());
    }

    @PostMapping("/assistant")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<Map<String, Object>> assistant(@RequestBody Map<String, String> payload) {
        String question = payload.getOrDefault("question", "");
        return ResponseEntity.ok(aiService.askAssistant(question));
    }
}
