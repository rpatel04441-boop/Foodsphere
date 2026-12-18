package com.foodsphere.service;

import com.foodsphere.dto.InventoryDtos.*;
import com.foodsphere.entity.*;
import com.foodsphere.exception.BadRequestException;
import com.foodsphere.exception.DuplicateResourceException;
import com.foodsphere.exception.InsufficientStockException;
import com.foodsphere.exception.ResourceNotFoundException;
import com.foodsphere.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class InventoryService {

    private final SupplierRepository supplierRepository;
    private final IngredientRepository ingredientRepository;
    private final RecipeRepository recipeRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public InventoryService(
            SupplierRepository supplierRepository,
            IngredientRepository ingredientRepository,
            RecipeRepository recipeRepository,
            InventoryTransactionRepository transactionRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {
        this.supplierRepository = supplierRepository;
        this.ingredientRepository = ingredientRepository;
        this.recipeRepository = recipeRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<SupplierDto> getAllSuppliers() {
        return supplierRepository.findAllByOrderByNameAsc().stream().map(this::toSupplierDto).toList();
    }

    @Transactional
    public SupplierDto createSupplier(SupplierRequest req, String actor) {
        Supplier s = new Supplier();
        applySupplier(s, req);
        Supplier saved = supplierRepository.save(s);
        auditLogService.log(actor, "CREATE_SUPPLIER", "SUPPLIER", String.valueOf(saved.getId()), saved.getName());
        return toSupplierDto(saved);
    }

    @Transactional
    public SupplierDto updateSupplier(Long id, SupplierRequest req, String actor) {
        Supplier s = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found: " + id));
        applySupplier(s, req);
        Supplier saved = supplierRepository.save(s);
        auditLogService.log(actor, "UPDATE_SUPPLIER", "SUPPLIER", String.valueOf(saved.getId()), saved.getName());
        return toSupplierDto(saved);
    }

    @Transactional(readOnly = true)
    public List<IngredientDto> getAllIngredients() {
        return ingredientRepository.findAllByOrderByNameAsc().stream().map(this::toIngredientDto).toList();
    }

    @Transactional(readOnly = true)
    public List<IngredientDto> getLowStockIngredients() {
        return ingredientRepository.findLowStockIngredients().stream().map(this::toIngredientDto).toList();
    }

    @Transactional
    public IngredientDto createIngredient(IngredientRequest req, String actor) {
        if (ingredientRepository.existsByNameIgnoreCase(req.name().trim())) {
            throw new DuplicateResourceException("Ingredient already exists: " + req.name());
        }
        Ingredient ing = new Ingredient();
        applyIngredient(ing, req);
        ing.setLastRestockedAt(LocalDateTime.now());
        Ingredient saved = ingredientRepository.save(ing);

        if (saved.getCurrentStock().compareTo(BigDecimal.ZERO) > 0) {
            recordTransaction(saved, InventoryTransactionType.RESTOCK, saved.getCurrentStock(),
                    BigDecimal.ZERO, saved.getCurrentStock(), saved.getUnitCost(), null,
                    "Initial ingredient stock entry", actor);
        }
        auditLogService.log(actor, "CREATE_INGREDIENT", "INGREDIENT", String.valueOf(saved.getId()), saved.getName());
        return toIngredientDto(saved);
    }

    @Transactional
    public IngredientDto updateIngredient(Long id, IngredientRequest req, String actor) {
        Ingredient ing = ingredientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ingredient not found: " + id));
        applyIngredient(ing, req);
        Ingredient saved = ingredientRepository.save(ing);
        auditLogService.log(actor, "UPDATE_INGREDIENT", "INGREDIENT", String.valueOf(saved.getId()), saved.getName());
        return toIngredientDto(saved);
    }

    @Transactional
    public void deleteIngredient(Long id, String actor) {
        Ingredient ing = ingredientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ingredient not found: " + id));
        ingredientRepository.delete(ing);
        auditLogService.log(actor, "DELETE_INGREDIENT", "INGREDIENT", String.valueOf(id), ing.getName());
    }

    @Transactional
    public IngredientDto adjustStock(Long ingredientId, StockAdjustmentRequest req, String actor) {
        Ingredient ing = ingredientRepository.findByIdForUpdate(ingredientId)
                .orElseThrow(() -> new ResourceNotFoundException("Ingredient not found: " + ingredientId));

        BigDecimal before = ing.getCurrentStock();
        BigDecimal qty = req.quantity();
        BigDecimal after;
        BigDecimal delta;

        switch (req.transactionType()) {
            case RESTOCK -> {
                after = before.add(qty);
                delta = qty;
                ing.setLastRestockedAt(LocalDateTime.now());
                if (req.unitCost() != null) {
                    ing.setUnitCost(req.unitCost());
                }
            }
            case CONSUMPTION, WASTE -> {
                if (before.compareTo(qty) < 0) {
                    throw new InsufficientStockException("Insufficient stock for " + ing.getName()
                            + ". Available: " + before + " " + ing.getUnit());
                }
                after = before.subtract(qty);
                delta = qty.negate();
            }
            case ADJUSTMENT -> {
                after = qty;
                delta = after.subtract(before);
            }
            default -> throw new BadRequestException("Unsupported transaction type");
        }

        ing.setCurrentStock(after);
        Ingredient saved = ingredientRepository.save(ing);
        recordTransaction(saved, req.transactionType(), delta, before, after,
                req.unitCost() != null ? req.unitCost() : saved.getUnitCost(),
                null, req.notes(), actor);

        auditLogService.log(actor, "STOCK_" + req.transactionType().name(), "INGREDIENT",
                String.valueOf(saved.getId()), saved.getName() + " changed by " + delta + " " + saved.getUnit());
        return toIngredientDto(saved);
    }

    /**
     * Automatically deducts recipe ingredients for a completed order.
     * Guarded by order.inventoryDeducted flag and existing order transaction check
     * to strictly prevent double deduction.
     */
    @Transactional
    public void deductForCompletedOrder(Order order, String actor) {
        if (Boolean.TRUE.equals(order.getInventoryDeducted())
                || transactionRepository.existsByReferenceOrderId(order.getId())) {
            return;
        }

        for (OrderItem item : order.getItems()) {
            List<Recipe> recipes = recipeRepository.findByFoodItemId(item.getFoodItem().getId());
            for (Recipe recipe : recipes) {
                Ingredient ingredient = ingredientRepository.findByIdForUpdate(recipe.getIngredient().getId())
                        .orElseThrow(() -> new ResourceNotFoundException("Ingredient missing for recipe"));

                BigDecimal required = recipe.getQuantityRequired()
                        .multiply(BigDecimal.valueOf(item.getQuantity()));
                BigDecimal before = ingredient.getCurrentStock();
                BigDecimal after = before.subtract(required).max(BigDecimal.ZERO);
                BigDecimal actualChange = after.subtract(before);

                ingredient.setCurrentStock(after);
                ingredientRepository.save(ingredient);

                String note = before.compareTo(required) < 0
                        ? "Auto deduction for order " + order.getOrderNumber() + " (stock floor reached)"
                        : "Auto deduction for order " + order.getOrderNumber() + " (" + item.getQuantity() + "x " + item.getItemName() + ")";

                recordTransaction(ingredient, InventoryTransactionType.CONSUMPTION,
                        actualChange, before, after, ingredient.getUnitCost(),
                        order, note, actor);
            }
        }
        order.setInventoryDeducted(true);
    }

    @Transactional(readOnly = true)
    public Page<InventoryTransactionDto> getTransactions(Pageable pageable) {
        return transactionRepository.findAllByOrderByCreatedAtDesc(pageable).map(this::toTransactionDto);
    }

    private void recordTransaction(Ingredient ingredient, InventoryTransactionType type,
                                   BigDecimal delta, BigDecimal before, BigDecimal after,
                                   BigDecimal unitCost, Order order, String notes, String actor) {
        InventoryTransaction tx = new InventoryTransaction();
        tx.setIngredient(ingredient);
        tx.setTransactionType(type);
        tx.setQuantityChange(delta);
        tx.setStockBefore(before);
        tx.setStockAfter(after);
        tx.setUnitCost(unitCost != null ? unitCost : BigDecimal.ZERO);
        tx.setReferenceOrder(order);
        tx.setNotes(notes);
        if (actor != null) {
            userRepository.findByUsername(actor).ifPresent(tx::setPerformedBy);
        }
        transactionRepository.save(tx);
    }

    private void applySupplier(Supplier s, SupplierRequest req) {
        s.setName(req.name().trim());
        s.setContactPerson(req.contactPerson());
        s.setPhone(req.phone().trim());
        s.setEmail(req.email());
        s.setAddress(req.address());
        s.setGstNumber(req.gstNumber());
        s.setIsActive(req.isActive() != null ? req.isActive() : true);
    }

    private void applyIngredient(Ingredient ing, IngredientRequest req) {
        if (req.supplierId() != null) {
            Supplier supplier = supplierRepository.findById(req.supplierId())
                    .orElseThrow(() -> new ResourceNotFoundException("Supplier not found: " + req.supplierId()));
            ing.setSupplier(supplier);
        } else {
            ing.setSupplier(null);
        }
        ing.setName(req.name().trim());
        ing.setUnit(req.unit().trim());
        ing.setCurrentStock(req.currentStock());
        ing.setMinimumStockLevel(req.minimumStockLevel());
        ing.setUnitCost(req.unitCost());
    }

    public SupplierDto toSupplierDto(Supplier s) {
        return new SupplierDto(s.getId(), s.getName(), s.getContactPerson(), s.getPhone(),
                s.getEmail(), s.getAddress(), s.getGstNumber(), s.getIsActive());
    }

    public IngredientDto toIngredientDto(Ingredient i) {
        boolean low = i.getCurrentStock().compareTo(i.getMinimumStockLevel()) <= 0;
        return new IngredientDto(
                i.getId(),
                i.getSupplier() != null ? i.getSupplier().getId() : null,
                i.getSupplier() != null ? i.getSupplier().getName() : null,
                i.getName(),
                i.getUnit(),
                i.getCurrentStock(),
                i.getMinimumStockLevel(),
                i.getUnitCost(),
                low,
                i.getLastRestockedAt(),
                i.getUpdatedAt()
        );
    }

    private InventoryTransactionDto toTransactionDto(InventoryTransaction t) {
        return new InventoryTransactionDto(
                t.getId(),
                t.getIngredient().getId(),
                t.getIngredient().getName(),
                t.getIngredient().getUnit(),
                t.getTransactionType(),
                t.getQuantityChange(),
                t.getStockBefore(),
                t.getStockAfter(),
                t.getUnitCost(),
                t.getReferenceOrder() != null ? t.getReferenceOrder().getId() : null,
                t.getReferenceOrder() != null ? t.getReferenceOrder().getOrderNumber() : null,
                t.getNotes(),
                t.getPerformedBy() != null ? t.getPerformedBy().getFullName() : "System",
                t.getCreatedAt()
        );
    }
}
