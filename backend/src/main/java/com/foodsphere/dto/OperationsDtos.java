package com.foodsphere.dto;

import com.foodsphere.entity.EmploymentStatus;
import com.foodsphere.entity.ReservationStatus;
import com.foodsphere.entity.TableStatus;
import com.foodsphere.entity.WorkShift;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public final class OperationsDtos {
    private OperationsDtos() {}

    public record TableRequest(
            @NotBlank(message = "Table number is required") String tableNumber,
            @NotNull @Min(1) @Max(30) Integer seatingCapacity,
            TableStatus status,
            String floorSection,
            Integer posX,
            Integer posY
    ) {}

    public record TableDto(
            Long id,
            String tableNumber,
            Integer seatingCapacity,
            TableStatus status,
            String floorSection,
            Integer posX,
            Integer posY,
            Long activeOrderId,
            String activeOrderNumber
    ) {}

    public record ReservationRequest(
            @NotNull(message = "Table is required") Long tableId,
            Long customerId,
            @NotBlank(message = "Customer name is required") String customerName,
            @NotBlank(message = "Customer phone is required") String customerPhone,
            @NotNull @Min(1) @Max(30) Integer partySize,
            @NotNull(message = "Reservation date is required") LocalDate reservationDate,
            @NotNull(message = "Reservation time is required") LocalTime reservationTime,
            Integer durationMinutes,
            ReservationStatus status,
            String specialRequests
    ) {}

    public record ReservationDto(
            Long id,
            String reservationCode,
            Long tableId,
            String tableNumber,
            String floorSection,
            Long customerId,
            String customerName,
            String customerPhone,
            Integer partySize,
            LocalDate reservationDate,
            LocalTime reservationTime,
            Integer durationMinutes,
            ReservationStatus status,
            String specialRequests,
            LocalDateTime createdAt
    ) {}

    public record CustomerRequest(
            @NotBlank(message = "Full name is required") String fullName,
            @NotBlank(message = "Phone number is required") String phone,
            @Email(message = "Invalid email format") String email,
            String address,
            String notes
    ) {}

    public record CustomerDto(
            Long id,
            String fullName,
            String phone,
            String email,
            String address,
            Integer loyaltyPoints,
            BigDecimal totalSpent,
            Integer totalOrders,
            String notes,
            LocalDateTime createdAt
    ) {}

    public record EmployeeRequest(
            String employeeCode,
            @NotBlank(message = "Full name is required") String fullName,
            @NotBlank(message = "Job role is required") String jobRole,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email") String email,
            @NotBlank(message = "Phone is required") String phone,
            String address,
            @NotNull @DecimalMin("0.00") BigDecimal salary,
            @NotNull(message = "Hire date is required") LocalDate hireDate,
            EmploymentStatus employmentStatus,
            WorkShift shift
    ) {}

    public record EmployeeDto(
            Long id,
            Long userId,
            String employeeCode,
            String fullName,
            String jobRole,
            String email,
            String phone,
            String address,
            BigDecimal salary,
            LocalDate hireDate,
            EmploymentStatus employmentStatus,
            WorkShift shift,
            LocalDateTime createdAt
    ) {}
}
