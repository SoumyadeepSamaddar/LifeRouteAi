package com.liferoute.backend.controller;

import com.liferoute.backend.dto.response.MatchingResponseDto;
import com.liferoute.backend.entity.Donor;
import com.liferoute.backend.entity.MatchRecord;
import com.liferoute.backend.entity.Patient;
import com.liferoute.backend.service.MatchingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/matching")
public class MatchingController {

    private final MatchingService matchingService;

    public MatchingController(MatchingService matchingService) {
        this.matchingService = matchingService;
    }

    @PostMapping("/run/{donorId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HOSPITAL')")
    public ResponseEntity<MatchingResponseDto> runMatchingEngine(@PathVariable Long donorId) {
        return ResponseEntity.ok(matchingService.evaluateDonorMatching(donorId));
    }

    @GetMapping("/donors")
    @PreAuthorize("hasAnyRole('ADMIN', 'HOSPITAL')")
    public ResponseEntity<List<Donor>> getAvailableDonors() {
        return ResponseEntity.ok(matchingService.getAllAvailableDonors());
    }

    @PostMapping("/donors")
    @PreAuthorize("hasAnyRole('ADMIN', 'HOSPITAL')")
    public ResponseEntity<Donor> createDonor(@RequestBody Donor donor) {
        return ResponseEntity.status(HttpStatus.CREATED).body(matchingService.registerDonor(donor));
    }

    @GetMapping("/patients")
    @PreAuthorize("hasAnyRole('ADMIN', 'HOSPITAL')")
    public ResponseEntity<List<Patient>> getWaitingPatients() {
        return ResponseEntity.ok(matchingService.getAllWaitingPatients());
    }

    @PostMapping("/patients")
    @PreAuthorize("hasAnyRole('ADMIN', 'HOSPITAL')")
    public ResponseEntity<Patient> createPatient(@RequestBody Patient patient) {
        return ResponseEntity.status(HttpStatus.CREATED).body(matchingService.registerPatient(patient));
    }

    @GetMapping("/history/{donorId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HOSPITAL')")
    public ResponseEntity<List<MatchRecord>> getMatchHistory(@PathVariable Long donorId) {
        return ResponseEntity.ok(matchingService.getMatchHistoryForDonor(donorId));
    }
}