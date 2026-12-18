package com.foodsphere.service;

import com.foodsphere.entity.AppSetting;
import com.foodsphere.exception.BadRequestException;
import com.foodsphere.repository.AppSettingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class SettingService {

    private final AppSettingRepository settingRepository;
    private final AuditLogService auditLogService;

    public SettingService(AppSettingRepository settingRepository, AuditLogService auditLogService) {
        this.settingRepository = settingRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Map<String, String> getAllSettings() {
        Map<String, String> map = new LinkedHashMap<>();
        settingRepository.findAll().forEach(s -> map.put(s.getSettingKey(), s.getSettingValue()));
        return map;
    }

    @Transactional(readOnly = true)
    public Map<String, String> getPublicSettings() {
        Map<String, String> all = getAllSettings();
        Map<String, String> pub = new LinkedHashMap<>();
        for (String key : new String[]{
                "restaurant_name", "restaurant_tagline", "restaurant_address",
                "restaurant_phone", "restaurant_email", "restaurant_gstin",
                "gst_rate", "currency_symbol"
        }) {
            if (all.containsKey(key)) {
                pub.put(key, all.get(key));
            }
        }
        return pub;
    }

    @Transactional(readOnly = true)
    public BigDecimal getGstRate() {
        return settingRepository.findById("gst_rate")
                .map(s -> {
                    try {
                        return new BigDecimal(s.getSettingValue());
                    } catch (NumberFormatException e) {
                        return new BigDecimal("5.00");
                    }
                })
                .orElse(new BigDecimal("5.00"));
    }

    @Transactional(readOnly = true)
    public int getLoyaltyPointsPer100() {
        return settingRepository.findById("loyalty_points_per_100")
                .map(s -> {
                    try {
                        return Integer.parseInt(s.getSettingValue());
                    } catch (NumberFormatException e) {
                        return 5;
                    }
                })
                .orElse(5);
    }

    @Transactional
    public Map<String, String> updateSettings(Map<String, String> updates, String actor) {
        if (updates == null || updates.isEmpty()) {
            throw new BadRequestException("Settings payload cannot be empty");
        }
        if (updates.containsKey("gst_rate")) {
            try {
                BigDecimal rate = new BigDecimal(updates.get("gst_rate"));
                if (rate.compareTo(BigDecimal.ZERO) < 0 || rate.compareTo(new BigDecimal("50.00")) > 0) {
                    throw new BadRequestException("GST rate must be between 0 and 50%");
                }
            } catch (NumberFormatException ex) {
                throw new BadRequestException("Invalid GST rate format");
            }
        }
        updates.forEach((k, v) -> {
            if (k != null && !k.isBlank() && v != null) {
                AppSetting setting = settingRepository.findById(k)
                        .orElse(new AppSetting(k, v, "Updated via FoodSphere Settings"));
                setting.setSettingValue(v.trim());
                settingRepository.save(setting);
            }
        });
        auditLogService.log(actor, "UPDATE_SETTINGS", "APP_SETTINGS", "CONFIG", "Updated keys: " + updates.keySet());
        return getAllSettings();
    }
}
