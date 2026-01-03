
let currentUser = null;
let currentAppointment = null;

document.addEventListener('DOMContentLoaded', function () {
    currentUser = DB.getCurrentUser();
    if (!currentUser || currentUser.role !== 'doctor') {
        window.location.href = '../../index.html';
        return;
    }

    initializeDashboard();
});

function initializeDashboard() {
    document.getElementById('userName').textContent = `Dr. ${currentUser.name}`;
    document.getElementById('welcomeMessage').textContent = `Welcome, Dr. ${currentUser.name}!`;

    setupEventListeners();
    loadAppointments();
}

function setupEventListeners() {
    document.getElementById('logoutBtn').addEventListener('click', function () {
        DB.logout();
        Toast.success('Logged out successfully!');
        setTimeout(() => window.location.href = '../../index.html', 1000);
    });

    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', function () {
            const tabName = this.getAttribute('data-tab');
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            document.getElementById(tabName).classList.add('active');

            if (tabName === 'appointments') loadAppointments();
            else if (tabName === 'patients') loadPatients();
        });
    });

    document.getElementById('closeModalBtn').addEventListener('click', closeModal);
    document.getElementById('savePrescriptionBtn').addEventListener('click', savePrescription);
}

async function loadAppointments() {
    const appointments = await DB.getAppointments();
    const doctorAppointments = appointments.filter(a => a.doctorId === currentUser.id);
    const list = document.getElementById('appointmentsList');

    if (doctorAppointments.length === 0) {
        list.innerHTML = '<div class="empty-state">No appointments scheduled.</div>';
        return;
    }

    doctorAppointments.sort((a, b) => new Date(a.date) - new Date(b.date));
    list.innerHTML = doctorAppointments.map(apt => `
        <li class="appointment-item">
            <h3>${apt.patientName}</h3>
            <p><strong>Date:</strong> ${apt.date} at ${apt.time}</p>
            <p><strong>Reason:</strong> ${apt.reason}</p>
            <span class="status-badge status-${apt.status}">${apt.status.toUpperCase()}</span>
            ${apt.status === 'pending' ? `<button class="btn btn-success" onclick="confirmAppointment('${apt.id}')">Confirm</button>` : ''}
            ${apt.status === 'confirmed' ? `<button class="btn btn-complete" onclick="completeAppointment('${apt.id}')">Complete & Add Record</button>` : ''}
        </li>
    `).join('');
}

window.confirmAppointment = async function (appointmentId) {
    await DB.updateAppointment(appointmentId, { status: 'confirmed' });
    Toast.success('Appointment confirmed successfully!');
    loadAppointments();
};

window.completeAppointment = async function (appointmentId) {
    const appointments = await DB.getAppointments();
    currentAppointment = appointments.find(a => a.id === appointmentId);
    if (currentAppointment) {
        document.getElementById('modalPatientName').value = currentAppointment.patientName;
        document.getElementById('diagnosis').value = '';
        document.getElementById('prescription').value = '';
        document.getElementById('notes').value = '';
        document.getElementById('prescriptionModal').classList.add('show');
    }
};

function closeModal() {
    document.getElementById('prescriptionModal').classList.remove('show');
    currentAppointment = null;
}

async function savePrescription() {
    const diagnosis = document.getElementById('diagnosis').value.trim();
    const prescription = document.getElementById('prescription').value.trim();
    const notes = document.getElementById('notes').value.trim();

    if (!diagnosis || !prescription) {
        Toast.error('Please fill in diagnosis and prescription');
        return;
    }


    await DB.addMedicalRecord({
        patientId: currentAppointment.patientId,
        patientName: currentAppointment.patientName,
        doctorId: currentUser.id,
        doctorName: currentUser.name,
        appointmentId: currentAppointment.id,
        date: currentAppointment.date,
        diagnosis: diagnosis,
        prescription: prescription,
        notes: notes
    });

    await DB.updateAppointment(currentAppointment.id, { status: 'completed' });

    document.getElementById('prescriptionModal').classList.remove('show');
    currentAppointment = null;

    Toast.success('Medical record saved successfully!');

    setTimeout(() => loadAppointments(), 500);

}

async function loadPatients() {
    const [records, appointments, users] = await Promise.all([
        DB.getMedicalRecords(),
        DB.getAppointments(),
        DB.getUsers()
    ]);

    const doctorAppointments = appointments.filter(a => a.doctorId === currentUser.id);
    const patientIds = [...new Set(doctorAppointments.map(a => a.patientId))];
    const list = document.getElementById('patientsList');

    if (patientIds.length === 0) {
        list.innerHTML = '<div class="empty-state">No patients yet.</div>';
        return;
    }

    list.innerHTML = patientIds.map(patientId => {
        const patient = users.find(u => u.id === patientId);
        if (!patient) return '';
        const patientRecords = records.filter(r => r.patientId === patientId && r.doctorId === currentUser.id);
        const patientAppts = doctorAppointments.filter(a => a.patientId === patientId);
        return `
            <li class="patient-item">
                <h3>${patient.name}</h3>
                <p><strong>Email:</strong> ${patient.email}</p>
                <p><strong>Phone:</strong> ${patient.phone || 'Not provided'}</p>
                <p><strong>Total Appointments:</strong> ${patientAppts.length}</p>
                <p><strong>Medical Records:</strong> ${patientRecords.length}</p>
            </li>
        `;
    }).join('');
}
