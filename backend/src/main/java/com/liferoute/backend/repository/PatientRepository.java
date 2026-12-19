package com.liferoute.backend.repository;

import com.liferoute.backend.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {
    List<Patient> findByNeededOrganIgnoreCaseAndStatus(String neededOrgan, String status);
    List<Patient> findByStatusOrderByRegistrationDateAsc(String status);
}
