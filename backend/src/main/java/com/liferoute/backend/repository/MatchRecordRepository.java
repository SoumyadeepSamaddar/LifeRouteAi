package com.liferoute.backend.repository;

import com.liferoute.backend.entity.MatchRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MatchRecordRepository extends JpaRepository<MatchRecord, Long> {
    List<MatchRecord> findByDonorIdOrderByAllocationRankAsc(Long donorId);
    void deleteByDonorIdAndMatchStatus(Long donorId, String matchStatus);
}