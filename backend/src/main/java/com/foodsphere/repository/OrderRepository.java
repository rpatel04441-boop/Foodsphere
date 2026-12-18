package com.foodsphere.repository;

import com.foodsphere.entity.Order;
import com.foodsphere.entity.OrderStatus;
import com.foodsphere.entity.OrderType;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);

    Optional<Order> findByOrderNumber(String orderNumber);
    List<Order> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Order> findTop8ByOrderByCreatedAtDesc();
    List<Order> findByTableIdAndStatusIn(Long tableId, Collection<OrderStatus> statuses);
    long countByStatus(OrderStatus status);
    List<Order> findByStatusAndCreatedAtBetweenOrderByCreatedAtAsc(
            OrderStatus status, LocalDateTime start, LocalDateTime end);

    @Query("""
            SELECT o FROM Order o
            WHERE (:status IS NULL OR o.status = :status)
              AND (:orderType IS NULL OR o.orderType = :orderType)
              AND (:start IS NULL OR o.createdAt >= :start)
              AND (:end IS NULL OR o.createdAt < :end)
              AND (:search IS NULL OR LOWER(o.orderNumber) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(o.notes, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Order> searchOrders(@Param("status") OrderStatus status,
                             @Param("orderType") OrderType orderType,
                             @Param("start") LocalDateTime start,
                             @Param("end") LocalDateTime end,
                             @Param("search") String search,
                             Pageable pageable);

    @Query("SELECT COALESCE(SUM(o.grandTotal), 0) FROM Order o WHERE o.status = com.foodsphere.entity.OrderStatus.COMPLETED")
    BigDecimal sumAllCompletedRevenue();

    @Query("""
            SELECT COALESCE(SUM(o.grandTotal), 0) FROM Order o
            WHERE o.status = com.foodsphere.entity.OrderStatus.COMPLETED
              AND o.createdAt >= :start AND o.createdAt < :end
            """)
    BigDecimal sumCompletedRevenueBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("""
            SELECT COUNT(o) FROM Order o
            WHERE o.status = com.foodsphere.entity.OrderStatus.COMPLETED
              AND o.createdAt >= :start AND o.createdAt < :end
            """)
    long countCompletedBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("""
            SELECT oi.foodItem.id, oi.itemName, oi.foodItem.category.name, SUM(oi.quantity), SUM(oi.lineTotal)
            FROM OrderItem oi
            WHERE oi.order.status = com.foodsphere.entity.OrderStatus.COMPLETED
              AND (:start IS NULL OR oi.order.createdAt >= :start)
              AND (:end IS NULL OR oi.order.createdAt < :end)
            GROUP BY oi.foodItem.id, oi.itemName, oi.foodItem.category.name
            ORDER BY SUM(oi.quantity) DESC
            """)
    List<Object[]> findFoodSalesReport(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("""
            SELECT oi.foodItem.category.name, SUM(oi.quantity), SUM(oi.lineTotal)
            FROM OrderItem oi
            WHERE oi.order.status = com.foodsphere.entity.OrderStatus.COMPLETED
              AND (:start IS NULL OR oi.order.createdAt >= :start)
              AND (:end IS NULL OR oi.order.createdAt < :end)
            GROUP BY oi.foodItem.category.name
            ORDER BY SUM(oi.lineTotal) DESC
            """)
    List<Object[]> findCategorySalesReport(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
