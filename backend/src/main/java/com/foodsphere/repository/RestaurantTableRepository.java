package com.foodsphere.repository;

import com.foodsphere.entity.RestaurantTable;
import com.foodsphere.entity.TableStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RestaurantTableRepository extends JpaRepository<RestaurantTable, Long> {
    List<RestaurantTable> findAllByOrderByTableNumberAsc();
    Optional<RestaurantTable> findByTableNumber(String tableNumber);
    boolean existsByTableNumberIgnoreCase(String tableNumber);
    long countByStatus(TableStatus status);
}
