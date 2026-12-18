package com.foodsphere.repository;

import com.foodsphere.entity.Reservation;
import com.foodsphere.entity.ReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    List<Reservation> findAllByOrderByReservationDateDescReservationTimeAsc();
    List<Reservation> findByReservationDateOrderByReservationTimeAsc(LocalDate date);

    @Query("""
            SELECT r FROM Reservation r
            WHERE (:date IS NULL OR r.reservationDate = :date)
              AND (:status IS NULL OR r.status = :status)
            ORDER BY r.reservationDate DESC, r.reservationTime ASC
            """)
    List<Reservation> filterReservations(@Param("date") LocalDate date,
                                         @Param("status") ReservationStatus status);

    List<Reservation> findByTableIdAndReservationDateAndStatusIn(
            Long tableId, LocalDate reservationDate, Collection<ReservationStatus> statuses);
}
