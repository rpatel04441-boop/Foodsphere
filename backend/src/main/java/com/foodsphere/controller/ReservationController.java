package com.foodsphere.controller;

import com.foodsphere.dto.OperationsDtos.ReservationDto;
import com.foodsphere.dto.OperationsDtos.ReservationRequest;
import com.foodsphere.entity.ReservationStatus;
import com.foodsphere.service.ReservationService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @GetMapping
    public ResponseEntity<List<ReservationDto>> listReservations(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) ReservationStatus status) {
        return ResponseEntity.ok(reservationService.getReservations(date, status));
    }

    @PostMapping
    public ResponseEntity<ReservationDto> createReservation(@Valid @RequestBody ReservationRequest request, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reservationService.createReservation(request, auth.getName()));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ReservationDto> updateStatus(@PathVariable Long id,
                                                       @RequestBody Map<String, ReservationStatus> body,
                                                       Authentication auth) {
        return ResponseEntity.ok(reservationService.updateStatus(id, body.get("status"), auth.getName()));
    }
}
