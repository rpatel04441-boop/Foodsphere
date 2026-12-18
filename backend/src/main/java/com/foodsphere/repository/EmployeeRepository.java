package com.foodsphere.repository;

import com.foodsphere.entity.Employee;
import com.foodsphere.entity.EmploymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    Optional<Employee> findByEmployeeCode(String employeeCode);
    boolean existsByEmployeeCode(String employeeCode);
    boolean existsByEmail(String email);
    long countByEmploymentStatus(EmploymentStatus status);

    @Query("""
            SELECT e FROM Employee e
            WHERE (:status IS NULL OR e.employmentStatus = :status)
              AND (:search IS NULL OR LOWER(e.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(e.jobRole) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(e.phone) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Employee> searchEmployees(@Param("status") EmploymentStatus status,
                                   @Param("search") String search,
                                   Pageable pageable);
}
