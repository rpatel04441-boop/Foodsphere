package com.foodsphere.dto;

import com.foodsphere.entity.InventoryTransactionType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class InventoryDtos {
    private InventoryDtos() {}

    public record SupplierRequest(
            @NotBlank(message = "Supplier name is required") String name,
            String contactPerson,
            @NotBlank(message = "Phone is required") String phone,
            @Email(message = "Invalid email") String email,
            String address,
            String gstNumber,
            Boolean isActive
    ) {}

    public record SupplierDto(
            Long id,
            String name,
            String contactPerson,
            String phone,
            String email,
            String address,
            String gstNumber,
            Boolean isActive
    ) {}

    public record IngredientRequest(
            Long supplierId,
            @NotBlank(message = "Ingredient name is required") String name,
            @NotBlank(message = "Unit is required") String unit,
            @NotNull @DecimalMin("0.000") BigDecimal currentStock,
            @NotNull @DecimalMin("0.000") BigDecimal minimumStockLevel,
            @NotNull @DecimalMin("0.00") BigDecimal unitCost
    ) {}

    public record IngredientDto(
            Long id,
            Long supplierId,
            String supplierName,
            String name,
            String unit,
            BigDecimal currentStock,
            BigDecimal minimumStockLevel,
            BigDecimal unitCost,
            Boolean lowStock,
            LocalDateTime lastRestockedAt,
            LocalDateTime updatedAt
    ) {}

    public record StockAdjustmentRequest(
            @NotNull(message = "Transaction type is required") InventoryTransactionType transactionType,
            @NotNull @DecimalMin(value = "0.001", message = "Quantity must be greater than zero") BigDecimal quantity,
            BigDecimal unitCost,
            String notes
    ) {}

    public record InventoryTransactionDto(
            Long id,
            Long ingredientId,
            String ingredientName,
            String unit,
            InventoryTransactionType transactionType,
            BigDecimal quantityChange,
            BigDecimal stockBefore,
            BigDecimal stockAfter,
            BigDecimal unitCost,
            Long referenceOrderId,
            String referenceOrderNumber,
            String notes,
            String performedByName,
            LocalDateTime createdAt
    ) {}
}
