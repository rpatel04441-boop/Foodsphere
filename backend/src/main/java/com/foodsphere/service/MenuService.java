package com.foodsphere.service;

import com.foodsphere.dto.MenuDtos.*;
import com.foodsphere.entity.FoodCategory;
import com.foodsphere.entity.FoodItem;
import com.foodsphere.entity.Ingredient;
import com.foodsphere.entity.Recipe;
import com.foodsphere.exception.BadRequestException;
import com.foodsphere.exception.DuplicateResourceException;
import com.foodsphere.exception.ResourceNotFoundException;
import com.foodsphere.repository.FoodCategoryRepository;
import com.foodsphere.repository.FoodItemRepository;
import com.foodsphere.repository.IngredientRepository;
import com.foodsphere.repository.RecipeRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class MenuService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("png", "jpg", "jpeg", "webp");

    private final FoodCategoryRepository categoryRepository;
    private final FoodItemRepository foodItemRepository;
    private final IngredientRepository ingredientRepository;
    private final RecipeRepository recipeRepository;
    private final AuditLogService auditLogService;
    private final Path uploadRoot;

    public MenuService(
            FoodCategoryRepository categoryRepository,
            FoodItemRepository foodItemRepository,
            IngredientRepository ingredientRepository,
            RecipeRepository recipeRepository,
            AuditLogService auditLogService,
            @Value("${app.upload.dir:uploads}") String uploadDir) {
        this.categoryRepository = categoryRepository;
        this.foodItemRepository = foodItemRepository;
        this.ingredientRepository = ingredientRepository;
        this.recipeRepository = recipeRepository;
        this.auditLogService = auditLogService;
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> getCategories() {
        return categoryRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(c -> new CategoryDto(c.getId(), c.getName(), c.getDescription(), c.getDisplayOrder(), c.getIsActive()))
                .toList();
    }

    @Transactional
    public CategoryDto createCategory(CategoryRequest req) {
        if (categoryRepository.findByNameIgnoreCase(req.name().trim()).isPresent()) {
            throw new DuplicateResourceException("Category already exists: " + req.name());
        }
        FoodCategory cat = new FoodCategory();
        cat.setName(req.name().trim());
        cat.setDescription(req.description());
        cat.setDisplayOrder(req.displayOrder() != null ? req.displayOrder() : 0);
        cat.setIsActive(req.isActive() != null ? req.isActive() : true);
        FoodCategory saved = categoryRepository.save(cat);
        return new CategoryDto(saved.getId(), saved.getName(), saved.getDescription(), saved.getDisplayOrder(), saved.getIsActive());
    }

    @Transactional(readOnly = true)
    public Page<FoodItemDto> getFoodItems(Long categoryId, Boolean available, Boolean veg, Boolean bestseller, String search, Pageable pageable) {
        String cleanSearch = (search == null || search.isBlank()) ? null : search.trim();
        return foodItemRepository.searchAndFilter(categoryId, available, veg, bestseller, cleanSearch, pageable)
                .map(this::toDto);
    }

    @Transactional(readOnly = true)
    public FoodItemDto getFoodItem(Long id) {
        FoodItem item = foodItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found: " + id));
        return toDto(item);
    }

    @Transactional
    public FoodItemDto createFoodItem(FoodItemRequest req, String actor) {
        FoodCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + req.categoryId()));

        if (foodItemRepository.existsByCategoryIdAndNameIgnoreCase(category.getId(), req.name().trim())) {
            throw new DuplicateResourceException("Food item '" + req.name() + "' already exists in " + category.getName());
        }

        FoodItem item = new FoodItem();
        applyFields(item, category, req);
        FoodItem saved = foodItemRepository.save(item);
        saveRecipes(saved, req.recipes());
        auditLogService.log(actor, "CREATE_FOOD_ITEM", "FOOD_ITEM", String.valueOf(saved.getId()),
                "Added menu item " + saved.getName() + " at " + saved.getPrice());
        return toDto(saved);
    }

    @Transactional
    public FoodItemDto updateFoodItem(Long id, FoodItemRequest req, String actor) {
        FoodItem item = foodItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found: " + id));
        FoodCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + req.categoryId()));

        applyFields(item, category, req);
        FoodItem saved = foodItemRepository.save(item);
        if (req.recipes() != null) {
            recipeRepository.deleteByFoodItemId(saved.getId());
            recipeRepository.flush();
            saveRecipes(saved, req.recipes());
        }
        auditLogService.log(actor, "UPDATE_FOOD_ITEM", "FOOD_ITEM", String.valueOf(saved.getId()),
                "Updated menu item " + saved.getName());
        return toDto(saved);
    }

    @Transactional
    public void deleteFoodItem(Long id, String actor) {
        FoodItem item = foodItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found: " + id));
        foodItemRepository.delete(item);
        auditLogService.log(actor, "DELETE_FOOD_ITEM", "FOOD_ITEM", String.valueOf(id),
                "Deleted menu item " + item.getName());
    }

    @Transactional
    public FoodItemDto uploadFoodImage(Long id, MultipartFile file, String actor) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Image file cannot be empty");
        }
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "image.png";
        int dot = original.lastIndexOf('.');
        String ext = dot >= 0 ? original.substring(dot + 1).toLowerCase() : "";
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new BadRequestException("Only PNG, JPG, JPEG, and WEBP images are allowed");
        }

        FoodItem item = foodItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Food item not found: " + id));

        try {
            Path foodDir = uploadRoot.resolve("food");
            Files.createDirectories(foodDir);
            String filename = "food_" + id + "_" + UUID.randomUUID().toString().substring(0, 8) + "." + ext;
            Path target = foodDir.resolve(filename);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            item.setImageUrl("/uploads/food/" + filename);
            FoodItem saved = foodItemRepository.save(item);
            auditLogService.log(actor, "UPLOAD_FOOD_IMAGE", "FOOD_ITEM", String.valueOf(id),
                    "Uploaded image " + filename);
            return toDto(saved);
        } catch (IOException ex) {
            throw new BadRequestException("Failed to save uploaded image: " + ex.getMessage());
        }
    }

    private void applyFields(FoodItem item, FoodCategory category, FoodItemRequest req) {
        item.setCategory(category);
        item.setName(req.name().trim());
        item.setDescription(req.description());
        item.setPrice(req.price());
        item.setPreparationTimeMinutes(req.preparationTimeMinutes() != null ? req.preparationTimeMinutes() : 15);
        if (req.imageUrl() != null) {
            item.setImageUrl(req.imageUrl().isBlank() ? null : req.imageUrl().trim());
        }
        item.setIsAvailable(req.isAvailable() != null ? req.isAvailable() : true);
        item.setIsVeg(req.isVeg() != null ? req.isVeg() : true);
        item.setIsBestseller(req.isBestseller() != null ? req.isBestseller() : false);
        item.setCalories(req.calories());
    }

    private void saveRecipes(FoodItem foodItem, List<RecipeItemRequest> recipeItems) {
        if (recipeItems == null || recipeItems.isEmpty()) {
            return;
        }
        for (RecipeItemRequest r : recipeItems) {
            Ingredient ingredient = ingredientRepository.findById(r.ingredientId())
                    .orElseThrow(() -> new ResourceNotFoundException("Ingredient not found: " + r.ingredientId()));
            Recipe recipe = new Recipe();
            recipe.setFoodItem(foodItem);
            recipe.setIngredient(ingredient);
            recipe.setQuantityRequired(r.quantityRequired());
            recipeRepository.save(recipe);
        }
    }

    public FoodItemDto toDto(FoodItem item) {
        List<RecipeItemDto> recipes = recipeRepository.findByFoodItemId(item.getId()).stream()
                .map(r -> new RecipeItemDto(
                        r.getId(),
                        r.getIngredient().getId(),
                        r.getIngredient().getName(),
                        r.getIngredient().getUnit(),
                        r.getQuantityRequired()
                ))
                .toList();
        return new FoodItemDto(
                item.getId(),
                item.getCategory().getId(),
                item.getCategory().getName(),
                item.getName(),
                item.getDescription(),
                item.getPrice(),
                item.getPreparationTimeMinutes(),
                item.getImageUrl(),
                item.getIsAvailable(),
                item.getIsVeg(),
                Boolean.TRUE.equals(item.getIsBestseller()),
                item.getCalories(),
                recipes,
                item.getCreatedAt(),
                item.getUpdatedAt()
        );
    }
}
