package com.foodsphere.dto;

import com.foodsphere.entity.OrderStatus;
import com.foodsphere.entity.OrderType;
import com.foodsphere.entity.PaymentMethod;
import com.foodsphere.entity.PaymentStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class OrderDtos {
    private OrderDtos() {}

    public record OrderItemRequest(
            @NotNull(message = "Food item ID is required") Long foodItemId,
            @NotNull @Min(value = 1, message = "Quantity must be at least 1") Integer quantity,
            String specialNotes
    ) {}

    public record CreateOrderRequest(
            Long customerId,
            Long tableId,
            @NotNull(message = "Order type is required") OrderType orderType,
            @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal discountPercent,
            String notes,
            @NotEmpty(message = "Order must contain at least one item")
            @Valid List<OrderItemRequest> items
    ) {}

    public record UpdateOrderItemsRequest(
            @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal discountPercent,
            String notes,
            @NotEmpty(message = "Order must contain at least one item")
            @Valid List<OrderItemRequest> items
    ) {}

    public record UpdateOrderStatusRequest(
            @NotNull(message = "Status is required") OrderStatus status
    ) {}

    public record OrderItemDto(
            Long id,
            Long foodItemId,
            String itemName,
            String categoryName,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal lineTotal,
            String specialNotes
    ) {}

    public record OrderDto(
            Long id,
            String orderNumber,
            Long customerId,
            String customerName,
            String customerPhone,
            Long tableId,
            String tableNumber,
            Long staffId,
            String staffName,
            OrderType orderType,
            OrderStatus status,
            BigDecimal subtotal,
            BigDecimal discountPercent,
            BigDecimal discountAmount,
            BigDecimal taxRate,
            BigDecimal taxAmount,
            BigDecimal grandTotal,
            Boolean inventoryDeducted,
            Boolean paid,
            String invoiceNumber,
            String notes,
            LocalDateTime completedAt,
            LocalDateTime createdAt,
            List<OrderItemDto> items
    ) {}

    public record ProcessPaymentRequest(
            @NotNull(message = "Order ID is required") Long orderId,
            @NotNull(message = "Payment method is required") PaymentMethod paymentMethod,
            @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal discountPercent,
            String transactionReference,
            @Size(max = 80, message = "Idempotency key must not exceed 80 characters") String idempotencyKey
    ) {
        public ProcessPaymentRequest(Long orderId, PaymentMethod paymentMethod, BigDecimal discountPercent, String transactionReference) {
            this(orderId, paymentMethod, discountPercent, transactionReference, null);
        }
    }

    public record PaymentDto(
            Long id,
            String invoiceNumber,
            Long orderId,
            String orderNumber,
            String customerName,
            String tableNumber,
            PaymentMethod paymentMethod,
            PaymentStatus paymentStatus,
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal taxRate,
            BigDecimal taxAmount,
            BigDecimal amountPaid,
            String transactionReference,
            LocalDateTime paidAt,
            String processedByName
    ) {}
}
