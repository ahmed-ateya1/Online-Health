// Patient Dashboard JavaScript

let currentUser = null;

document.addEventListener('DOMContentLoaded', function () {
    currentUser = DB.getCurrentUser();
    if (!currentUser || currentUser.role !== 'patient') {
        window.location.href = '../../index.html';
        return;
    }

    initializeDashboard();
});

function initializeDashboard() {
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('welcomeMessage').textContent = `Welcome, ${currentUser.name}!`;

    setupEventListeners();
    loadProfile();
    setMinDate();
}

function setupEventListeners() {
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', function () {
        DB.logout();
        Toast.success('Logged out successfully!');
        setTimeout(() => window.location.href = '../../index.html', 1000);
    });

    // Tabs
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
            else if (tabName === 'records') loadMedicalRecords();
            else if (tabName === 'book') loadDoctors();
        });
    });

    // Update Profile
    document.getElementById('updateProfileBtn').addEventListener('click', updateProfile);

    // Book Appointment
    document.getElementById('bookAppointmentBtn').addEventListener('click', bookAppointment);
}

function loadProfile() {
    document.getElementById('profileName').value = currentUser.name;
    document.getElementById('profileEmail').value = currentUser.email;
    document.getElementById('profilePhone').value = currentUser.phone || '';
    document.getElementById('profileAddress').value = currentUser.address || '';
}

async function updateProfile() {
    const name = document.getElementById('profileName').value.trim();
    const phone = document.getElementById('profilePhone').value.trim();
    const address = document.getElementById('profileAddress').value.trim();

    if (!name) {
        Toast.error('Name is required');
        return;
    }

    const updatedUser = await DB.updateUser(currentUser.id, { name, phone, address });
    currentUser = updatedUser;
    DB.setCurrentUser(updatedUser);

    document.getElementById('userName').textContent = name;
    document.getElementById('welcomeMessage').textContent = `Welcome, ${name}!`;
    Toast.success('Profile updated successfully!');
}

async function loadDoctors() {
    const doctors = await DB.getDoctors();
    const select = document.getElementById('doctorSelect');
    select.innerHTML = '<option value="">Choose a doctor...</option>';
    doctors.forEach(doctor => {
        const option = document.createElement('option');
        option.value = doctor.id;
        option.textContent = `Dr. ${doctor.name} - ${doctor.specialty}`;
        select.appendChild(option);
    });
}

function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('appointmentDate').setAttribute('min', today);
}

async function bookAppointment() {
    const doctorId = document.getElementById('doctorSelect').value;
    const date = document.getElementById('appointmentDate').value;
    const time = document.getElementById('appointmentTime').value;
    const reason = document.getElementById('appointmentReason').value.trim();

    if (!doctorId || !date || !time || !reason) {
        Toast.error('Please fill in all fields');
        return;
    }

    const users = await DB.getUsers();
    const doctor = users.find(u => u.id === doctorId);

    await DB.addAppointment({
        patientId: currentUser.id,
        patientName: currentUser.name,
        doctorId: doctorId,
        doctorName: doctor.name,
        doctorSpecialty: doctor.specialty,
        date: date,
        time: time,
        reason: reason,
        status: 'pending'
    });

    Toast.success('Appointment booked successfully!');

    // Reset form
    document.getElementById('doctorSelect').value = '';
    document.getElementById('appointmentDate').value = '';
    document.getElementById('appointmentTime').value = '';
    document.getElementById('appointmentReason').value = '';
}

async function loadAppointments() {
    const appointments = await DB.getAppointments();
    const patientAppointments = appointments.filter(a => a.patientId === currentUser.id);
    const list = document.getElementById('appointmentsList');

    if (patientAppointments.length === 0) {
        list.innerHTML = '<div class="empty-state">No appointments found. Book your first appointment!</div>';
        return;
    }

    patientAppointments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    list.innerHTML = patientAppointments.map(apt => `
        <li class="appointment-item">
            <h3>Dr. ${apt.doctorName}</h3>
            <p><strong>Specialty:</strong> ${apt.doctorSpecialty}</p>
            <p><strong>Date:</strong> ${apt.date} at ${apt.time}</p>
            <p><strong>Reason:</strong> ${apt.reason}</p>
            <span class="status-badge status-${apt.status}">${apt.status.toUpperCase()}</span>
        </li>
    `).join('');
}

async function loadMedicalRecords() {
    const records = await DB.getMedicalRecords();
    const patientRecords = records.filter(r => r.patientId === currentUser.id);
    const list = document.getElementById('recordsList');

    if (patientRecords.length === 0) {
        list.innerHTML = '<div class="empty-state">No medical records found.</div>';
        return;
    }

    patientRecords.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    list.innerHTML = patientRecords.map(record => `
        <li class="record-item">
            <h3>Visit on ${record.date}</h3>
            <p><strong>Doctor:</strong> Dr. ${record.doctorName}</p>
            <p><strong>Diagnosis:</strong> ${record.diagnosis}</p>
            <p><strong>Prescription:</strong> ${record.prescription}</p>
            <p><strong>Notes:</strong> ${record.notes || 'No notes'}</p>
        </li>
    `).join('');
}
