// Medical Records Page JavaScript
const API_BASE_URL = 'http://localhost:3000';
let currentUser = null;
let allRecords = [];
let doctorsMap = {};

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', initMedicalRecords);

async function initMedicalRecords() {
    currentUser = getCurrentUser();

    if (!currentUser || currentUser.role !== 'patient') {
        window.location.href = '../Authentication/login.html';
        return;
    }

    displayUserInfo();
    initEventListeners();
    await loadPatientInfo();
    await loadMedicalRecords();
}

// ==================== AUTHENTICATION ====================
function getCurrentUser() {
    const userStr = sessionStorage.getItem('currentUser') || localStorage.getItem('currentUser');
    if (!userStr) return null;
    try {
        return JSON.parse(userStr);
    } catch {
        return null;
    }
}

function displayUserInfo() {
    const userName = document.getElementById('userName');
    const userAvatar = document.getElementById('userAvatar');

    const fullName = `${currentUser.firstName} ${currentUser.lastName}`;
    const initials = `${currentUser.firstName[0]}${currentUser.lastName[0]}`.toUpperCase();

    if (userName) userName.textContent = fullName;
    if (userAvatar) userAvatar.textContent = initials;
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('currentUser');
        localStorage.removeItem('currentUser');
        window.location.href = '../Authentication/login.html';
    }
}

// ==================== EVENT LISTENERS ====================
function initEventListeners() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }

    // Filter
    const filterType = document.getElementById('filterType');
    if (filterType) {
        filterType.addEventListener('change', filterRecords);
    }

    // Modal close handlers
    const recordModal = document.getElementById('recordModal');
    const closeRecordModal = document.getElementById('closeRecordModal');
    const modalCloseBtn = recordModal?.querySelector('.modal-close');

    if (closeRecordModal) {
        closeRecordModal.addEventListener('click', () => recordModal.classList.remove('active'));
    }
    if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', () => recordModal.classList.remove('active'));
    }
    if (recordModal) {
        recordModal.addEventListener('click', (e) => {
            if (e.target === recordModal) recordModal.classList.remove('active');
        });
    }
}

// ==================== LOAD PATIENT INFO ====================
async function loadPatientInfo() {
    try {
        const response = await fetch(`${API_BASE_URL}/users/${currentUser.id}`);
        if (!response.ok) throw new Error('Failed to load patient info');

        const patient = await response.json();

        // Update patient info card
        document.getElementById('patientBloodType').textContent = patient.bloodType || '-';
        document.getElementById('patientGender').textContent = patient.gender || '-';
        document.getElementById('patientAllergies').textContent = patient.allergies || 'None';

        // Calculate age
        if (patient.dateOfBirth) {
            const birthDate = new Date(patient.dateOfBirth);
            const today = new Date();
            let age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                age--;
            }
            document.getElementById('patientAge').textContent = `${age} years`;
        }
    } catch (error) {
        console.error('Error loading patient info:', error);
    }
}

// ==================== LOAD MEDICAL RECORDS ====================
async function loadMedicalRecords() {
    const container = document.getElementById('recordsList');
    if (!container) return;

    container.innerHTML = '<div class="loading" style="text-align: center; padding: 40px;"><i class="fas fa-spinner fa-spin"></i> Loading records...</div>';

    try {
        // Load records
        const records = await fetch(
            `${API_BASE_URL}/medicalRecords?patientId=${currentUser.id}&_sort=date&_order=desc`
        ).then(res => res.json());

        allRecords = records;

        // Load doctors
        const doctorIds = [...new Set(records.map(rec => rec.doctorId))];
        if (doctorIds.length > 0) {
            const doctors = await Promise.all(
                doctorIds.map(id => fetch(`${API_BASE_URL}/users/${id}`).then(res => res.json()))
            );
            doctorsMap = Object.fromEntries(doctors.map(d => [d.id, d]));
        }

        // Update statistics
        updateStatistics(records);

        // Render records
        renderRecords(records);
    } catch (error) {
        console.error('Error loading medical records:', error);
        container.innerHTML = '<p class="text-danger" style="text-align: center;">Failed to load medical records</p>';
    }
}

