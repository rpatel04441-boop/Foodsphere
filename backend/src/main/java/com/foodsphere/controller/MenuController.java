package com.foodsphere.controller;

import com.foodsphere.dto.MenuDtos.*;
import com.foodsphere.service.MenuService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api")
public class MenuController {

    private final MenuService menuService;

    public MenuController(MenuService menuService) {
        this.menuService = menuService;
    }

    @GetMapping("/categories")
    public ResponseEntity<List<CategoryDto>> getCategories() {
        return ResponseEntity.ok(menuService.getCategories());
    }

    @PostMapping("/categories")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<CategoryDto> createCategory(@Valid @RequestBody CategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(menuService.createCategory(request));
    }

    @GetMapping("/menu")
    public ResponseEntity<Page<FoodItemDto>> listMenu(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Boolean available,
            @RequestParam(required = false) Boolean veg,
            @RequestParam(required = false) Boolean bestseller,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "120") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        Sort sort = "desc".equalsIgnoreCase(sortDir)
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();
        return ResponseEntity.ok(menuService.getFoodItems(categoryId, available, veg, bestseller, search, PageRequest.of(page, size, sort)));
    }

    @GetMapping("/menu/{id}")
    public ResponseEntity<FoodItemDto> getMenuItem(@PathVariable Long id) {
        return ResponseEntity.ok(menuService.getFoodItem(id));
    }

    @PostMapping("/menu")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<FoodItemDto> createMenuItem(@Valid @RequestBody FoodItemRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(menuService.createFoodItem(request, auth.getName()));
    }

    @PutMapping("/menu/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<FoodItemDto> updateMenuItem(@PathVariable Long id, @Valid @RequestBody FoodItemRequest request, Authentication auth) {
        return ResponseEntity.ok(menuService.updateFoodItem(id, request, auth.getName()));
    }

    @DeleteMapping("/menu/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<Void> deleteMenuItem(@PathVariable Long id, Authentication auth) {
        menuService.deleteFoodItem(id, auth.getName());
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/menu/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<FoodItemDto> uploadImage(@PathVariable Long id, @RequestParam("file") MultipartFile file, Authentication auth) {
        return ResponseEntity.ok(menuService.uploadFoodImage(id, file, auth.getName()));
    }
}
