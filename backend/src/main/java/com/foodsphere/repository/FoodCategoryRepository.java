package com.foodsphere.repository;

import com.foodsphere.entity.FoodCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FoodCategoryRepository extends JpaRepository<FoodCategory, Long> {
    List<FoodCategory> findAllByOrderByDisplayOrderAsc();
    Optional<FoodCategory> findByNameIgnoreCase(String name);
}
