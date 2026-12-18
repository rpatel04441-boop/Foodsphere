package com.foodsphere.controller;

import com.foodsphere.dto.AuthDtos.*;
import com.foodsphere.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/register")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserProfileDto> register(@Valid @RequestBody RegisterRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request, auth.getName()));
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileDto> me(Authentication auth) {
        return ResponseEntity.ok(authService.getProfile(requireAuthenticatedUsername(auth)));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserProfileDto> updateProfile(@Valid @RequestBody UpdateProfileRequest request, Authentication auth) {
        return ResponseEntity.ok(authService.updateProfile(requireAuthenticatedUsername(auth), request));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(@Valid @RequestBody ChangePasswordRequest request, Authentication auth) {
        authService.changePassword(requireAuthenticatedUsername(auth), request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UserProfileDto>> listUsers() {
        return ResponseEntity.ok(authService.getAllUsers());
    }

    @PatchMapping("/users/{id}/toggle")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserProfileDto> toggleUser(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(authService.toggleUserStatus(id, requireAuthenticatedUsername(auth)));
    }

    private String requireAuthenticatedUsername(Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || auth.getName() == null || "anonymousUser".equals(auth.getName())) {
            throw new InsufficientAuthenticationException("Authentication required");
        }
        return auth.getName();
    }
}
