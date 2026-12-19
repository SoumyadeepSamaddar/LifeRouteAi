package com.liferoute.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "patients")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "hospital_id", nullable = false)
    private Long hospitalId;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "patient_name", nullable = false, length = 150)
    private String patientName;

    @Column(name = "needed_organ", nullable = false, length = 50)
    private String neededOrgan;

    @Column(name = "blood_group", nullable = false, length = 10)
    private String bloodGroup;

    @Column(nullable = false)
    private Integer age;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal bmi;

    @Column(name = "hla_phenotype", nullable = false, length = 100)
    private String hlaPhenotype;

    @Column(name = "lab_severity_score", nullable = false, precision = 5, scale = 2)
    private BigDecimal labSeverityScore;

    @Column(name = "in_icu")
    private Boolean inIcu;

    @Column(name = "on_ventilator")
    private Boolean onVentilator;

    @Column(name = "registration_date", nullable = false)
    private LocalDateTime registrationDate;

    @Column(length = 50)
    private String status;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.status == null) {
            this.status = "WAITING";
        }
        if (this.inIcu == null) {
            this.inIcu = false;
        }
        if (this.onVentilator == null) {
            this.onVentilator = false;
        }
        if (this.registrationDate == null) {
            this.registrationDate = LocalDateTime.now();
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}
