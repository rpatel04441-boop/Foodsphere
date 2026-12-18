package com.foodsphere.dto;

import com.foodsphere.dto.InventoryDtos.IngredientDto;
import com.foodsphere.dto.OrderDtos.OrderDto;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class AnalyticsDtos {
    private AnalyticsDtos() {}

    public record DailySalesPointDto(
            LocalDate date,
            long orders,
            BigDecimal revenue
    ) {}

    public record CategorySalesDto(
            String category,
            long itemsSold,
            BigDecimal revenue
    ) {}

    public record FoodSalesDto(
            Long foodItemId,
            String name,
            String category,
            long quantitySold,
            BigDecimal revenue
    ) {}

    public record PaymentMethodSummaryDto(
            String method,
            long count,
            BigDecimal totalAmount
    ) {}

    public record DashboardSummaryDto(
            BigDecimal totalRevenue,
            long totalOrders,
            long totalCustomers,
            long totalFoodItems,
            long availableTables,
            long occupiedTables,
            long reservedTables,
            BigDecimal todaySales,
            BigDecimal weeklySales,
            BigDecimal monthlySales,
            FoodSalesDto bestSellingFood,
            List<OrderDto> recentOrders,
            List<IngredientDto> lowInventoryAlerts,
            List<DailySalesPointDto> salesTrend,
            List<CategorySalesDto> categoryBreakdown
    ) {}

    public record ReportSummaryDto(
            LocalDate startDate,
            LocalDate endDate,
            BigDecimal totalRevenue,
            long completedOrders,
            BigDecimal averageOrderValue,
            List<DailySalesPointDto> dailySeries,
            List<FoodSalesDto> foodSales,
            List<CategorySalesDto> categorySales,
            List<PaymentMethodSummaryDto> paymentBreakdown,
            List<IngredientDto> inventorySnapshot
    ) {}

    public record AuditLogDto(
            Long id,
            String username,
            String action,
            String entityType,
            String entityId,
            String details,
            String ipAddress,
            LocalDateTime createdAt
    ) {}

    public record SettingsUpdateRequest(
            Map<String, String> settings
    ) {}
}
