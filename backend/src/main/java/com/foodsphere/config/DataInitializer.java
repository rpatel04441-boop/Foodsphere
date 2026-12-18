package com.foodsphere.config;

import com.foodsphere.entity.*;
import com.foodsphere.repository.AppSettingRepository;
import com.foodsphere.repository.RoleRepository;
import com.foodsphere.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final String PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#%!";
    private static final Pattern BCRYPT_HASH_PATTERN = Pattern.compile("^\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53}$");

    // Pre-computed BCrypt-12 digests for idempotent demo recovery without storing plaintext credentials in code.
    private static final String DEMO_ADMIN_BCRYPT = "$2a$12$1Zk8Hz60Ds9azHRMmA6Nqu4/sHEU.YukKVxpcFkhLCK8KtZ7rX2KO";
    private static final String DEMO_MANAGER_BCRYPT = "$2a$12$ak99Rn3fdrmdQKCDK2FcC.J2/aD9wiVS.yx0z/s0bRDyeWk1vtN.C";
    private static final String DEMO_STAFF_BCRYPT = "$2a$12$7TCryuNfDZrIDcIyA4nhpeP4VnvwplNhTpOU/4UHcn3U98w6ZN9Nm";

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final AppSettingRepository settingRepository;
    private final PasswordEncoder passwordEncoder;
    private final Environment environment;

    private final String initAdminUsername;
    private final String initAdminPassword;
    private final String initAdminEmail;
    private final boolean demoUsersEnabled;

    public DataInitializer(
            RoleRepository roleRepository,
            UserRepository userRepository,
            AppSettingRepository settingRepository,
            PasswordEncoder passwordEncoder,
            Environment environment,
            @Value("${app.init.admin.username:admin}") String initAdminUsername,
            @Value("${app.init.admin.password:}") String initAdminPassword,
            @Value("${app.init.admin.email:admin@foodsphere.local}") String initAdminEmail,
            @Value("${app.init.demo-users-enabled:false}") boolean demoUsersEnabled) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.settingRepository = settingRepository;
        this.passwordEncoder = passwordEncoder;
        this.environment = environment;
        this.initAdminUsername = initAdminUsername;
        this.initAdminPassword = initAdminPassword;
        this.initAdminEmail = initAdminEmail;
        this.demoUsersEnabled = demoUsersEnabled;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Role adminRole = ensureRole(RoleName.ROLE_ADMIN, "Full system administration, settings, payroll, and overrides");
        Role managerRole = ensureRole(RoleName.ROLE_MANAGER, "Restaurant operations, menu, inventory, analytics, and billing");
        Role staffRole = ensureRole(RoleName.ROLE_STAFF, "Order taking, table management, kitchen status, and POS payments");

        ensureDefaultSettings();

        if (initAdminPassword != null && !initAdminPassword.isBlank()) {
            ensureAccount(
                    initAdminUsername,
                    initAdminEmail,
                    "FoodSphere Administrator",
                    "+91-80-4123-9876",
                    adminRole,
                    initAdminPassword,
                    null
            );
        } else if ("admin".equals(initAdminUsername) && demoUsersEnabled) {
            ensureAccount(
                    initAdminUsername,
                    initAdminEmail,
                    "FoodSphere Administrator",
                    "+91-80-4123-9876",
                    adminRole,
                    null,
                    DEMO_ADMIN_BCRYPT
            );
        } else if (userRepository.countByRoleName(RoleName.ROLE_ADMIN) == 0) {
            String generatedPassword = generateRandomPassword(16);
            ensureAccount(
                    initAdminUsername,
                    initAdminEmail,
                    "FoodSphere Administrator",
                    "+91-80-4123-9876",
                    adminRole,
                    generatedPassword,
                    null
            );
            log.warn("[FoodSphere Security Bootstrap] Created initial admin '{}' with generated one-time password.",
                    initAdminUsername);
        }

        if (demoUsersEnabled) {
            ensureAccount(
                    "manager",
                    "manager@foodsphere.local",
                    "Priya Nair (Manager)",
                    "+91-98101-11002",
                    managerRole,
                    environment.getProperty("FOODSPHERE_INIT_MANAGER_PASSWORD"),
                    DEMO_MANAGER_BCRYPT
            );
            ensureAccount(
                    "staff",
                    "staff@foodsphere.local",
                    "Vikram Joshi (Staff)",
                    "+91-98101-11005",
                    staffRole,
                    environment.getProperty("FOODSPHERE_INIT_STAFF_PASSWORD"),
                    DEMO_STAFF_BCRYPT
            );
        }
    }

    private void ensureAccount(
            String username,
            String email,
            String fullName,
            String phone,
            Role expectedRole,
            String rawPasswordOverride,
            String fallbackBcryptHash) {
        Optional<User> existingOpt = userRepository.findByUsername(username);
        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            boolean updated = false;

            if (existing.getRole() == null || existing.getRole().getName() != expectedRole.getName()) {
                existing.setRole(expectedRole);
                updated = true;
            }
            if (!Boolean.TRUE.equals(existing.getIsActive())) {
                existing.setIsActive(true);
                updated = true;
            }

            String storedHash = existing.getPasswordHash();
            boolean validBcrypt = storedHash != null && BCRYPT_HASH_PATTERN.matcher(storedHash).matches();
            if (!validBcrypt) {
                String repairedHash = resolvePasswordHash(rawPasswordOverride, fallbackBcryptHash);
                if (repairedHash != null) {
                    existing.setPasswordHash(repairedHash);
                    updated = true;
                    log.warn("[FoodSphere Security Bootstrap] Repaired invalid password hash format for account '{}'.", username);
                }
            } else if (rawPasswordOverride != null && !rawPasswordOverride.isBlank()
                    && !passwordEncoder.matches(rawPasswordOverride, storedHash)) {
                existing.setPasswordHash(passwordEncoder.encode(rawPasswordOverride));
                updated = true;
                log.info("[FoodSphere Security Bootstrap] Synchronized password hash for account '{}' from environment config.", username);
            }

            if (updated) {
                userRepository.save(existing);
            }
            log.debug("[FoodSphere Security Bootstrap] Verified BCrypt account '{}' with role {}.", username, expectedRole.getName());
            return;
        }

        String hashToStore = resolvePasswordHash(rawPasswordOverride, fallbackBcryptHash);
        if (hashToStore == null) {
            return;
        }

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setFullName(fullName);
        user.setPhone(phone);
        user.setRole(expectedRole);
        user.setIsActive(true);
        user.setPasswordHash(hashToStore);
        userRepository.save(user);
        log.info("[FoodSphere Security Bootstrap] Provisioned {} account '{}' with verified BCrypt hash.", expectedRole.getName(), username);
    }

    private String resolvePasswordHash(String rawPassword, String fallbackBcryptHash) {
        if (rawPassword != null && !rawPassword.isBlank()) {
            return passwordEncoder.encode(rawPassword);
        }
        if (fallbackBcryptHash != null && BCRYPT_HASH_PATTERN.matcher(fallbackBcryptHash).matches()) {
            return fallbackBcryptHash;
        }
        return null;
    }

    private Role ensureRole(RoleName roleName, String description) {
        return roleRepository.findByName(roleName)
                .orElseGet(() -> roleRepository.save(new Role(roleName, description)));
    }

    private void ensureDefaultSettings() {
        Map<String, String> defaults = Map.of(
                "restaurant_name", "FoodSphere Kitchen & Bistro",
                "restaurant_tagline", "Smarter Dining. Better Management.",
                "restaurant_address", "42 Tech Park Avenue, Sector 18, Bengaluru 560103",
                "restaurant_phone", "+91 80 4123 9876",
                "restaurant_email", "hello@foodsphere.io",
                "restaurant_gstin", "29AABCF1234D1Z5",
                "gst_rate", "5.00",
                "currency_symbol", "\u20B9",
                "loyalty_points_per_100", "5",
                "low_stock_alert_enabled", "true"
        );
        defaults.forEach((key, value) -> {
            if (!settingRepository.existsById(key)) {
                settingRepository.save(new AppSetting(key, value, "Default FoodSphere configuration"));
            }
        });
    }

    private String generateRandomPassword(int length) {
        SecureRandom random = new SecureRandom();
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(PASSWORD_CHARS.charAt(random.nextInt(PASSWORD_CHARS.length())));
        }
        return sb.toString();
    }
}