function updateStatistics(records) {
    document.getElementById('totalRecords').textContent = records.length;

    const uniqueDoctors = [...new Set(records.map(rec => rec.doctorId))];
    document.getElementById('totalDoctors').textContent = uniqueDoctors.length;

    if (records.length > 0) {
        const lastVisit = new Date(records[0].date);
        document.getElementById('lastVisit').textContent = lastVisit.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }
}

function renderRecords(records) {
    const container = document.getElementById('recordsList');
    if (!container) return;

    if (records.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="text-align: center; padding: 60px;">
                <i class="fas fa-file-medical" style="font-size: 4rem; color: var(--text-muted); margin-bottom: 20px;"></i>
                <h3>No Medical Records</h3>
                <p style="color: var(--text-muted);">Your medical history will appear here after your appointments.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = records.map(record => {
        const doctor = doctorsMap[record.doctorId];
        const recordDate = new Date(record.date);
        const formattedDate = recordDate.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        const typeColors = {
            'Checkup': 'var(--success-color)',
            'Consultation': 'var(--primary-color)',
            'Follow-up': 'var(--info-color)',
            'Emergency': 'var(--danger-color)',
            'Vaccination': 'var(--warning-color)'
        };

        return `
            <div class="record-item" style="display: flex; padding: 20px; border: 1px solid var(--border-color); border-radius: 10px; margin-bottom: 15px; background: white; cursor: pointer;" onclick="viewRecordDetails('${record.id}')">
                <div class="record-type-badge" style="width: 8px; border-radius: 4px; margin-right: 20px; background: ${typeColors[record.type] || 'var(--primary-color)'}"></div>
                <div class="record-date-box" style="text-align: center; padding: 10px 15px; background: var(--bg-secondary); border-radius: 8px; margin-right: 20px; min-width: 70px;">
                    <div style="font-size: 1.5rem; font-weight: bold; color: var(--primary-color);">${recordDate.getDate()}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${recordDate.toLocaleDateString('en-US', { month: 'short' })}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${recordDate.getFullYear()}</div>
                </div>
                <div class="record-details" style="flex: 1;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
                        <div>
                            <h3 style="margin: 0 0 5px 0;">${record.type}</h3>
                            <p style="margin: 0; color: var(--text-secondary);">
                                <i class="fas fa-user-md"></i> Dr. ${doctor?.firstName || ''} ${doctor?.lastName || ''} 
                                ${doctor?.specialty ? `- ${doctor.specialty}` : ''}
                            </p>
                        </div>
                        <span class="badge" style="background: ${typeColors[record.type] || 'var(--primary-color)'}; color: white;">${record.type}</span>
                    </div>
                    <div style="margin-top: 10px;">
                        <p style="margin: 0 0 5px 0;"><strong>Diagnosis:</strong> ${record.diagnosis}</p>
                        <p style="margin: 0; color: var(--text-muted); font-size: 0.875rem;">${record.symptoms || 'No symptoms recorded'}</p>
                    </div>
                </div>
                <div class="record-action" style="display: flex; align-items: center; padding-left: 20px;">
                    <i class="fas fa-chevron-right" style="color: var(--text-muted);"></i>
                </div>
            </div>
        `;
    }).join('');
}

function filterRecords() {
    const filterType = document.getElementById('filterType')?.value;

    if (!filterType) {
        renderRecords(allRecords);
    } else {
        const filtered = allRecords.filter(rec => rec.type === filterType);
        renderRecords(filtered);
    }
}

// ==================== VIEW RECORD DETAILS ====================
function viewRecordDetails(recordId) {
    const record = allRecords.find(r => r.id === recordId);
    if (!record) return;

    const doctor = doctorsMap[record.doctorId];
    const recordDate = new Date(record.date);
    const formattedDate = recordDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    const modalBody = document.getElementById('recordModalBody');
    modalBody.innerHTML = `
        <div class="record-detail-section" style="margin-bottom: 20px;">
            <h4 style="color: var(--primary-color); margin-bottom: 10px;">
                <i class="fas fa-calendar-alt"></i> Visit Information
            </h4>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                <div>
                    <p style="color: var(--text-muted); font-size: 0.875rem; margin: 0;">Date</p>
                    <p style="font-weight: 500; margin: 5px 0 0 0;">${formattedDate}</p>
                </div>
                <div>
                    <p style="color: var(--text-muted); font-size: 0.875rem; margin: 0;">Type</p>
                    <p style="font-weight: 500; margin: 5px 0 0 0;">${record.type}</p>
                </div>
                <div>
                    <p style="color: var(--text-muted); font-size: 0.875rem; margin: 0;">Doctor</p>
                    <p style="font-weight: 500; margin: 5px 0 0 0;">Dr. ${doctor?.firstName || ''} ${doctor?.lastName || ''}</p>
                </div>
                <div>
                    <p style="color: var(--text-muted); font-size: 0.875rem; margin: 0;">Specialty</p>
                    <p style="font-weight: 500; margin: 5px 0 0 0;">${doctor?.specialty || 'N/A'}</p>
                </div>
            </div>
        </div>

        ${record.vitals ? `
        <div class="record-detail-section" style="margin-bottom: 20px;">
            <h4 style="color: var(--primary-color); margin-bottom: 10px;">
                <i class="fas fa-heartbeat"></i> Vitals
            </h4>
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px;">
                <div style="text-align: center; padding: 15px; background: var(--bg-secondary); border-radius: 8px;">
                    <i class="fas fa-heart" style="color: var(--danger-color); font-size: 1.5rem;"></i>
                    <p style="margin: 10px 0 5px 0; font-weight: bold;">${record.vitals.bloodPressure || 'N/A'}</p>
                    <p style="margin: 0; font-size: 0.75rem; color: var(--text-muted);">Blood Pressure</p>
                </div>
                <div style="text-align: center; padding: 15px; background: var(--bg-secondary); border-radius: 8px;">
                    <i class="fas fa-heartbeat" style="color: var(--primary-color); font-size: 1.5rem;"></i>
                    <p style="margin: 10px 0 5px 0; font-weight: bold;">${record.vitals.heartRate || 'N/A'} bpm</p>
                    <p style="margin: 0; font-size: 0.75rem; color: var(--text-muted);">Heart Rate</p>
                </div>
                <div style="text-align: center; padding: 15px; background: var(--bg-secondary); border-radius: 8px;">
                    <i class="fas fa-thermometer-half" style="color: var(--warning-color); font-size: 1.5rem;"></i>
                    <p style="margin: 10px 0 5px 0; font-weight: bold;">${record.vitals.temperature || 'N/A'}°C</p>
                    <p style="margin: 0; font-size: 0.75rem; color: var(--text-muted);">Temperature</p>
                </div>
                <div style="text-align: center; padding: 15px; background: var(--bg-secondary); border-radius: 8px;">
                    <i class="fas fa-weight" style="color: var(--info-color); font-size: 1.5rem;"></i>
                    <p style="margin: 10px 0 5px 0; font-weight: bold;">${record.vitals.weight || 'N/A'} kg</p>
                    <p style="margin: 0; font-size: 0.75rem; color: var(--text-muted);">Weight</p>
                </div>
            </div>
        </div>
        ` : ''}

        <div class="record-detail-section" style="margin-bottom: 20px;">
            <h4 style="color: var(--primary-color); margin-bottom: 10px;">
                <i class="fas fa-stethoscope"></i> Diagnosis & Treatment
            </h4>
            <div style="background: var(--bg-secondary); padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                <p style="color: var(--text-muted); font-size: 0.875rem; margin: 0;">Symptoms</p>
                <p style="margin: 5px 0 0 0;">${record.symptoms || 'No symptoms recorded'}</p>
            </div>
            <div style="background: var(--bg-secondary); padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                <p style="color: var(--text-muted); font-size: 0.875rem; margin: 0;">Diagnosis</p>
                <p style="margin: 5px 0 0 0; font-weight: 500;">${record.diagnosis}</p>
            </div>
            <div style="background: var(--bg-secondary); padding: 15px; border-radius: 8px;">
                <p style="color: var(--text-muted); font-size: 0.875rem; margin: 0;">Treatment</p>
                <p style="margin: 5px 0 0 0;">${record.treatment || 'No treatment recorded'}</p>
            </div>
        </div>

        ${record.notes ? `
        <div class="record-detail-section">
            <h4 style="color: var(--primary-color); margin-bottom: 10px;">
                <i class="fas fa-sticky-note"></i> Doctor's Notes
            </h4>
            <p style="background: var(--bg-secondary); padding: 15px; border-radius: 8px; margin: 0; font-style: italic;">
                "${record.notes}"
            </p>
        </div>
        ` : ''}
    `;

    document.getElementById('recordModal').classList.add('active');
}
