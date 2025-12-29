// Prescriptions Page JavaScript
const API_BASE_URL = 'http://localhost:3000';
let currentUser = null;
let allPrescriptions = [];
let doctorsMap = {};

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', initPrescriptions);

async function initPrescriptions() {
    currentUser = getCurrentUser();

    if (!currentUser || currentUser.role !== 'patient') {
        window.location.href = '../Authentication/login.html';
        return;
    }

    displayUserInfo();
    initEventListeners();
    initTabs();
    await loadPrescriptions();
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
}

// ==================== TABS ====================
function initTabs() {
    const tabItems = document.querySelectorAll('.tab-item');
    const tabContents = document.querySelectorAll('.tab-content');

    tabItems.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.dataset.tab;

            tabItems.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            tab.classList.add('active');
            document.getElementById(targetTab)?.classList.add('active');
        });
    });
}

// ==================== LOAD PRESCRIPTIONS ====================
async function loadPrescriptions() {
    const activeContainer = document.getElementById('activePrescriptions');
    const pastContainer = document.getElementById('pastPrescriptions');

    if (activeContainer) {
        activeContainer.innerHTML = '<div class="loading" style="text-align: center; padding: 40px;"><i class="fas fa-spinner fa-spin"></i> Loading prescriptions...</div>';
    }

    try {
        // Load prescriptions
        const prescriptions = await fetch(
            `${API_BASE_URL}/prescriptions?patientId=${currentUser.id}&_sort=date&_order=desc`
        ).then(res => res.json());

        allPrescriptions = prescriptions;

        // Load doctors
        const doctorIds = [...new Set(prescriptions.map(pres => pres.doctorId))];
        if (doctorIds.length > 0) {
            const doctors = await Promise.all(
                doctorIds.map(id => fetch(`${API_BASE_URL}/users/${id}`).then(res => res.json()))
            );
            doctorsMap = Object.fromEntries(doctors.map(d => [d.id, d]));
        }

        // Categorize prescriptions
        const today = new Date().toISOString().split('T')[0];
        const activePrescriptions = prescriptions.filter(pres =>
            pres.status === 'active' && pres.expiryDate >= today
        );
        const pastPrescriptions = prescriptions.filter(pres =>
            pres.status !== 'active' || pres.expiryDate < today
        );

        renderPrescriptions('activePrescriptions', activePrescriptions, 'active');
        renderPrescriptions('pastPrescriptions', pastPrescriptions, 'past');
    } catch (error) {
        console.error('Error loading prescriptions:', error);
        if (activeContainer) {
            activeContainer.innerHTML = '<p class="text-danger" style="text-align: center;">Failed to load prescriptions</p>';
        }
    }
}

