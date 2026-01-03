
let currentUser = null;

document.addEventListener('DOMContentLoaded', function () {
    currentUser = DB.getCurrentUser();
    if (!currentUser || currentUser.role !== 'admin') {
        window.location.href = '../../index.html';
        return;
    }

    initializeDashboard();
});

function initializeDashboard() {
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('welcomeMessage').textContent = `Welcome, ${currentUser.name}!`;

    setupEventListeners();
    updateStats();
    loadDoctors();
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

            if (tabName === 'doctors') loadDoctors();
            else if (tabName === 'patients') loadPatients();
            else if (tabName === 'reports') loadReports();
        });
    });
}

async function updateStats() {
    const users = await DB.getUsers();
    const doctors = users.filter(u => u.role === 'doctor');
    const patients = users.filter(u => u.role === 'patient');
    const pending = doctors.filter(d => !d.approved);

    document.getElementById('totalUsers').textContent = users.length;
    document.getElementById('totalDoctors').textContent = doctors.length;
    document.getElementById('totalPatients').textContent = patients.length;
    document.getElementById('pendingApprovals').textContent = pending.length;
}

async function loadDoctors() {
    const users = await DB.getUsers();
    const doctors = users.filter(u => u.role === 'doctor');
    const list = document.getElementById('doctorsList');

    if (doctors.length === 0) {
        list.innerHTML = '<div class="empty-state">No doctor accounts found.</div>';
        return;
    }

    doctors.sort((a, b) => (a.approved === b.approved) ? 0 : a.approved ? 1 : -1);
    list.innerHTML = doctors.map(doctor => `
        <li class="user-item">
            <div class="user-info">
                <h3>${doctor.name}
                    <span class="status-badge ${doctor.approved ? 'status-approved' : 'status-pending'}">
                        ${doctor.approved ? 'APPROVED' : 'PENDING'}
                    </span>
                </h3>
                <p><strong>Email:</strong> ${doctor.email}</p>
                <p><strong>Specialty:</strong> ${doctor.specialty || 'Not specified'}</p>
                <p><strong>Registered:</strong> ${new Date(doctor.createdAt).toLocaleDateString()}</p>
            </div>
            <div class="user-actions">
                ${!doctor.approved ? `<button class="btn btn-success" onclick="approveDoctor('${doctor.id}')">Approve</button>` : ''}
                <button class="btn btn-delete" onclick="deleteUser('${doctor.id}')">Delete</button>
            </div>
        </li>
    `).join('');
}

window.approveDoctor = async function (doctorId) {
    await DB.updateUser(doctorId, { approved: true });
    Toast.success('Doctor approved successfully!');
    setTimeout(() => {
        loadDoctors();
        updateStats();
    }, 300);
};

window.deleteUser = async function (userId) {
    if (!confirm('Are you sure you want to delete this user?')) return;
    await DB.deleteUser(userId);
    Toast.success('User deleted successfully!');
    setTimeout(() => {
        loadDoctors();
        loadPatients();
        updateStats();
    }, 300);

};

async function loadPatients() {
    const users = await DB.getUsers();
    const patients = users.filter(u => u.role === 'patient');
    const list = document.getElementById('patientsList');

    if (patients.length === 0) {
        list.innerHTML = '<div class="empty-state">No patient accounts found.</div>';
        return;
    }

    patients.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    list.innerHTML = patients.map(patient => `
        <li class="user-item">
            <div class="user-info">
                <h3>${patient.name}</h3>
                <p><strong>Email:</strong> ${patient.email}</p>
                <p><strong>Phone:</strong> ${patient.phone || 'Not provided'}</p>
                <p><strong>Registered:</strong> ${new Date(patient.createdAt).toLocaleDateString()}</p>
            </div>
            <div class="user-actions">
                <button class="btn btn-delete" onclick="deleteUser('${patient.id}')">Delete</button>
            </div>
        </li>
    `).join('');
}

async function loadReports() {
    const appointments = await DB.getAppointments();
    const list = document.getElementById('appointmentsList');

    if (appointments.length === 0) {
        list.innerHTML = '<div class="empty-state">No appointments found.</div>';
        return;
    }

    appointments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    list.innerHTML = appointments.map(apt => `
        <li class="appointment-item">
            <h3>Appointment #${apt.id}</h3>
            <p><strong>Patient:</strong> ${apt.patientName}</p>
            <p><strong>Doctor:</strong> Dr. ${apt.doctorName} (${apt.doctorSpecialty})</p>
            <p><strong>Date:</strong> ${apt.date} at ${apt.time}</p>
            <p><strong>Reason:</strong> ${apt.reason}</p>
            <p><strong>Status:</strong> <span class="status-badge status-${apt.status}">${apt.status.toUpperCase()}</span></p>
        </li>
    `).join('');
}
