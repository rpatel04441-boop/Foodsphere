package com.foodsphere.service;

import com.foodsphere.dto.AnalyticsDtos.*;
import com.foodsphere.dto.InventoryDtos.IngredientDto;
import com.foodsphere.dto.OrderDtos.OrderDto;
import com.foodsphere.entity.Order;
import com.foodsphere.entity.OrderStatus;
import com.foodsphere.entity.TableStatus;
import com.foodsphere.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class DashboardService {

    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;
    private final FoodItemRepository foodItemRepository;
    private final RestaurantTableRepository tableRepository;
    private final InventoryService inventoryService;
    private final OrderService orderService;

    public DashboardService(
            OrderRepository orderRepository,
            CustomerRepository customerRepository,
            FoodItemRepository foodItemRepository,
            RestaurantTableRepository tableRepository,
            InventoryService inventoryService,
            OrderService orderService) {
        this.orderRepository = orderRepository;
        this.customerRepository = customerRepository;
        this.foodItemRepository = foodItemRepository;
        this.tableRepository = tableRepository;
        this.inventoryService = inventoryService;
        this.orderService = orderService;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary() {
        LocalDate today = LocalDate.now();
        LocalDateTime todayStart = today.atStartOfDay();
        LocalDateTime tomorrowStart = today.plusDays(1).atStartOfDay();
        LocalDateTime weekStart = today.with(DayOfWeek.MONDAY).atStartOfDay();
        LocalDateTime monthStart = today.withDayOfMonth(1).atStartOfDay();

        BigDecimal totalRevenue = orderRepository.sumAllCompletedRevenue();
        long totalOrders = orderRepository.count();
        long totalCustomers = customerRepository.count();
        long totalFoodItems = foodItemRepository.count();

        long availableTables = tableRepository.countByStatus(TableStatus.AVAILABLE);
        long occupiedTables = tableRepository.countByStatus(TableStatus.OCCUPIED);
        long reservedTables = tableRepository.countByStatus(TableStatus.RESERVED);

        BigDecimal todaySales = orderRepository.sumCompletedRevenueBetween(todayStart, tomorrowStart);
        BigDecimal weeklySales = orderRepository.sumCompletedRevenueBetween(weekStart, tomorrowStart);
        BigDecimal monthlySales = orderRepository.sumCompletedRevenueBetween(monthStart, tomorrowStart);

        List<Object[]> topFoods = orderRepository.findFoodSalesReport(null, null);
        FoodSalesDto bestSelling = topFoods.isEmpty() ? null : new FoodSalesDto(
                ((Number) topFoods.get(0)[0]).longValue(),
                (String) topFoods.get(0)[1],
                (String) topFoods.get(0)[2],
                ((Number) topFoods.get(0)[3]).longValue(),
                (BigDecimal) topFoods.get(0)[4]
        );

        List<OrderDto> recentOrders = orderRepository.findTop8ByOrderByCreatedAtDesc().stream()
                .map(orderService::toDto)
                .toList();

        List<IngredientDto> lowAlerts = inventoryService.getLowStockIngredients();

        LocalDate trendStart = today.minusDays(13);
        List<Order> trendOrders = orderRepository.findByStatusAndCreatedAtBetweenOrderByCreatedAtAsc(
                OrderStatus.COMPLETED, trendStart.atStartOfDay(), tomorrowStart);

        Map<LocalDate, List<Order>> grouped = new TreeMap<>();
        for (int i = 0; i < 14; i++) {
            grouped.put(trendStart.plusDays(i), new ArrayList<>());
        }
        for (Order o : trendOrders) {
            grouped.computeIfPresent(o.getCreatedAt().toLocalDate(), (d, list) -> {
                list.add(o);
                return list;
            });
        }
        List<DailySalesPointDto> salesTrend = grouped.entrySet().stream()
                .map(e -> new DailySalesPointDto(
                        e.getKey(),
                        e.getValue().size(),
                        e.getValue().stream().map(Order::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add)
                ))
                .toList();

        List<CategorySalesDto> categoryBreakdown = orderRepository.findCategorySalesReport(null, null).stream()
                .map(row -> new CategorySalesDto(
                        (String) row[0],
                        ((Number) row[1]).longValue(),
                        (BigDecimal) row[2]
                ))
                .toList();

        return new DashboardSummaryDto(
                totalRevenue,
                totalOrders,
                totalCustomers,
                totalFoodItems,
                availableTables,
                occupiedTables,
                reservedTables,
                todaySales,
                weeklySales,
                monthlySales,
                bestSelling,
                recentOrders,
                lowAlerts,
                salesTrend,
                categoryBreakdown
        );
    }
}
