package com.liferoute.backend.service.impl;

import com.liferoute.backend.dto.response.MatchingResponseDto;
import com.liferoute.backend.entity.Donor;
import com.liferoute.backend.entity.MatchRecord;
import com.liferoute.backend.entity.Patient;
import com.liferoute.backend.repository.DonorRepository;
import com.liferoute.backend.repository.MatchRecordRepository;
import com.liferoute.backend.repository.PatientRepository;
import com.liferoute.backend.service.MatchingService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class MatchingServiceImpl implements MatchingService {

    private final DonorRepository donorRepository;
    private final PatientRepository patientRepository;
    private final MatchRecordRepository matchRecordRepository;
    private final RestTemplate restTemplate;

    @Value("${ml.engine.url:http://127.0.0.1:8000/api/ml/match}")
    private String mlEngineUrl;

    public MatchingServiceImpl(
            DonorRepository donorRepository,
            PatientRepository patientRepository,
            MatchRecordRepository matchRecordRepository
    ) {
        this.donorRepository = donorRepository;
        this.patientRepository = patientRepository;
        this.matchRecordRepository = matchRecordRepository;
        this.restTemplate = new RestTemplate();
    }

    @Override
    @Transactional
    public MatchingResponseDto evaluateDonorMatching(Long donorId) {
        Donor donor = donorRepository.findById(donorId)
                .orElseThrow(() -> new IllegalArgumentException("Donor not found with ID: " + donorId));

        List<Patient> patients = patientRepository.findByNeededOrganIgnoreCaseAndStatus(
                donor.getOrganType().trim(), "WAITING"
        );

        if (patients.isEmpty()) {
            throw new IllegalStateException("No waiting patients found for organ type: " + donor.getOrganType());
        }

        Map<String, Object> requestBody = buildPythonRequestPayload(donor, patients);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Object> entity = new HttpEntity<Object>(requestBody, headers);

        MatchingResponseDto responseBody;
        try {
            ResponseEntity<MatchingResponseDto> response = restTemplate.exchange(
                    mlEngineUrl,
                    HttpMethod.POST,
                    entity,
                    MatchingResponseDto.class
            );
            responseBody = response.getBody();
        } catch (Exception e) {
            throw new RuntimeException("Failed to reach Python ML Engine at " + mlEngineUrl + ": " + e.getMessage(), e);
        }

        if (responseBody != null && responseBody.getRankedMatches() != null) {
            matchRecordRepository.deleteByDonorIdAndMatchStatus(donor.getId(), "PROPOSED");

            for (MatchingResponseDto.RankedMatchDto match : responseBody.getRankedMatches()) {
                if (match.getPatientId() == null || match.getAiCompatibilityScore() == null) {
                    continue;
                }

                String justification = (match.getWhyMatched() != null && !match.getWhyMatched().isEmpty())
                        ? String.join(" | ", match.getWhyMatched())
                        : "Matched via Random Forest Regressor";

                MatchRecord record = MatchRecord.builder()
                        .donorId(donor.getId())
                        .patientId(match.getPatientId())
                        .aiCompatibilityScore(BigDecimal.valueOf(match.getAiCompatibilityScore()))
                        .urgencyScore(BigDecimal.valueOf(match.getUrgencyScore() != null ? match.getUrgencyScore() : 0.0))
                        .allocationRank(match.getAllocationRank() != null ? match.getAllocationRank() : 1)
                        .matchJustification(justification)
                        .matchStatus("PROPOSED")
                        .build();

                matchRecordRepository.save(record);
            }
        }

        return responseBody;
    }

    private Map<String, Object> buildPythonRequestPayload(Donor donor, List<Patient> patients) {
        LocalDateTime now = LocalDateTime.now();

        double coldIschemiaHours = 1.5;
        if (donor.getProcurementTime() != null && donor.getProcurementTime().isBefore(now)) {
            coldIschemiaHours = Duration.between(donor.getProcurementTime(), now).toMinutes() / 60.0;
        }
        coldIschemiaHours = Math.min(Math.max(coldIschemiaHours, 0.5), 36.0);

        Map<String, Object> donorPayload = new HashMap<String, Object>();
        donorPayload.put("donor_id", donor.getId());
        donorPayload.put("organ_type", donor.getOrganType().trim().toUpperCase());
        donorPayload.put("blood_group", donor.getBloodGroup().trim().toUpperCase());
        donorPayload.put("age", donor.getAge());
        donorPayload.put("bmi", donor.getBmi().doubleValue());

        List<Object> candidatePayloads = new ArrayList<Object>();
        for (Patient p : patients) {
            long waitingDays = 1;
            if (p.getRegistrationDate() != null && p.getRegistrationDate().isBefore(now)) {
                waitingDays = Math.max(1, Duration.between(p.getRegistrationDate(), now).toDays());
            }

            int hlaMismatch = calculateHlaMismatch(donor.getHlaPhenotype(), p.getHlaPhenotype());

            Map<String, Object> c = new HashMap<String, Object>();
            c.put("patient_id", p.getId());
            c.put("patient_name", p.getPatientName());
            c.put("needed_organ", p.getNeededOrgan().trim().toUpperCase());
            c.put("blood_group", p.getBloodGroup().trim().toUpperCase());
            c.put("age", p.getAge());
            c.put("bmi", p.getBmi().doubleValue());
            c.put("hla_mismatch", hlaMismatch);
            c.put("cold_ischemia_hours", Math.round(coldIschemiaHours * 100.0) / 100.0);
            c.put("lab_severity_score", p.getLabSeverityScore().doubleValue());
            c.put("in_icu", Boolean.TRUE.equals(p.getInIcu()));
            c.put("on_ventilator", Boolean.TRUE.equals(p.getOnVentilator()));
            c.put("waiting_days", (int) waitingDays);
            c.put("civic_points_tier", 1);

            candidatePayloads.add(c);
        }

        Map<String, Object> requestBody = new HashMap<String, Object>();
        requestBody.put("donor", donorPayload);
        requestBody.put("candidates", candidatePayloads);
        return requestBody;
    }

    private int calculateHlaMismatch(String donorHla, String patientHla) {
        if (donorHla == null || patientHla == null || donorHla.isBlank() || patientHla.isBlank()) {
            return 2;
        }
        Set<String> donorAntigens = new HashSet<String>(Arrays.asList(donorHla.toUpperCase().split(",")));
        Set<String> patientAntigens = new HashSet<String>(Arrays.asList(patientHla.toUpperCase().split(",")));

        int mismatches = 0;
        for (String raw : donorAntigens) {
            String antigen = raw.trim();
            if (!antigen.isEmpty() && !patientAntigens.contains(antigen)) {
                mismatches++;
            }
        }
        return Math.min(mismatches, 6);
    }

    @Override
    public List<Donor> getAllAvailableDonors() {
        return donorRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE");
    }

    @Override
    public List<Patient> getAllWaitingPatients() {
        return patientRepository.findByStatusOrderByRegistrationDateAsc("WAITING");
    }

    @Override
    @Transactional
    public Donor registerDonor(Donor donor) {
        return donorRepository.save(donor);
    }

    @Override
    @Transactional
    public Patient registerPatient(Patient patient) {
        return patientRepository.save(patient);
    }

    @Override
    public List<MatchRecord> getMatchHistoryForDonor(Long donorId) {
        return matchRecordRepository.findByDonorIdOrderByAllocationRankAsc(donorId);
    }
}