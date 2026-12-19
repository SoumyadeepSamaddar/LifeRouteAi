package com.liferoute.backend.service;

import com.liferoute.backend.dto.response.MatchingResponseDto;
import com.liferoute.backend.entity.Donor;
import com.liferoute.backend.entity.MatchRecord;
import com.liferoute.backend.entity.Patient;

import java.util.List;

public interface MatchingService {
    MatchingResponseDto evaluateDonorMatching(Long donorId);
    List<Donor> getAllAvailableDonors();
    List<Patient> getAllWaitingPatients();
    Donor registerDonor(Donor donor);
    Patient registerPatient(Patient patient);
    List<MatchRecord> getMatchHistoryForDonor(Long donorId);
}