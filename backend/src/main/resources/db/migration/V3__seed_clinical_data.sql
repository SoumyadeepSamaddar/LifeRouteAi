INSERT INTO donors (hospital_id, organ_type, blood_group, age, bmi, hla_phenotype, procurement_time, status)
SELECT 1, 'KIDNEY', 'O+', 32, 23.50, 'A1,A2,B8,B44,DR3,DR4', DATE_SUB(NOW(), INTERVAL 2 HOUR), 'AVAILABLE'
WHERE NOT EXISTS (SELECT 1 FROM donors LIMIT 1);

INSERT INTO patients (hospital_id, patient_name, needed_organ, blood_group, age, bmi, hla_phenotype, lab_severity_score, in_icu, on_ventilator, registration_date, status)
SELECT * FROM (
    SELECT 1, 'Ananya Chatterjee (SSKM Hospital)', 'KIDNEY', 'O+', 34, 24.00, 'A1,A2,B8,B44,DR3,DR1', 82.00, TRUE, FALSE, DATE_SUB(NOW(), INTERVAL 420 DAY), 'WAITING'
    UNION ALL
    SELECT 1, 'Rajesh Mukherjee (NRS Medical College)', 'KIDNEY', 'A+', 52, 27.80, 'A1,A3,B7,B44,DR4,DR7', 60.00, FALSE, FALSE, DATE_SUB(NOW(), INTERVAL 890 DAY), 'WAITING'
    UNION ALL
    SELECT 1, 'Vikram Sen (RG Kar Medical College)', 'KIDNEY', 'O-', 29, 22.10, 'A1,A2,B8,B44,DR3,DR4', 90.00, TRUE, TRUE, DATE_SUB(NOW(), INTERVAL 600 DAY), 'WAITING'
    UNION ALL
    SELECT 1, 'Sohini Das (Apollo Gleneagles)', 'KIDNEY', 'B+', 31, 23.00, 'A1,A2,B8,B44,DR3,DR4', 92.00, TRUE, TRUE, DATE_SUB(NOW(), INTERVAL 710 DAY), 'WAITING'
) AS seed_patients
WHERE NOT EXISTS (SELECT 1 FROM patients LIMIT 1);