package com.foodsphere.service;

import com.foodsphere.dto.OrderDtos.*;
import com.foodsphere.entity.*;
import com.foodsphere.exception.BadRequestException;
import com.foodsphere.exception.ResourceNotFoundException;
import com.foodsphere.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final FoodItemRepository foodItemRepository;
    private final CustomerRepository customerRepository;
    private final RestaurantTableRepository tableRepository;
    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;
    private final SalesHistoryRepository salesHistoryRepository;
    private final SettingService settingService;
    private final InventoryService inventoryService;
    private final AuditLogService auditLogService;

    public OrderService(
            OrderRepository orderRepository,
            FoodItemRepository foodItemRepository,
            CustomerRepository customerRepository,
            RestaurantTableRepository tableRepository,
            UserRepository userRepository,
            PaymentRepository paymentRepository,
            SalesHistoryRepository salesHistoryRepository,
            SettingService settingService,
            InventoryService inventoryService,
            AuditLogService auditLogService) {
        this.orderRepository = orderRepository;
        this.foodItemRepository = foodItemRepository;
        this.customerRepository = customerRepository;
        this.tableRepository = tableRepository;
        this.userRepository = userRepository;
        this.paymentRepository = paymentRepository;
        this.salesHistoryRepository = salesHistoryRepository;
        this.settingService = settingService;
        this.inventoryService = inventoryService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Page<OrderDto> searchOrders(OrderStatus status, OrderType orderType,
                                       LocalDate startDate, LocalDate endDate,
                                       String search, Pageable pageable) {
        LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime end = endDate != null ? endDate.plusDays(1).atStartOfDay() : null;
        String cleanSearch = (search == null || search.isBlank()) ? null : search.trim();
        return orderRepository.searchOrders(status, orderType, start, end, cleanSearch, pageable)
                .map(this::toDto);
    }

    @Transactional(readOnly = true)
    public OrderDto getOrder(Long id) {
        return toDto(orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id)));
    }

    @Transactional
    public OrderDto createOrder(CreateOrderRequest req, String actorUsername) {
        Order order = new Order();
        order.setOrderNumber(generateOrderNumber());
        order.setOrderType(req.orderType());
        order.setStatus(OrderStatus.PENDING);
        order.setNotes(req.notes());

        if (req.customerId() != null) {
            Customer customer = customerRepository.findById(req.customerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + req.customerId()));
            order.setCustomer(customer);
        }

        if (req.orderType() == OrderType.DINE_IN) {
            if (req.tableId() == null) {
                throw new BadRequestException("Table selection is required for DINE_IN orders");
            }
            RestaurantTable table = tableRepository.findById(req.tableId())
                    .orElseThrow(() -> new ResourceNotFoundException("Table not found: " + req.tableId()));
            table.setStatus(TableStatus.OCCUPIED);
            tableRepository.save(table);
            order.setTable(table);
        } else if (req.tableId() != null) {
            RestaurantTable table = tableRepository.findById(req.tableId())
                    .orElseThrow(() -> new ResourceNotFoundException("Table not found: " + req.tableId()));
            order.setTable(table);
        }

        if (actorUsername != null) {
            userRepository.findByUsername(actorUsername).ifPresent(order::setStaff);
        }

        populateItems(order, req.items());
        BigDecimal discountPct = req.discountPercent() != null ? req.discountPercent() : BigDecimal.ZERO;
        recalculateTotals(order, discountPct, settingService.getGstRate());

        Order saved = orderRepository.save(order);
        auditLogService.log(actorUsername, "CREATE_ORDER", "ORDER", String.valueOf(saved.getId()),
                saved.getOrderNumber() + " total=" + saved.getGrandTotal());
        return toDto(saved);
    }

    @Transactional
    public OrderDto updateOrderItems(Long id, UpdateOrderItemsRequest req, String actorUsername) {
        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));

        if (order.getStatus() == OrderStatus.COMPLETED || order.getStatus() == OrderStatus.CANCELLED) {
            throw new BadRequestException("Cannot modify items on a " + order.getStatus() + " order");
        }
        if (paymentRepository.existsByOrderIdAndPaymentStatus(id, PaymentStatus.PAID)) {
            throw new BadRequestException("Cannot modify items on a paid order");
        }

        order.getItems().clear();
        orderRepository.flush();
        populateItems(order, req.items());
        if (req.notes() != null) {
            order.setNotes(req.notes());
        }
        BigDecimal discountPct = req.discountPercent() != null ? req.discountPercent() : order.getDiscountPercent();
        recalculateTotals(order, discountPct, order.getTaxRate());

        Order saved = orderRepository.save(order);
        auditLogService.log(actorUsername, "UPDATE_ORDER_ITEMS", "ORDER", String.valueOf(id),
                saved.getOrderNumber() + " updated total=" + saved.getGrandTotal());
        return toDto(saved);
    }

    @Transactional
    public OrderDto updateOrderStatus(Long id, OrderStatus newStatus, String actorUsername) {
        Order order = orderRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));

        OrderStatus current = order.getStatus();
        if (current == OrderStatus.CANCELLED) {
            throw new BadRequestException("Cancelled orders cannot change status");
        }
        if (current == OrderStatus.COMPLETED && newStatus != OrderStatus.COMPLETED) {
            throw new BadRequestException("Completed orders cannot revert to " + newStatus);
        }
        if (newStatus == OrderStatus.CANCELLED
                && paymentRepository.existsByOrderIdAndPaymentStatus(id, PaymentStatus.PAID)) {
            throw new BadRequestException("Cannot cancel an order that has already been paid");
        }

        if (newStatus == OrderStatus.COMPLETED) {
            completeOrderInternal(order, actorUsername);
        } else {
            order.setStatus(newStatus);
            if (newStatus == OrderStatus.CANCELLED) {
                releaseTableIfNoOtherActiveOrders(order);
            }
            orderRepository.save(order);
        }

        auditLogService.log(actorUsername, "UPDATE_ORDER_STATUS", "ORDER", String.valueOf(id),
                order.getOrderNumber() + " " + current + " -> " + newStatus);
        return toDto(order);
    }

    @Transactional
    public void completeOrderInternal(Order order, String actorUsername) {
        order.setStatus(OrderStatus.COMPLETED);
        if (order.getCompletedAt() == null) {
            order.setCompletedAt(LocalDateTime.now());
        }
        inventoryService.deductForCompletedOrder(order, actorUsername);
        orderRepository.save(order);
        releaseTableIfNoOtherActiveOrders(order);
        syncSalesHistoryForDate(order.getCreatedAt().toLocalDate());
    }

    @Transactional
    public void recalculateTotals(Order order, BigDecimal discountPercent, BigDecimal taxRate) {
        BigDecimal subtotal = order.getItems().stream()
                .map(OrderItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal safeDiscountPct = discountPercent != null ? discountPercent : BigDecimal.ZERO;
        BigDecimal safeTaxRate = taxRate != null ? taxRate : settingService.getGstRate();

        BigDecimal discountAmount = subtotal.multiply(safeDiscountPct)
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal taxable = subtotal.subtract(discountAmount).max(BigDecimal.ZERO);
        BigDecimal taxAmount = taxable.multiply(safeTaxRate)
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal grandTotal = taxable.add(taxAmount).setScale(2, RoundingMode.HALF_UP);

        order.setSubtotal(subtotal);
        order.setDiscountPercent(safeDiscountPct);
        order.setDiscountAmount(discountAmount);
        order.setTaxRate(safeTaxRate);
        order.setTaxAmount(taxAmount);
        order.setGrandTotal(grandTotal);
    }

    private void populateItems(Order order, List<OrderItemRequest> itemRequests) {
        for (OrderItemRequest itemReq : itemRequests) {
            FoodItem food = foodItemRepository.findById(itemReq.foodItemId())
                    .orElseThrow(() -> new ResourceNotFoundException("Food item not found: " + itemReq.foodItemId()));
            if (!Boolean.TRUE.equals(food.getIsAvailable())) {
                throw new BadRequestException("Food item '" + food.getName() + "' is currently unavailable");
            }
            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setFoodItem(food);
            oi.setItemName(food.getName());
            oi.setQuantity(itemReq.quantity());
            oi.setUnitPrice(food.getPrice());
            oi.setLineTotal(food.getPrice().multiply(BigDecimal.valueOf(itemReq.quantity())).setScale(2, RoundingMode.HALF_UP));
            oi.setSpecialNotes(itemReq.specialNotes());
            order.getItems().add(oi);
        }
    }

    private void releaseTableIfNoOtherActiveOrders(Order order) {
        if (order.getTable() == null) {
            return;
        }
        RestaurantTable table = order.getTable();
        List<Order> active = orderRepository.findByTableIdAndStatusIn(table.getId(), TableService.ACTIVE_ORDER_STATUSES)
                .stream()
                .filter(o -> !o.getId().equals(order.getId()))
                .toList();
        if (active.isEmpty() && table.getStatus() == TableStatus.OCCUPIED) {
            table.setStatus(TableStatus.AVAILABLE);
            tableRepository.save(table);
        }
    }

    private void syncSalesHistoryForDate(LocalDate date) {
        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.plusDays(1).atStartOfDay();
        List<Order> completed = orderRepository.findByStatusAndCreatedAtBetweenOrderByCreatedAtAsc(
                OrderStatus.COMPLETED, start, end);
        List<Order> cancelled = orderRepository.findByStatusAndCreatedAtBetweenOrderByCreatedAtAsc(
                OrderStatus.CANCELLED, start, end);

        BigDecimal gross = completed.stream().map(Order::getSubtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal disc = completed.stream().map(Order::getDiscountAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal tax = completed.stream().map(Order::getTaxAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal net = completed.stream().map(Order::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal aov = completed.isEmpty()
                ? BigDecimal.ZERO
                : net.divide(BigDecimal.valueOf(completed.size()), 2, RoundingMode.HALF_UP);

        SalesHistory history = salesHistoryRepository.findBySalesDate(date).orElseGet(SalesHistory::new);
        history.setSalesDate(date);
        history.setCompletedOrders(completed.size());
        history.setCancelledOrders(cancelled.size());
        history.setTotalOrders(completed.size() + cancelled.size());
        history.setGrossSales(gross);
        history.setTotalDiscount(disc);
        history.setTotalTax(tax);
        history.setNetRevenue(net);
        history.setAvgOrderValue(aov);

        List<Object[]> topFoods = orderRepository.findFoodSalesReport(start, end);
        if (!topFoods.isEmpty()) {
            history.setTopFoodItem((String) topFoods.get(0)[1]);
            history.setTopCategory((String) topFoods.get(0)[2]);
        }
        salesHistoryRepository.save(history);
    }

    private String generateOrderNumber() {
        String datePart = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "FS-" + datePart + "-" + suffix;
    }

    public OrderDto toDto(Order o) {
        Payment payment = paymentRepository.findByOrderId(o.getId()).orElse(null);
        boolean isPaid = payment != null && payment.getPaymentStatus() == PaymentStatus.PAID;
        List<OrderItemDto> itemDtos = o.getItems().stream()
                .map(i -> new OrderItemDto(
                        i.getId(),
                        i.getFoodItem().getId(),
                        i.getItemName(),
                        i.getFoodItem().getCategory().getName(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getLineTotal(),
                        i.getSpecialNotes()
                ))
                .toList();

        return new OrderDto(
                o.getId(),
                o.getOrderNumber(),
                o.getCustomer() != null ? o.getCustomer().getId() : null,
                o.getCustomer() != null ? o.getCustomer().getFullName() : "Walk-in Guest",
                o.getCustomer() != null ? o.getCustomer().getPhone() : null,
                o.getTable() != null ? o.getTable().getId() : null,
                o.getTable() != null ? o.getTable().getTableNumber() : null,
                o.getStaff() != null ? o.getStaff().getId() : null,
                o.getStaff() != null ? o.getStaff().getFullName() : null,
                o.getOrderType(),
                o.getStatus(),
                o.getSubtotal(),
                o.getDiscountPercent(),
                o.getDiscountAmount(),
                o.getTaxRate(),
                o.getTaxAmount(),
                o.getGrandTotal(),
                o.getInventoryDeducted(),
                isPaid,
                payment != null ? payment.getInvoiceNumber() : null,
                o.getNotes(),
                o.getCompletedAt(),
                o.getCreatedAt(),
                itemDtos
        );
    }
}
