package com.foodsphere.repository;

import com.foodsphere.entity.InventoryTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, Long> {
    Page<InventoryTransaction> findAllByOrderByCreatedAtDesc(Pageable pageable);
    List<InventoryTransaction> findByIngredientIdOrderByCreatedAtDesc(Long ingredientId);
    boolean existsByReferenceOrderId(Long orderId);
}
