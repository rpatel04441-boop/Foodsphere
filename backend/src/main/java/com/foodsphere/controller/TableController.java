package com.foodsphere.controller;

import com.foodsphere.dto.OperationsDtos.TableDto;
import com.foodsphere.dto.OperationsDtos.TableRequest;
import com.foodsphere.entity.TableStatus;
import com.foodsphere.service.TableService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tables")
public class TableController {

    private final TableService tableService;

    public TableController(TableService tableService) {
        this.tableService = tableService;
    }

    @GetMapping
    public ResponseEntity<List<TableDto>> listTables() {
        return ResponseEntity.ok(tableService.getAllTables());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<TableDto> createTable(@Valid @RequestBody TableRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tableService.createTable(request, auth.getName()));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<TableDto> updateTable(@PathVariable Long id, @Valid @RequestBody TableRequest request, Authentication auth) {
        return ResponseEntity.ok(tableService.updateTable(id, request, auth.getName()));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TableDto> updateStatus(@PathVariable Long id, @RequestBody Map<String, TableStatus> body, Authentication auth) {
        return ResponseEntity.ok(tableService.updateStatus(id, body.get("status"), auth.getName()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<Void> deleteTable(@PathVariable Long id, Authentication auth) {
        tableService.deleteTable(id, auth.getName());
        return ResponseEntity.noContent().build();
    }
}
