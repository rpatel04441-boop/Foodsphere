package com.foodsphere.controller;

import com.foodsphere.dto.InventoryDtos.*;
import com.foodsphere.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping("/suppliers")
    public ResponseEntity<List<SupplierDto>> listSuppliers() {
        return ResponseEntity.ok(inventoryService.getAllSuppliers());
    }

    @PostMapping("/suppliers")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<SupplierDto> createSupplier(@Valid @RequestBody SupplierRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(inventoryService.createSupplier(request, auth.getName()));
    }

    @PutMapping("/suppliers/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<SupplierDto> updateSupplier(@PathVariable Long id, @Valid @RequestBody SupplierRequest request, Authentication auth) {
        return ResponseEntity.ok(inventoryService.updateSupplier(id, request, auth.getName()));
    }

    @GetMapping("/inventory/ingredients")
    public ResponseEntity<List<IngredientDto>> listIngredients() {
        return ResponseEntity.ok(inventoryService.getAllIngredients());
    }

    @GetMapping("/inventory/ingredients/low-stock")
    public ResponseEntity<List<IngredientDto>> listLowStock() {
        return ResponseEntity.ok(inventoryService.getLowStockIngredients());
    }

    @PostMapping("/inventory/ingredients")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<IngredientDto> createIngredient(@Valid @RequestBody IngredientRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(inventoryService.createIngredient(request, auth.getName()));
    }

    @PutMapping("/inventory/ingredients/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<IngredientDto> updateIngredient(@PathVariable Long id, @Valid @RequestBody IngredientRequest request, Authentication auth) {
        return ResponseEntity.ok(inventoryService.updateIngredient(id, request, auth.getName()));
    }

    @DeleteMapping("/inventory/ingredients/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<Void> deleteIngredient(@PathVariable Long id, Authentication auth) {
        inventoryService.deleteIngredient(id, auth.getName());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/inventory/ingredients/{id}/stock")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<IngredientDto> adjustStock(@PathVariable Long id, @Valid @RequestBody StockAdjustmentRequest request, Authentication auth) {
        return ResponseEntity.ok(inventoryService.adjustStock(id, request, auth.getName()));
    }

    @GetMapping("/inventory/transactions")
    public ResponseEntity<Page<InventoryTransactionDto>> listTransactions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        return ResponseEntity.ok(inventoryService.getTransactions(PageRequest.of(page, size)));
    }
}
