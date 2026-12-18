package com.foodsphere.service;

import com.foodsphere.dto.AnalyticsDtos.AuditLogDto;
import com.foodsphere.entity.AuditLog;
import com.foodsphere.entity.User;
import com.foodsphere.repository.AuditLogRepository;
import com.foodsphere.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditLogService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void log(String username, String action, String entityType, String entityId, String details) {
        AuditLog entry = new AuditLog();
        if (username != null) {
            userRepository.findByUsername(username).ifPresent(entry::setUser);
            entry.setUsername(username);
        } else {
            entry.setUsername("system");
        }
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setDetails(details);
        entry.setIpAddress("127.0.0.1");
        auditLogRepository.save(entry);
    }

    @Transactional(readOnly = true)
    public Page<AuditLogDto> getLogs(Pageable pageable) {
        return auditLogRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(a -> new AuditLogDto(
                        a.getId(),
                        a.getUsername(),
                        a.getAction(),
                        a.getEntityType(),
                        a.getEntityId(),
                        a.getDetails(),
                        a.getIpAddress(),
                        a.getCreatedAt()
                ));
    }
}
