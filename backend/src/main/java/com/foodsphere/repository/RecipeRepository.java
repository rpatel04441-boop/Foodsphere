package com.foodsphere.repository;

import com.foodsphere.entity.Recipe;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {
    List<Recipe> findByFoodItemId(Long foodItemId);
    void deleteByFoodItemId(Long foodItemId);
}
