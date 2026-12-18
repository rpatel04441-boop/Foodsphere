package com.foodsphere.service;

import com.foodsphere.dto.OperationsDtos.TableDto;
import com.foodsphere.dto.OperationsDtos.TableRequest;
import com.foodsphere.entity.Order;
import com.foodsphere.entity.OrderStatus;
import com.foodsphere.entity.RestaurantTable;
import com.foodsphere.entity.TableStatus;
import com.foodsphere.exception.BadRequestException;
import com.foodsphere.exception.DuplicateResourceException;
import com.foodsphere.exception.ResourceNotFoundException;
import com.foodsphere.repository.OrderRepository;
import com.foodsphere.repository.RestaurantTableRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
public class TableService {

    public static final Set<OrderStatus> ACTIVE_ORDER_STATUSES = EnumSet.of(
            OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PREPARING,
            OrderStatus.READY, OrderStatus.SERVED
    );

    private final RestaurantTableRepository tableRepository;
    private final OrderRepository orderRepository;
    private final AuditLogService auditLogService;

    public TableService(
            RestaurantTableRepository tableRepository,
            OrderRepository orderRepository,
            AuditLogService auditLogService) {
        this.tableRepository = tableRepository;
        this.orderRepository = orderRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<TableDto> getAllTables() {
        return tableRepository.findAllByOrderByTableNumberAsc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public TableDto getTable(Long id) {
        return toDto(tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Table not found: " + id)));
    }

    @Transactional
    public TableDto createTable(TableRequest req, String actor) {
        String num = req.tableNumber().trim().toUpperCase();
        if (tableRepository.existsByTableNumberIgnoreCase(num)) {
            throw new DuplicateResourceException("Table number already exists: " + num);
        }
        RestaurantTable table = new RestaurantTable();
        table.setTableNumber(num);
        table.setSeatingCapacity(req.seatingCapacity());
        table.setStatus(req.status() != null ? req.status() : TableStatus.AVAILABLE);
        table.setFloorSection(req.floorSection() != null && !req.floorSection().isBlank()
                ? req.floorSection().trim() : "Main Hall");
        table.setPosX(req.posX() != null ? req.posX() : 1);
        table.setPosY(req.posY() != null ? req.posY() : 1);

        RestaurantTable saved = tableRepository.save(table);
        auditLogService.log(actor, "CREATE_TABLE", "TABLE", String.valueOf(saved.getId()), "Added table " + num);
        return toDto(saved);
    }

    @Transactional
    public TableDto updateTable(Long id, TableRequest req, String actor) {
        RestaurantTable table = tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Table not found: " + id));

        String num = req.tableNumber().trim().toUpperCase();
        tableRepository.findByTableNumber(num)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("Table number already in use: " + num);
                });

        table.setTableNumber(num);
        table.setSeatingCapacity(req.seatingCapacity());
        if (req.status() != null) {
            table.setStatus(req.status());
        }
        if (req.floorSection() != null && !req.floorSection().isBlank()) {
            table.setFloorSection(req.floorSection().trim());
        }
        if (req.posX() != null) table.setPosX(req.posX());
        if (req.posY() != null) table.setPosY(req.posY());

        RestaurantTable saved = tableRepository.save(table);
        auditLogService.log(actor, "UPDATE_TABLE", "TABLE", String.valueOf(id), "Updated table " + num);
        return toDto(saved);
    }

    @Transactional
    public TableDto updateStatus(Long id, TableStatus status, String actor) {
        RestaurantTable table = tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Table not found: " + id));
        if (status == TableStatus.AVAILABLE
                && !orderRepository.findByTableIdAndStatusIn(id, ACTIVE_ORDER_STATUSES).isEmpty()) {
            throw new BadRequestException("Cannot mark table AVAILABLE while it has active kitchen/dine-in orders");
        }
        table.setStatus(status);
        RestaurantTable saved = tableRepository.save(table);
        auditLogService.log(actor, "UPDATE_TABLE_STATUS", "TABLE", String.valueOf(id),
                table.getTableNumber() + " -> " + status);
        return toDto(saved);
    }

    @Transactional
    public void deleteTable(Long id, String actor) {
        RestaurantTable table = tableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Table not found: " + id));
        if (!orderRepository.findByTableIdAndStatusIn(id, ACTIVE_ORDER_STATUSES).isEmpty()) {
            throw new BadRequestException("Cannot delete a table with active orders");
        }
        tableRepository.delete(table);
        auditLogService.log(actor, "DELETE_TABLE", "TABLE", String.valueOf(id), "Deleted " + table.getTableNumber());
    }

    public TableDto toDto(RestaurantTable t) {
        List<Order> active = orderRepository.findByTableIdAndStatusIn(t.getId(), ACTIVE_ORDER_STATUSES);
        Order first = active.isEmpty() ? null : active.get(0);
        return new TableDto(
                t.getId(),
                t.getTableNumber(),
                t.getSeatingCapacity(),
                t.getStatus(),
                t.getFloorSection(),
                t.getPosX(),
                t.getPosY(),
                first != null ? first.getId() : null,
                first != null ? first.getOrderNumber() : null
        );
    }
}
