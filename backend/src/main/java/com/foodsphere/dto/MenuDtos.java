package com.foodsphere.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class MenuDtos {
    private MenuDtos() {}

    public record CategoryRequest(
            @NotBlank(message = "Category name is required") String name,
            String description,
            Integer displayOrder,
            Boolean isActive
    ) {}

    public record CategoryDto(
            Long id,
            String name,
            String description,
            Integer displayOrder,
            Boolean isActive
    ) {}

    public record RecipeItemRequest(
            @NotNull(message = "Ingredient ID is required") Long ingredientId,
            @NotNull @DecimalMin(value = "0.001", message = "Quantity must be positive") BigDecimal quantityRequired
    ) {}

    public record RecipeItemDto(
            Long id,
            Long ingredientId,
            String ingredientName,
            String unit,
            BigDecimal quantityRequired
    ) {}

    public record FoodItemRequest(
            @NotNull(message = "Category is required") Long categoryId,
            @NotBlank(message = "Food name is required") String name,
            String description,
            @NotNull(message = "Price is required")
            @DecimalMin(value = "1.00", message = "Price must be at least 1.00")
            BigDecimal price,
            @Min(value = 1, message = "Prep time must be at least 1 minute")
            Integer preparationTimeMinutes,
            String imageUrl,
            Boolean isAvailable,
            Boolean isVeg,
            Boolean isBestseller,
            Integer calories,
            List<RecipeItemRequest> recipes
    ) {}

    public record FoodItemDto(
            Long id,
            Long categoryId,
            String categoryName,
            String name,
            String description,
            BigDecimal price,
            Integer preparationTimeMinutes,
            String imageUrl,
            Boolean isAvailable,
            Boolean isVeg,
            Boolean isBestseller,
            Integer calories,
            List<RecipeItemDto> recipes,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}
}
