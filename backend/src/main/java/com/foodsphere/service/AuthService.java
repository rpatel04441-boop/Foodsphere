package com.foodsphere.service;

import com.foodsphere.dto.AuthDtos.*;
import com.foodsphere.entity.Role;
import com.foodsphere.entity.RoleName;
import com.foodsphere.entity.User;
import com.foodsphere.exception.BadRequestException;
import com.foodsphere.exception.DuplicateResourceException;
import com.foodsphere.exception.ResourceNotFoundException;
import com.foodsphere.repository.RoleRepository;
import com.foodsphere.repository.UserRepository;
import com.foodsphere.security.JwtService;
import com.foodsphere.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditLogService auditLogService;
    private final long jwtExpirationMs;

    public AuthService(
            AuthenticationManager authenticationManager,
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuditLogService auditLogService,
            @Value("${app.jwt.expiration-ms:86400000}") long jwtExpirationMs) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditLogService = auditLogService;
        this.jwtExpirationMs = jwtExpirationMs;
    }

    @Transactional
    public LoginResponse login(LoginRequest request) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username().trim(), request.password())
        );
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);

        String token = jwtService.generateToken(principal);
        auditLogService.log(user.getUsername(), "LOGIN", "USER", String.valueOf(user.getId()),
                "Successful login with role " + user.getRole().getName().name());

        return new LoginResponse(token, "Bearer", jwtExpirationMs, toProfileDto(user));
    }

    @Transactional
    public UserProfileDto register(RegisterRequest request, String actorUsername) {
        if (userRepository.existsByUsername(request.username().trim())) {
            throw new DuplicateResourceException("Username already exists: " + request.username());
        }
        if (userRepository.existsByEmail(request.email().trim().toLowerCase())) {
            throw new DuplicateResourceException("Email already registered: " + request.email());
        }

        RoleName roleName = parseRoleName(request.role());
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName));

        User user = new User();
        user.setUsername(request.username().trim());
        user.setEmail(request.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        user.setPhone(request.phone());
        user.setRole(role);
        user.setIsActive(true);

        User saved = userRepository.save(user);
        auditLogService.log(actorUsername, "CREATE_USER", "USER", String.valueOf(saved.getId()),
                "Registered user " + saved.getUsername() + " with role " + roleName);
        return toProfileDto(saved);
    }

    @Transactional(readOnly = true)
    public UserProfileDto getProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return toProfileDto(user);
    }

    @Transactional
    public UserProfileDto updateProfile(String username, UpdateProfileRequest request) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        String cleanEmail = request.email().trim().toLowerCase();
        userRepository.findByEmail(cleanEmail)
                .filter(existing -> !existing.getId().equals(user.getId()))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("Email already in use by another account");
                });
        user.setFullName(request.fullName().trim());
        user.setEmail(cleanEmail);
        user.setPhone(request.phone());
        if (request.avatarUrl() != null) {
            user.setAvatarUrl(request.avatarUrl());
        }
        User saved = userRepository.save(user);
        auditLogService.log(username, "UPDATE_PROFILE", "USER", String.valueOf(saved.getId()),
                "Updated personal profile information");
        return toProfileDto(saved);
    }

    @Transactional
    public void changePassword(String username, ChangePasswordRequest request) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("New password must differ from current password");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        auditLogService.log(username, "CHANGE_PASSWORD", "USER", String.valueOf(user.getId()),
                "Password changed successfully");
    }

    @Transactional(readOnly = true)
    public List<UserProfileDto> getAllUsers() {
        return userRepository.findAll().stream().map(this::toProfileDto).toList();
    }

    @Transactional
    public UserProfileDto toggleUserStatus(Long id, String actorUsername) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (user.getUsername().equals(actorUsername)) {
            throw new BadRequestException("Administrators cannot deactivate their own account");
        }
        user.setIsActive(!Boolean.TRUE.equals(user.getIsActive()));
        User saved = userRepository.save(user);
        auditLogService.log(actorUsername, "TOGGLE_USER_STATUS", "USER", String.valueOf(id),
                "Set active=" + saved.getIsActive());
        return toProfileDto(saved);
    }

    private RoleName parseRoleName(String rawRole) {
        String normalized = rawRole.trim().toUpperCase();
        if (!normalized.startsWith("ROLE_")) {
            normalized = "ROLE_" + normalized;
        }
        try {
            return RoleName.valueOf(normalized);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid role: " + rawRole + ". Allowed: ADMIN, MANAGER, STAFF");
        }
    }

    public UserProfileDto toProfileDto(User user) {
        return new UserProfileDto(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getPhone(),
                user.getRole().getName().name(),
                user.getIsActive(),
                user.getAvatarUrl(),
                user.getLastLoginAt(),
                user.getCreatedAt()
        );
    }
}
