import React, { useState, useEffect } from 'react';
import axiosClient from '../../api/axiosClient';

const cardBoxStyle = {
  background: '#FFFFFF',
  borderRadius: '12px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  padding: '20px',
};

const inputBoxStyle = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '13px',
  color: '#0F172A',
  background: '#FFFFFF',
  boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block',
  fontSize: '12px',
  fontWeight: 600,
  color: '#475569',
  marginBottom: '5px',
};

export default function AiMatchingPage() {
  const [activeTab, setActiveTab] = useState('allocate');
  const [donors, setDonors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedDonorId, setSelectedDonorId] = useState('');
  const [result, setResult] = useState(null);
  const [auditHistory, setAuditHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [newDonor, setNewDonor] = useState({
    hospitalId: 1,
    organType: 'KIDNEY',
    bloodGroup: 'O+',
    age: 30,
    bmi: 23.2,
    hlaPhenotype: 'A1,A2,B8,B44,DR3,DR4',
  });

  const [newPatient, setNewPatient] = useState({
    hospitalId: 1,
    patientName: '',
    neededOrgan: 'KIDNEY',
    bloodGroup: 'O+',
    age: 40,
    bmi: 24.5,
    hlaPhenotype: 'A1,A2,B8,B44,DR3,DR1',
    labSeverityScore: 78.0,
    inIcu: true,
    onVentilator: false,
  });

  const fetchClinicalData = async () => {
    try {
      const [donorRes, patientRes] = await Promise.all([
        axiosClient.get('/matching/donors'),
        axiosClient.get('/matching/patients'),
      ]);
      const donorList = donorRes.data || [];
      const patientList = patientRes.data || [];
      setDonors(donorList);
      setPatients(patientList);
      if (donorList.length > 0 && !selectedDonorId) {
        setSelectedDonorId(donorList[0].id);
      }
    } catch (err) {
      setError('Failed to load clinical data from Spring Boot (/api/matching).');
    }
  };

  useEffect(() => {
    fetchClinicalData();
  }, []);

  const handleSeedDemoData = async () => {
    setSeeding(true);
    setError('');
    setSuccessMsg('');
    try {
      const createdDonor = await axiosClient.post('/matching/donors', {
        hospitalId: 1,
        organType: 'KIDNEY',
        bloodGroup: 'O+',
        age: 32,
        bmi: 23.5,
        hlaPhenotype: 'A1,A2,B8,B44,DR3,DR4',
      });

      const demoPatients = [
        {
          hospitalId: 1,
          patientName: 'Ananya Chatterjee (SSKM Hospital)',
          neededOrgan: 'KIDNEY',
          bloodGroup: 'O+',
          age: 34,
          bmi: 24.0,
          hlaPhenotype: 'A1,A2,B8,B44,DR3,DR1',
          labSeverityScore: 82.0,
          inIcu: true,
          onVentilator: false,
        },
        {
          hospitalId: 1,
          patientName: 'Rajesh Mukherjee (NRS Medical College)',
          neededOrgan: 'KIDNEY',
          bloodGroup: 'A+',
          age: 52,
          bmi: 27.8,
          hlaPhenotype: 'A1,A3,B7,B44,DR4,DR7',
          labSeverityScore: 60.0,
          inIcu: false,
          onVentilator: false,
        },
        {
          hospitalId: 1,
          patientName: 'Vikram Sen (RG Kar Medical College)',
          neededOrgan: 'KIDNEY',
          bloodGroup: 'O-',
          age: 29,
          bmi: 22.1,
          hlaPhenotype: 'A1,A2,B8,B44,DR3,DR4',
          labSeverityScore: 90.0,
          inIcu: true,
          onVentilator: true,
        },
        {
          hospitalId: 1,
          patientName: 'Sohini Das (Apollo Gleneagles)',
          neededOrgan: 'KIDNEY',
          bloodGroup: 'B+',
          age: 31,
          bmi: 23.0,
          hlaPhenotype: 'A1,A2,B8,B44,DR3,DR4',
          labSeverityScore: 92.0,
          inIcu: true,
          onVentilator: true,
        },
      ];

      for (const p of demoPatients) {
        await axiosClient.post('/matching/patients', p);
      }

      await fetchClinicalData();
      setSelectedDonorId(createdDonor.data.id);
      setSuccessMsg('Seeded 1 Donor and 4 Waiting Patients into MySQL successfully!');
    } catch (err) {
      setError('Failed to seed demo cohort. Make sure Hospital ID #1 exists in MySQL.');
    } finally {
      setSeeding(false);
    }
  };

  const handleRunMatching = async (e) => {
    e.preventDefault();
    if (!selectedDonorId) {
      setError('Please select or register a Donor first.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const response = await axiosClient.post(`/matching/run/${selectedDonorId}`);
      setResult(response.data);
      const historyRes = await axiosClient.get(`/matching/history/${selectedDonorId}`);
      setAuditHistory(historyRes.data || []);
      setSuccessMsg(
        `AI Allocation completed via FastAPI and persisted ${
          response.data.eligible_matches_count || 0
        } audit records to MySQL match_records!`
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Matching failed. Ensure Python FastAPI is running on port 8000 and waiting patients exist.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDonor = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      const res = await axiosClient.post('/matching/donors', {
        ...newDonor,
        age: Number(newDonor.age),
        bmi: Number(newDonor.bmi),
      });
      await fetchClinicalData();
      setSelectedDonorId(res.data.id);
      setSuccessMsg(`Registered Donor #${res.data.id} (${res.data.organType} / ${res.data.bloodGroup}) in MySQL!`);
      setActiveTab('allocate');
    } catch (err) {
      setError('Could not register donor in MySQL.');
    }
  };

  const handleCreatePatient = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      const res = await axiosClient.post('/matching/patients', {
        ...newPatient,
        age: Number(newPatient.age),
        bmi: Number(newPatient.bmi),
        labSeverityScore: Number(newPatient.labSeverityScore),
      });
      await fetchClinicalData();
      setNewPatient({ ...newPatient, patientName: '' });
      setSuccessMsg(`Added Patient "${res.data.patientName}" to MySQL waiting queue!`);
      setActiveTab('allocate');
    } catch (err) {
      setError('Could not register patient in MySQL.');
    }
  };

  const getStarBadgeColor = (stars) => {
    if (stars === 5) return { bg: '#FFE4E6', text: '#E11D48', border: '#FECDD3' };
    if (stars === 4) return { bg: '#FEF3C7', text: '#D97706', border: '#FDE68A' };
    return { bg: '#CCFBF1', text: '#0F766E', border: '#99F6E4' };
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '16px' }}>
      <div
        style={{
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#0F172A', margin: 0 }}>
            AI Organ Allocation & Clinical Matching Engine
          </h1>
          <p style={{ color: '#64748B', marginTop: '4px', fontSize: '13px', marginBottom: 0 }}>
            End-to-End Pipeline: MySQL Clinical DB to Spring Boot (8080) to FastAPI Random Forest (8000) to Audit Ledger
          </p>
        </div>
        <span
          style={{
            background: '#CCFBF1',
            color: '#0F766E',
            padding: '6px 12px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 700,
          }}
        >
          Spring Boot + ML Engine Active
        </span>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
        {[
          { id: 'allocate', label: `1. Run AI Allocation (${donors.length} Donors / ${patients.length} Patients)` },
          { id: 'intake', label: '2. Register Donor / Waiting Patient' },
          { id: 'ledger', label: `3. MySQL Match Audit Ledger (${auditHistory.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '9px 16px',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              background: activeTab === tab.id ? '#0F766E' : '#F1F5F9',
              color: activeTab === tab.id ? '#FFFFFF' : '#334155',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ background: '#FFE4E6', color: '#E11D48', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', fontWeight: 500, fontSize: '13px' }}>
          {error}
        </div>
      )}
      {successMsg && (
        <div style={{ background: '#CCFBF1', color: '#0F766E', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', fontWeight: 600, fontSize: '13px' }}>
          {successMsg}
        </div>
      )}

      {activeTab === 'allocate' && (
        <div>
          <div style={{ ...cardBoxStyle, marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: '#0F172A' }}>
                Select Available Donor Organ from MySQL (donors table)
              </h2>
              {donors.length === 0 && (
                <button
                  type="button"
                  onClick={handleSeedDemoData}
                  disabled={seeding}
                  style={{
                    padding: '8px 14px',
                    background: '#0F172A',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {seeding ? 'Seeding MySQL...' : 'One-Click Seed Demo Cohort into MySQL'}
                </button>
              )}
            </div>

            <form
              onSubmit={handleRunMatching}
              style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '14px', alignItems: 'end' }}
            >
              <div>
                <label style={labelStyle}>Registered Available Donors</label>
                <select
                  value={selectedDonorId}
                  onChange={(e) => setSelectedDonorId(e.target.value)}
                  style={inputBoxStyle}
                >
                  {donors.length === 0 && <option value="">-- No Donors in MySQL yet --</option>}
                  {donors.map((d) => (
                    <option key={d.id} value={d.id}>
                      Donor #{d.id} - Organ: {d.organType} | Blood: {d.bloodGroup} | Age: {d.age}y | BMI: {d.bmi} | HLA: {d.hlaPhenotype}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={loading || donors.length === 0}
                style={{
                  padding: '10px 22px',
                  background: loading || donors.length === 0 ? '#94A3B8' : '#0F766E',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: loading || donors.length === 0 ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? 'Evaluating via ML Engine...' : 'Run End-to-End AI Allocation'}
              </button>
            </form>
          </div>

          {result && (
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '14px', color: '#0F172A' }}>
                AI-Ranked Recipient Queue ({result.eligible_matches_count} Compatible / {result.total_candidates_evaluated} Evaluated from MySQL)
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '28px' }}>
                {(result.ranked_matches || []).map((match) => {
                  const badgeStyle = getStarBadgeColor(match.star_rating);
                  return (
                    <div
                      key={match.patient_id}
                      style={{
                        ...cardBoxStyle,
                        borderLeft: match.allocation_rank === 1 ? '6px solid #0F766E' : '4px solid #CBD5E1',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <span
                              style={{
                                background: match.allocation_rank === 1 ? '#0F766E' : '#334155',
                                color: '#FFFFFF',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                fontWeight: 700,
                                fontSize: '13px',
                              }}
                            >
                              RANK #{match.allocation_rank}
                            </span>
                            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0F172A' }}>
                              {match.patient_name}
                            </h3>
                            <span style={{ background: '#F1F5F9', color: '#0F172A', padding: '3px 8px', borderRadius: '6px', fontWeight: 600, fontSize: '12px' }}>
                              Blood: {match.blood_group}
                            </span>
                          </div>

                          <div style={{ marginTop: '8px' }}>
                            <span
                              style={{
                                background: badgeStyle.bg,
                                color: badgeStyle.text,
                                border: `1px solid ${badgeStyle.border}`,
                                padding: '4px 10px',
                                borderRadius: '999px',
                                fontSize: '12px',
                                fontWeight: 700,
                                display: 'inline-block',
                              }}
                            >
                              {match.urgency_label} (Urgency Score: {match.urgency_score})
                            </span>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
                            AI Compatibility Score
                          </div>
                          <div style={{ fontSize: '28px', fontWeight: 800, color: '#0F766E' }}>
                            {match.ai_compatibility_score}%
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                          gap: '12px',
                          background: '#F8FAFC',
                          padding: '12px',
                          borderRadius: '8px',
                          marginTop: '14px',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '11px', color: '#64748B' }}>HLA Mismatch</div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{match.clinical_deltas?.hla_mismatch}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: '#64748B' }}>Age Difference</div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{match.clinical_deltas?.age_diff_years} yrs</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: '#64748B' }}>BMI Variance</div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{match.clinical_deltas?.bmi_diff_pct}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: '#64748B' }}>Cold Ischemia</div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{match.clinical_deltas?.cold_ischemia_hours} hrs</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: '#64748B' }}>Wait Queue Time</div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{match.clinical_deltas?.waiting_days} days</div>
                        </div>
                      </div>

                      <div style={{ marginTop: '12px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#0F766E', marginBottom: '4px' }}>
                          Explainable AI - Why Matched:
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '20px', color: '#334155', fontSize: '13px', lineHeight: '1.6' }}>
                          {(match.why_matched || []).map((reason, i) => (
                            <li key={i}>{reason}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  );
                })}
              </div>

              {(result.filtered_out_by_hard_rules || []).length > 0 && (
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#E11D48', marginBottom: '10px' }}>
                    Candidates Blocked by Stage-1 Deterministic Biological Safety Gate ({result.rejected_candidates_count})
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {result.filtered_out_by_hard_rules.map((rej) => (
                      <div
                        key={rej.patient_id}
                        style={{
                          background: '#FFF1F2',
                          border: '1px solid #FECDD3',
                          borderRadius: '8px',
                          padding: '12px 16px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                        }}
                      >
                        <span style={{ fontWeight: 600, color: '#881337' }}>{rej.patient_name}</span>
                        <span style={{ fontSize: '13px', color: '#E11D48', fontWeight: 500 }}>{rej.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'intake' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
          <div style={cardBoxStyle}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, marginTop: 0, marginBottom: '14px', color: '#0F172A' }}>
              Register New Donor Organ (MySQL donors)
            </h2>
            <form onSubmit={handleCreateDonor} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Organ Type</label>
                  <select
                    value={newDonor.organType}
                    onChange={(e) => setNewDonor({ ...newDonor, organType: e.target.value })}
                    style={inputBoxStyle}
                  >
                    <option value="KIDNEY">KIDNEY</option>
                    <option value="LIVER">LIVER</option>
                    <option value="HEART">HEART</option>
                    <option value="LUNG">LUNG</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Blood Group</label>
                  <select
                    value={newDonor.bloodGroup}
                    onChange={(e) => setNewDonor({ ...newDonor, bloodGroup: e.target.value })}
                    style={inputBoxStyle}
                  >
                    {['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Age (Years)</label>
                  <input
                    type="number"
                    value={newDonor.age}
                    onChange={(e) => setNewDonor({ ...newDonor, age: e.target.value })}
                    style={inputBoxStyle}
                    required
                  />
                </div>
                <div>
                  <label style={labelStyle}>BMI (kg/m²)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newDonor.bmi}
                    onChange={(e) => setNewDonor({ ...newDonor, bmi: e.target.value })}
                    style={inputBoxStyle}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>HLA Antigen Phenotype (6 markers)</label>
                <input
                  type="text"
                  value={newDonor.hlaPhenotype}
                  onChange={(e) => setNewDonor({ ...newDonor, hlaPhenotype: e.target.value })}
                  style={inputBoxStyle}
                  required
                />
              </div>

              <button
                type="submit"
                style={{
                  padding: '10px',
                  background: '#0F766E',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  marginTop: '4px',
                }}
              >
                Save Donor to MySQL
              </button>
            </form>
          </div>

          <div style={cardBoxStyle}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, marginTop: 0, marginBottom: '14px', color: '#0F172A' }}>
              Add Recipient to Waiting Queue (MySQL patients)
            </h2>
            <form onSubmit={handleCreatePatient} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={labelStyle}>Patient Full Name & Hospital</label>
                <input
                  type="text"
                  placeholder="e.g. Debashis Roy (SSKM Hospital)"
                  value={newPatient.patientName}
                  onChange={(e) => setNewPatient({ ...newPatient, patientName: e.target.value })}
                  style={inputBoxStyle}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Needed Organ</label>
                  <select
                    value={newPatient.neededOrgan}
                    onChange={(e) => setNewPatient({ ...newPatient, neededOrgan: e.target.value })}
                    style={inputBoxStyle}
                  >
                    <option value="KIDNEY">KIDNEY</option>
                    <option value="LIVER">LIVER</option>
                    <option value="HEART">HEART</option>
                    <option value="LUNG">LUNG</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Blood Group</label>
                  <select
                    value={newPatient.bloodGroup}
                    onChange={(e) => setNewPatient({ ...newPatient, bloodGroup: e.target.value })}
                    style={inputBoxStyle}
                  >
                    {['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Lab Severity (0-100)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={newPatient.labSeverityScore}
                    onChange={(e) => setNewPatient({ ...newPatient, labSeverityScore: e.target.value })}
                    style={inputBoxStyle}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Age</label>
                  <input
                    type="number"
                    value={newPatient.age}
                    onChange={(e) => setNewPatient({ ...newPatient, age: e.target.value })}
                    style={inputBoxStyle}
                    required
                  />
                </div>
                <div>
                  <label style={labelStyle}>BMI</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newPatient.bmi}
                    onChange={(e) => setNewPatient({ ...newPatient, bmi: e.target.value })}
                    style={inputBoxStyle}
                    required
                  />
                </div>
                <div>
                  <label style={labelStyle}>HLA Phenotype</label>
                  <input
                    type="text"
                    value={newPatient.hlaPhenotype}
                    onChange={(e) => setNewPatient({ ...newPatient, hlaPhenotype: e.target.value })}
                    style={inputBoxStyle}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px', fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={newPatient.inIcu}
                    onChange={(e) => setNewPatient({ ...newPatient, inIcu: e.target.checked })}
                  />
                  Admitted in ICU (+15 Urgency)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={newPatient.onVentilator}
                    onChange={(e) => setNewPatient({ ...newPatient, onVentilator: e.target.checked })}
                  />
                  On Ventilator Support (+15 Urgency)
                </label>
              </div>

              <button
                type="submit"
                style={{
                  padding: '10px',
                  background: '#0F172A',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  marginTop: '4px',
                }}
              >
                Add Patient to MySQL Queue
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'ledger' && (
        <div style={cardBoxStyle}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, marginTop: 0, marginBottom: '12px', color: '#0F172A' }}>
            Immutable AI Allocation Audit Trail (MySQL match_records table)
          </h2>
          {auditHistory.length === 0 ? (
            <p style={{ color: '#64748B', fontSize: '13px' }}>
              Run an AI Allocation in Tab 1 first to view persisted match_records rows from MySQL.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', textAlign: 'left', borderBottom: '2px solid #E2E8F0' }}>
                    <th style={{ padding: '10px' }}>Record ID</th>
                    <th style={{ padding: '10px' }}>Rank</th>
                    <th style={{ padding: '10px' }}>Patient ID</th>
                    <th style={{ padding: '10px' }}>AI Score</th>
                    <th style={{ padding: '10px' }}>Urgency</th>
                    <th style={{ padding: '10px' }}>Status</th>
                    <th style={{ padding: '10px' }}>Persisted Justification</th>
                  </tr>
                </thead>
                <tbody>
                  {auditHistory.map((row) => (
                    <tr key={row.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '10px', fontWeight: 600 }}>#{row.id}</td>
                      <td style={{ padding: '10px', fontWeight: 700, color: '#0F766E' }}>Rank #{row.allocationRank}</td>
                      <td style={{ padding: '10px' }}>Patient #{row.patientId}</td>
                      <td style={{ padding: '10px', fontWeight: 700 }}>{row.aiCompatibilityScore}%</td>
                      <td style={{ padding: '10px' }}>{row.urgencyScore}</td>
                      <td style={{ padding: '10px' }}>
                        <span style={{ background: '#CCFBF1', color: '#0F766E', padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 700 }}>
                          {row.matchStatus}
                        </span>
                      </td>
                      <td style={{ padding: '10px', color: '#475569', fontSize: '12px' }}>{row.matchJustification}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}