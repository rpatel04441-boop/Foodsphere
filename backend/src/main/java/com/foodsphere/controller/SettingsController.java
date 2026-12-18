package com.foodsphere.controller;

import com.foodsphere.dto.AnalyticsDtos.AuditLogDto;
import com.foodsphere.dto.AnalyticsDtos.SettingsUpdateRequest;
import com.foodsphere.service.AuditLogService;
import com.foodsphere.service.SettingService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class SettingsController {

    private final SettingService settingService;
    private final AuditLogService auditLogService;

    public SettingsController(SettingService settingService, AuditLogService auditLogService) {
        this.settingService = settingService;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/settings/public")
    public ResponseEntity<Map<String, String>> getPublicSettings() {
        return ResponseEntity.ok(settingService.getPublicSettings());
    }

    @GetMapping("/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, String>> getAllSettings() {
        return ResponseEntity.ok(settingService.getAllSettings());
    }

    @PutMapping("/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, String>> updateSettings(@RequestBody SettingsUpdateRequest req, Authentication auth) {
        return ResponseEntity.ok(settingService.updateSettings(req.settings(), auth.getName()));
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<AuditLogDto>> getAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        return ResponseEntity.ok(auditLogService.getLogs(PageRequest.of(page, size)));
    }
}
