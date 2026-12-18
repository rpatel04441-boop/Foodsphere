package com.foodsphere.repository;

import com.foodsphere.entity.SalesHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface SalesHistoryRepository extends JpaRepository<SalesHistory, Long> {
    Optional<SalesHistory> findBySalesDate(LocalDate salesDate);
    List<SalesHistory> findBySalesDateBetweenOrderBySalesDateAsc(LocalDate start, LocalDate end);
    List<SalesHistory> findTop30ByOrderBySalesDateDesc();
}
