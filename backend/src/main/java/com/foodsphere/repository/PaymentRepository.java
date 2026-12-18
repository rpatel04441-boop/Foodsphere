package com.foodsphere.repository;

import com.foodsphere.entity.Payment;
import com.foodsphere.entity.PaymentMethod;
import com.foodsphere.entity.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByOrderId(Long orderId);
    boolean existsByOrderIdAndPaymentStatus(Long orderId, PaymentStatus status);
    Optional<Payment> findByInvoiceNumber(String invoiceNumber);
    Optional<Payment> findByIdempotencyKey(String idempotencyKey);

    @Query("""
            SELECT p FROM Payment p
            WHERE (:method IS NULL OR p.paymentMethod = :method)
              AND (:status IS NULL OR p.paymentStatus = :status)
              AND (:start IS NULL OR p.createdAt >= :start)
              AND (:end IS NULL OR p.createdAt < :end)
            """)
    Page<Payment> searchPayments(@Param("method") PaymentMethod method,
                                 @Param("status") PaymentStatus status,
                                 @Param("start") LocalDateTime start,
                                 @Param("end") LocalDateTime end,
                                 Pageable pageable);

    @Query("""
            SELECT p.paymentMethod, COUNT(p), COALESCE(SUM(p.amountPaid), 0)
            FROM Payment p
            WHERE p.paymentStatus = com.foodsphere.entity.PaymentStatus.PAID
              AND (:start IS NULL OR p.paidAt >= :start)
              AND (:end IS NULL OR p.paidAt < :end)
            GROUP BY p.paymentMethod
            """)
    List<Object[]> summarizeByPaymentMethod(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
