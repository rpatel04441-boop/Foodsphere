package com.foodsphere.service;

import com.foodsphere.dto.OperationsDtos.CustomerDto;
import com.foodsphere.dto.OperationsDtos.CustomerRequest;
import com.foodsphere.dto.OrderDtos.OrderDto;
import com.foodsphere.entity.Customer;
import com.foodsphere.exception.DuplicateResourceException;
import com.foodsphere.exception.ResourceNotFoundException;
import com.foodsphere.repository.CustomerRepository;
import com.foodsphere.repository.OrderRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final OrderRepository orderRepository;
    private final OrderService orderService;
    private final AuditLogService auditLogService;

    public CustomerService(
            CustomerRepository customerRepository,
            OrderRepository orderRepository,
            OrderService orderService,
            AuditLogService auditLogService) {
        this.customerRepository = customerRepository;
        this.orderRepository = orderRepository;
        this.orderService = orderService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Page<CustomerDto> searchCustomers(String search, Pageable pageable) {
        String clean = (search == null || search.isBlank()) ? null : search.trim();
        return customerRepository.searchCustomers(clean, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public CustomerDto getCustomer(Long id) {
        return toDto(customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id)));
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getCustomerOrders(Long id) {
        if (!customerRepository.existsById(id)) {
            throw new ResourceNotFoundException("Customer not found: " + id);
        }
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(id).stream()
                .map(orderService::toDto)
                .toList();
    }

    @Transactional
    public CustomerDto createCustomer(CustomerRequest req, String actor) {
        String phone = req.phone().trim();
        if (customerRepository.existsByPhone(phone)) {
            throw new DuplicateResourceException("Customer with phone " + phone + " already exists");
        }
        String email = req.email() != null && !req.email().isBlank() ? req.email().trim().toLowerCase() : null;
        if (email != null && customerRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Customer with email " + email + " already exists");
        }

        Customer c = new Customer();
        c.setFullName(req.fullName().trim());
        c.setPhone(phone);
        c.setEmail(email);
        c.setAddress(req.address());
        c.setNotes(req.notes());
        Customer saved = customerRepository.save(c);
        auditLogService.log(actor, "CREATE_CUSTOMER", "CUSTOMER", String.valueOf(saved.getId()), saved.getFullName());
        return toDto(saved);
    }

    @Transactional
    public CustomerDto updateCustomer(Long id, CustomerRequest req, String actor) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
        String phone = req.phone().trim();
        customerRepository.findByPhone(phone)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("Phone number already belongs to another customer");
                });
        String email = req.email() != null && !req.email().isBlank() ? req.email().trim().toLowerCase() : null;
        if (email != null) {
            customerRepository.findByEmail(email)
                    .filter(existing -> !existing.getId().equals(id))
                    .ifPresent(existing -> {
                        throw new DuplicateResourceException("Email already belongs to another customer");
                    });
        }

        c.setFullName(req.fullName().trim());
        c.setPhone(phone);
        c.setEmail(email);
        c.setAddress(req.address());
        c.setNotes(req.notes());
        Customer saved = customerRepository.save(c);
        auditLogService.log(actor, "UPDATE_CUSTOMER", "CUSTOMER", String.valueOf(id), saved.getFullName());
        return toDto(saved);
    }

    @Transactional
    public void deleteCustomer(Long id, String actor) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
        customerRepository.delete(c);
        auditLogService.log(actor, "DELETE_CUSTOMER", "CUSTOMER", String.valueOf(id), c.getFullName());
    }

    public CustomerDto toDto(Customer c) {
        return new CustomerDto(
                c.getId(),
                c.getFullName(),
                c.getPhone(),
                c.getEmail(),
                c.getAddress(),
                c.getLoyaltyPoints(),
                c.getTotalSpent(),
                c.getTotalOrders(),
                c.getNotes(),
                c.getCreatedAt()
        );
    }
}
