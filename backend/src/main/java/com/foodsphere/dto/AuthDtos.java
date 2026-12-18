package com.foodsphere.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank(message = "Username or email is required") String username,
            @NotBlank(message = "Password is required") String password
    ) {}

    public record LoginResponse(
            String token,
            String tokenType,
            long expiresInMs,
            UserProfileDto user
    ) {}

    public record RegisterRequest(
            @NotBlank(message = "Username is required")
            @Size(min = 3, max = 60, message = "Username must be 3 to 60 characters")
            String username,
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,
            @NotBlank(message = "Password is required")
            @Pattern(
                    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&#^()_+=-]).{8,}$",
                    message = "Password must be at least 8 chars with uppercase, lowercase, number, and special character"
            )
            String password,
            @NotBlank(message = "Full name is required")
            String fullName,
            String phone,
            @NotBlank(message = "Role is required (ADMIN, MANAGER, or STAFF)")
            String role
    ) {}

    public record UserProfileDto(
            Long id,
            String username,
            String email,
            String fullName,
            String phone,
            String role,
            Boolean isActive,
            String avatarUrl,
            LocalDateTime lastLoginAt,
            LocalDateTime createdAt
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Full name is required") String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email") String email,
            String phone,
            String avatarUrl
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank(message = "New password is required")
            @Pattern(
                    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&#^()_+=-]).{8,}$",
                    message = "New password must be at least 8 chars with uppercase, lowercase, number, and special character"
            )
            String newPassword
    ) {}
}
