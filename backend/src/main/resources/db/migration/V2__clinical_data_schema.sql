CREATE TABLE IF NOT EXISTS donors (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    hospital_id BIGINT NOT NULL,
    organ_type VARCHAR(50) NOT NULL,
    blood_group VARCHAR(10) NOT NULL,
    age INT NOT NULL,
    bmi DECIMAL(5,2) NOT NULL,
    hla_phenotype VARCHAR(100) NOT NULL,
    procurement_time DATETIME NOT NULL,
    status VARCHAR(50) DEFAULT 'AVAILABLE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (hospital_id) REFERENCES hospitals(id)
);

CREATE TABLE IF NOT EXISTS patients (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    hospital_id BIGINT NOT NULL,
    user_id BIGINT,
    patient_name VARCHAR(150) NOT NULL,
    needed_organ VARCHAR(50) NOT NULL,
    blood_group VARCHAR(10) NOT NULL,
    age INT NOT NULL,
    bmi DECIMAL(5,2) NOT NULL,
    hla_phenotype VARCHAR(100) NOT NULL,
    lab_severity_score DECIMAL(5,2) NOT NULL,
    in_icu BOOLEAN DEFAULT FALSE,
    on_ventilator BOOLEAN DEFAULT FALSE,
    registration_date DATETIME NOT NULL,
    status VARCHAR(50) DEFAULT 'WAITING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (hospital_id) REFERENCES hospitals(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS match_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    donor_id BIGINT NOT NULL,
    patient_id BIGINT NOT NULL,
    ai_compatibility_score DECIMAL(5,2) NOT NULL,
    urgency_score DECIMAL(5,2) NOT NULL,
    allocation_rank INT NOT NULL,
    match_justification TEXT NOT NULL,
    match_status VARCHAR(50) DEFAULT 'PROPOSED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (donor_id) REFERENCES donors(id),
    FOREIGN KEY (patient_id) REFERENCES patients(id)
);