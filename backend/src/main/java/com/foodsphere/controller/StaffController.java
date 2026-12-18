package com.foodsphere.controller;

import com.foodsphere.dto.OperationsDtos.EmployeeDto;
import com.foodsphere.dto.OperationsDtos.EmployeeRequest;
import com.foodsphere.entity.EmploymentStatus;
import com.foodsphere.service.EmployeeService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/staff")
@PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
public class StaffController {

    private final EmployeeService employeeService;

    public StaffController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    @GetMapping
    public ResponseEntity<Page<EmployeeDto>> listStaff(
            @RequestParam(required = false) EmploymentStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size) {
        return ResponseEntity.ok(employeeService.searchEmployees(status, search, PageRequest.of(page, size, Sort.by("fullName").ascending())));
    }

    @PostMapping
    public ResponseEntity<EmployeeDto> createStaff(@Valid @RequestBody EmployeeRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(employeeService.createEmployee(request, auth.getName()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<EmployeeDto> updateStaff(@PathVariable Long id, @Valid @RequestBody EmployeeRequest request, Authentication auth) {
        return ResponseEntity.ok(employeeService.updateEmployee(id, request, auth.getName()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteStaff(@PathVariable Long id, Authentication auth) {
        employeeService.deleteEmployee(id, auth.getName());
        return ResponseEntity.noContent().build();
    }
}