function renderPrescriptions(containerId, prescriptions, type) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (prescriptions.length === 0) {
        const messages = {
            active: 'No active prescriptions',
            past: 'No past prescriptions'
        };
        container.innerHTML = `
            <div class="empty-state" style="text-align: center; padding: 60px;">
                <i class="fas fa-prescription-bottle-alt" style="font-size: 4rem; color: var(--text-muted); margin-bottom: 20px;"></i>
                <h3>${messages[type]}</h3>
                <p style="color: var(--text-muted);">Your prescriptions will appear here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = prescriptions.map(prescription => {
        const doctor = doctorsMap[prescription.doctorId];
        const prescriptionDate = new Date(prescription.date);
        const expiryDate = new Date(prescription.expiryDate);
        const formattedDate = prescriptionDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const formattedExpiry = expiryDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        const today = new Date();
        const isExpired = expiryDate < today;
        const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

        const statusBadge = isExpired
            ? '<span class="badge badge-danger">Expired</span>'
            : prescription.status === 'active'
                ? '<span class="badge badge-success">Active</span>'
                : '<span class="badge badge-secondary">Completed</span>';

        const expiryWarning = !isExpired && daysUntilExpiry <= 7 && prescription.status === 'active'
            ? `<span class="badge badge-warning" style="margin-left: 5px;">Expires in ${daysUntilExpiry} days</span>`
            : '';

        return `
            <div class="prescription-card" style="border: 1px solid var(--border-color); border-radius: 12px; margin-bottom: 20px; background: white; overflow: hidden;">
                <div class="prescription-header" style="display: flex; justify-content: space-between; align-items: center; padding: 20px; background: var(--bg-secondary); border-bottom: 1px solid var(--border-color);">
                    <div>
                        <h3 style="margin: 0 0 5px 0;">
                            <i class="fas fa-prescription" style="color: var(--primary-color);"></i>
                            Prescription #${prescription.id.toUpperCase()}
                        </h3>
                        <p style="margin: 0; color: var(--text-secondary);">
                            <i class="fas fa-user-md"></i> Dr. ${doctor?.firstName || ''} ${doctor?.lastName || ''} 
                            ${doctor?.specialty ? `- ${doctor.specialty}` : ''}
                        </p>
                    </div>
                    <div style="text-align: right;">
                        ${statusBadge}${expiryWarning}
                    </div>
                </div>
                
                <div class="prescription-body" style="padding: 20px;">
                    <div class="prescription-dates" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid var(--border-color);">
                        <div>
                            <p style="color: var(--text-muted); font-size: 0.875rem; margin: 0;">Prescribed On</p>
                            <p style="font-weight: 500; margin: 5px 0 0 0;">${formattedDate}</p>
                        </div>
                        <div>
                            <p style="color: var(--text-muted); font-size: 0.875rem; margin: 0;">Valid Until</p>
                            <p style="font-weight: 500; margin: 5px 0 0 0; ${isExpired ? 'color: var(--danger-color);' : ''}">${formattedExpiry}</p>
                        </div>
                        <div>
                            <p style="color: var(--text-muted); font-size: 0.875rem; margin: 0;">Refills Remaining</p>
                            <p style="font-weight: 500; margin: 5px 0 0 0;">${prescription.refillsRemaining}</p>
                        </div>
                    </div>

                    <h4 style="margin: 0 0 15px 0; color: var(--primary-color);">
                        <i class="fas fa-pills"></i> Medications
                    </h4>
                    <div class="medications-list">
                        ${prescription.medications.map(med => `
                            <div class="medication-item" style="display: flex; align-items: flex-start; padding: 15px; background: var(--bg-secondary); border-radius: 8px; margin-bottom: 10px;">
                                <div class="medication-icon" style="width: 50px; height: 50px; background: var(--primary-color); color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 15px; flex-shrink: 0;">
                                    <i class="fas fa-capsules"></i>
                                </div>
                                <div class="medication-info" style="flex: 1;">
                                    <h5 style="margin: 0 0 5px 0; font-size: 1rem;">${med.name}</h5>
                                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; font-size: 0.875rem;">
                                        <div>
                                            <span style="color: var(--text-muted);">Dosage:</span>
                                            <span style="font-weight: 500;">${med.dosage}</span>
                                        </div>
                                        <div>
                                            <span style="color: var(--text-muted);">Frequency:</span>
                                            <span style="font-weight: 500;">${med.frequency}</span>
                                        </div>
                                        <div>
                                            <span style="color: var(--text-muted);">Duration:</span>
                                            <span style="font-weight: 500;">${med.duration}</span>
                                        </div>
                                    </div>
                                    ${med.instructions ? `
                                        <p style="margin: 10px 0 0 0; font-size: 0.875rem; color: var(--text-secondary);">
                                            <i class="fas fa-info-circle"></i> ${med.instructions}
                                        </p>
                                    ` : ''}
                                </div>
                            </div>
                        `).join('')}
                    </div>

                    ${prescription.notes ? `
                        <div class="prescription-notes" style="margin-top: 20px; padding: 15px; background: rgba(var(--primary-rgb), 0.1); border-radius: 8px; border-left: 4px solid var(--primary-color);">
                            <h5 style="margin: 0 0 10px 0; color: var(--primary-color);">
                                <i class="fas fa-sticky-note"></i> Doctor's Notes
                            </h5>
                            <p style="margin: 0; font-style: italic;">${prescription.notes}</p>
                        </div>
                    ` : ''}
                </div>

                <div class="prescription-footer" style="display: flex; justify-content: flex-end; gap: 10px; padding: 15px 20px; background: var(--bg-secondary); border-top: 1px solid var(--border-color);">
                    <button class="btn btn-outline btn-sm" onclick="printPrescription('${prescription.id}')">
                        <i class="fas fa-print"></i> Print
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="downloadPrescription('${prescription.id}')">
                        <i class="fas fa-download"></i> Download
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// ==================== PRINT & DOWNLOAD ====================
function printPrescription(prescriptionId) {
    const prescription = allPrescriptions.find(p => p.id === prescriptionId);
    if (!prescription) return;

    const doctor = doctorsMap[prescription.doctorId];
    const printWindow = window.open('', '_blank');

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Prescription - ${prescription.id}</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
                .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
                .header h1 { color: #2563eb; margin: 0; }
                .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
                .info-item label { color: #666; font-size: 0.875rem; }
                .info-item p { margin: 5px 0 0 0; font-weight: bold; }
                .medications { margin-bottom: 30px; }
                .medication { padding: 15px; background: #f5f5f5; border-radius: 8px; margin-bottom: 10px; }
                .medication h4 { margin: 0 0 10px 0; }
                .notes { padding: 15px; background: #e3f2fd; border-radius: 8px; }
                .footer { margin-top: 50px; text-align: center; color: #666; font-size: 0.875rem; }
                @media print { body { padding: 20px; } }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>HealthCare+</h1>
                <p>Medical Prescription</p>
            </div>
            
            <div class="info-grid">
                <div class="info-item">
                    <label>Patient Name</label>
                    <p>${currentUser.firstName} ${currentUser.lastName}</p>
                </div>
                <div class="info-item">
                    <label>Prescription ID</label>
                    <p>${prescription.id.toUpperCase()}</p>
                </div>
                <div class="info-item">
                    <label>Prescribing Doctor</label>
                    <p>Dr. ${doctor?.firstName || ''} ${doctor?.lastName || ''}</p>
                </div>
                <div class="info-item">
                    <label>Date</label>
                    <p>${new Date(prescription.date).toLocaleDateString()}</p>
                </div>
            </div>

            <div class="medications">
                <h3>Medications</h3>
                ${prescription.medications.map(med => `
                    <div class="medication">
                        <h4>${med.name} - ${med.dosage}</h4>
                        <p><strong>Frequency:</strong> ${med.frequency}</p>
                        <p><strong>Duration:</strong> ${med.duration}</p>
                        ${med.instructions ? `<p><strong>Instructions:</strong> ${med.instructions}</p>` : ''}
                    </div>
                `).join('')}
            </div>

            ${prescription.notes ? `
                <div class="notes">
                    <h4>Doctor's Notes</h4>
                    <p>${prescription.notes}</p>
                </div>
            ` : ''}

            <div class="footer">
                <p>Valid until: ${new Date(prescription.expiryDate).toLocaleDateString()}</p>
                <p>Refills remaining: ${prescription.refillsRemaining}</p>
            </div>
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.print();
}

function downloadPrescription(prescriptionId) {
    const prescription = allPrescriptions.find(p => p.id === prescriptionId);
    if (!prescription) return;

    const doctor = doctorsMap[prescription.doctorId];

    let content = `HEALTHCARE+ - MEDICAL PRESCRIPTION\n`;
    content += `${'='.repeat(50)}\n\n`;
    content += `Prescription ID: ${prescription.id.toUpperCase()}\n`;
    content += `Date: ${new Date(prescription.date).toLocaleDateString()}\n`;
    content += `Valid Until: ${new Date(prescription.expiryDate).toLocaleDateString()}\n\n`;
    content += `Patient: ${currentUser.firstName} ${currentUser.lastName}\n`;
    content += `Doctor: Dr. ${doctor?.firstName || ''} ${doctor?.lastName || ''}\n`;
    content += `Specialty: ${doctor?.specialty || 'N/A'}\n\n`;
    content += `${'='.repeat(50)}\n`;
    content += `MEDICATIONS\n`;
    content += `${'='.repeat(50)}\n\n`;

    prescription.medications.forEach((med, index) => {
        content += `${index + 1}. ${med.name}\n`;
        content += `   Dosage: ${med.dosage}\n`;
        content += `   Frequency: ${med.frequency}\n`;
        content += `   Duration: ${med.duration}\n`;
        if (med.instructions) {
            content += `   Instructions: ${med.instructions}\n`;
        }
        content += `\n`;
    });

    if (prescription.notes) {
        content += `${'='.repeat(50)}\n`;
        content += `DOCTOR'S NOTES\n`;
        content += `${'='.repeat(50)}\n\n`;
        content += `${prescription.notes}\n\n`;
    }

    content += `${'='.repeat(50)}\n`;
    content += `Refills Remaining: ${prescription.refillsRemaining}\n`;
    content += `${'='.repeat(50)}\n`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prescription_${prescription.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
