package com.liferoute.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "match_records")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "donor_id", nullable = false)
    private Long donorId;

    @Column(name = "patient_id", nullable = false)
    private Long patientId;

    @Column(name = "ai_compatibility_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal aiCompatibilityScore;

    @Column(name = "urgency_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal urgencyScore;

    @Column(name = "allocation_rank", nullable = false)
    private Integer allocationRank;

    @Column(name = "match_justification", nullable = false, columnDefinition = "TEXT")
    private String matchJustification;

    @Column(name = "match_status", length = 50)
    private String matchStatus;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.matchStatus == null) {
            this.matchStatus = "PROPOSED";
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}