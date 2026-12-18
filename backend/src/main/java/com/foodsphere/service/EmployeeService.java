package com.foodsphere.service;

import com.foodsphere.dto.OperationsDtos.EmployeeDto;
import com.foodsphere.dto.OperationsDtos.EmployeeRequest;
import com.foodsphere.entity.Employee;
import com.foodsphere.entity.EmploymentStatus;
import com.foodsphere.entity.WorkShift;
import com.foodsphere.exception.DuplicateResourceException;
import com.foodsphere.exception.ResourceNotFoundException;
import com.foodsphere.repository.EmployeeRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final AuditLogService auditLogService;

    public EmployeeService(EmployeeRepository employeeRepository, AuditLogService auditLogService) {
        this.employeeRepository = employeeRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Page<EmployeeDto> searchEmployees(EmploymentStatus status, String search, Pageable pageable) {
        String clean = (search == null || search.isBlank()) ? null : search.trim();
        return employeeRepository.searchEmployees(status, clean, pageable).map(this::toDto);
    }

    @Transactional
    public EmployeeDto createEmployee(EmployeeRequest req, String actor) {
        String email = req.email().trim().toLowerCase();
        if (employeeRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Employee email already exists: " + email);
        }
        String code = (req.employeeCode() != null && !req.employeeCode().isBlank())
                ? req.employeeCode().trim().toUpperCase()
                : "EMP-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        if (employeeRepository.existsByEmployeeCode(code)) {
            throw new DuplicateResourceException("Employee code already exists: " + code);
        }

        Employee e = new Employee();
        e.setEmployeeCode(code);
        applyFields(e, req, email);
        Employee saved = employeeRepository.save(e);
        auditLogService.log(actor, "CREATE_EMPLOYEE", "EMPLOYEE", String.valueOf(saved.getId()),
                saved.getFullName() + " (" + saved.getJobRole() + ")");
        return toDto(saved);
    }

    @Transactional
    public EmployeeDto updateEmployee(Long id, EmployeeRequest req, String actor) {
        Employee e = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found: " + id));
        String email = req.email().trim().toLowerCase();
        if (!e.getEmail().equalsIgnoreCase(email) && employeeRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Employee email already exists: " + email);
        }
        applyFields(e, req, email);
        Employee saved = employeeRepository.save(e);
        auditLogService.log(actor, "UPDATE_EMPLOYEE", "EMPLOYEE", String.valueOf(id), saved.getFullName());
        return toDto(saved);
    }

    @Transactional
    public void deleteEmployee(Long id, String actor) {
        Employee e = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found: " + id));
        employeeRepository.delete(e);
        auditLogService.log(actor, "DELETE_EMPLOYEE", "EMPLOYEE", String.valueOf(id), e.getFullName());
    }

    private void applyFields(Employee e, EmployeeRequest req, String email) {
        e.setFullName(req.fullName().trim());
        e.setJobRole(req.jobRole().trim());
        e.setEmail(email);
        e.setPhone(req.phone().trim());
        e.setAddress(req.address());
        e.setSalary(req.salary());
        e.setHireDate(req.hireDate());
        e.setEmploymentStatus(req.employmentStatus() != null ? req.employmentStatus() : EmploymentStatus.ACTIVE);
        e.setShift(req.shift() != null ? req.shift() : WorkShift.FULL_DAY);
    }

    private EmployeeDto toDto(Employee e) {
        return new EmployeeDto(
                e.getId(),
                e.getUser() != null ? e.getUser().getId() : null,
                e.getEmployeeCode(),
                e.getFullName(),
                e.getJobRole(),
                e.getEmail(),
                e.getPhone(),
                e.getAddress(),
                e.getSalary(),
                e.getHireDate(),
                e.getEmploymentStatus(),
                e.getShift(),
                e.getCreatedAt()
        );
    }
}
