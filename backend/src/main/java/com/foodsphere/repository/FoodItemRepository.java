package com.foodsphere.repository;

import com.foodsphere.entity.FoodItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FoodItemRepository extends JpaRepository<FoodItem, Long> {
    List<FoodItem> findByCategoryId(Long categoryId);
    Optional<FoodItem> findByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCase(String name);
    boolean existsByCategoryIdAndNameIgnoreCase(Long categoryId, String name);

    @Query("""
            SELECT f FROM FoodItem f
            WHERE (:categoryId IS NULL OR f.category.id = :categoryId)
              AND (:available IS NULL OR f.isAvailable = :available)
              AND (:veg IS NULL OR f.isVeg = :veg)
              AND (:bestseller IS NULL OR f.isBestseller = :bestseller)
              AND (:search IS NULL OR LOWER(f.name) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(f.description, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(f.category.name) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<FoodItem> searchAndFilter(@Param("categoryId") Long categoryId,
                                   @Param("available") Boolean available,
                                   @Param("veg") Boolean veg,
                                   @Param("bestseller") Boolean bestseller,
                                   @Param("search") String search,
                                   Pageable pageable);
}
