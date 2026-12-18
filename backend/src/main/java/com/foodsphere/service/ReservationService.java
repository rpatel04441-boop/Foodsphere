package com.foodsphere.service;

import com.foodsphere.dto.OperationsDtos.ReservationDto;
import com.foodsphere.dto.OperationsDtos.ReservationRequest;
import com.foodsphere.entity.*;
import com.foodsphere.exception.BadRequestException;
import com.foodsphere.exception.ResourceNotFoundException;
import com.foodsphere.repository.CustomerRepository;
import com.foodsphere.repository.ReservationRepository;
import com.foodsphere.repository.RestaurantTableRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.EnumSet;
import java.util.List;
import java.util.UUID;

@Service
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final RestaurantTableRepository tableRepository;
    private final CustomerRepository customerRepository;
    private final AuditLogService auditLogService;

    public ReservationService(
            ReservationRepository reservationRepository,
            RestaurantTableRepository tableRepository,
            CustomerRepository customerRepository,
            AuditLogService auditLogService) {
        this.reservationRepository = reservationRepository;
        this.tableRepository = tableRepository;
        this.customerRepository = customerRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<ReservationDto> getReservations(LocalDate date, ReservationStatus status) {
        return reservationRepository.filterReservations(date, status).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public ReservationDto createReservation(ReservationRequest req, String actor) {
        RestaurantTable table = tableRepository.findById(req.tableId())
                .orElseThrow(() -> new ResourceNotFoundException("Table not found: " + req.tableId()));

        if (req.partySize() > table.getSeatingCapacity()) {
            throw new BadRequestException("Party size (" + req.partySize() + ") exceeds table "
                    + table.getTableNumber() + " capacity (" + table.getSeatingCapacity() + ")");
        }

        List<Reservation> sameDay = reservationRepository.findByTableIdAndReservationDateAndStatusIn(
                table.getId(),
                req.reservationDate(),
                EnumSet.of(ReservationStatus.PENDING, ReservationStatus.CONFIRMED, ReservationStatus.SEATED)
        );
        int reqDuration = req.durationMinutes() != null ? req.durationMinutes() : 90;
        for (Reservation existing : sameDay) {
            long startA = req.reservationTime().toSecondOfDay();
            long endA = startA + reqDuration * 60L;
            long startB = existing.getReservationTime().toSecondOfDay();
            long endB = startB + existing.getDurationMinutes() * 60L;
            if (startA < endB && startB < endA) {
                throw new BadRequestException("Table " + table.getTableNumber()
                        + " already has an overlapping reservation at " + existing.getReservationTime());
            }
        }

        Reservation res = new Reservation();
        res.setReservationCode("RES-" + req.reservationDate().format(DateTimeFormatter.BASIC_ISO_DATE)
                + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase());
        res.setTable(table);
        if (req.customerId() != null) {
            Customer customer = customerRepository.findById(req.customerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + req.customerId()));
            res.setCustomer(customer);
        }
        res.setCustomerName(req.customerName().trim());
        res.setCustomerPhone(req.customerPhone().trim());
        res.setPartySize(req.partySize());
        res.setReservationDate(req.reservationDate());
        res.setReservationTime(req.reservationTime());
        res.setDurationMinutes(reqDuration);
        res.setStatus(req.status() != null ? req.status() : ReservationStatus.CONFIRMED);
        res.setSpecialRequests(req.specialRequests());

        if (req.reservationDate().equals(LocalDate.now())
                && res.getStatus() == ReservationStatus.CONFIRMED
                && table.getStatus() == TableStatus.AVAILABLE) {
            table.setStatus(TableStatus.RESERVED);
            tableRepository.save(table);
        }

        Reservation saved = reservationRepository.save(res);
        auditLogService.log(actor, "CREATE_RESERVATION", "RESERVATION", String.valueOf(saved.getId()),
                saved.getReservationCode() + " for table " + table.getTableNumber());
        return toDto(saved);
    }

    @Transactional
    public ReservationDto updateStatus(Long id, ReservationStatus newStatus, String actor) {
        Reservation res = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found: " + id));
        res.setStatus(newStatus);
        RestaurantTable table = res.getTable();

        if (newStatus == ReservationStatus.SEATED) {
            table.setStatus(TableStatus.OCCUPIED);
            tableRepository.save(table);
        } else if ((newStatus == ReservationStatus.CANCELLED || newStatus == ReservationStatus.NO_SHOW || newStatus == ReservationStatus.COMPLETED)
                && table.getStatus() == TableStatus.RESERVED) {
            table.setStatus(TableStatus.AVAILABLE);
            tableRepository.save(table);
        }

        Reservation saved = reservationRepository.save(res);
        auditLogService.log(actor, "UPDATE_RESERVATION_STATUS", "RESERVATION", String.valueOf(id),
                saved.getReservationCode() + " -> " + newStatus);
        return toDto(saved);
    }

    private ReservationDto toDto(Reservation r) {
        return new ReservationDto(
                r.getId(),
                r.getReservationCode(),
                r.getTable().getId(),
                r.getTable().getTableNumber(),
                r.getTable().getFloorSection(),
                r.getCustomer() != null ? r.getCustomer().getId() : null,
                r.getCustomerName(),
                r.getCustomerPhone(),
                r.getPartySize(),
                r.getReservationDate(),
                r.getReservationTime(),
                r.getDurationMinutes(),
                r.getStatus(),
                r.getSpecialRequests(),
                r.getCreatedAt()
        );
    }
}
