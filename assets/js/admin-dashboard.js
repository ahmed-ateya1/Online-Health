
let currentUser = null;
let doctorSearchTerm = '';
let patientSearchTerm = '';
let doctorCurrentPage = 1;
let patientCurrentPage = 1;
const ITEMS_PER_PAGE = 5;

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

    // Search event listeners
    document.getElementById('doctorSearch').addEventListener('input', function (e) {
        doctorSearchTerm = e.target.value.toLowerCase();
        doctorCurrentPage = 1;
        loadDoctors();
    });

    document.getElementById('patientSearch').addEventListener('input', function (e) {
        patientSearchTerm = e.target.value.toLowerCase();
        patientCurrentPage = 1;
        loadPatients();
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
    let doctors = users.filter(u => u.role === 'doctor');
    const list = document.getElementById('doctorsList');
    const paginationEl = document.getElementById('doctorsPagination');

    // Apply search filter
    if (doctorSearchTerm) {
        doctors = doctors.filter(d =>
            d.name.toLowerCase().includes(doctorSearchTerm) ||
            d.email.toLowerCase().includes(doctorSearchTerm) ||
            (d.specialty && d.specialty.toLowerCase().includes(doctorSearchTerm))
        );
    }

    if (doctors.length === 0) {
        list.innerHTML = '<div class="empty-state">No doctor accounts found.</div>';
        paginationEl.innerHTML = '';
        return;
    }

    doctors.sort((a, b) => (a.approved === b.approved) ? 0 : a.approved ? 1 : -1);

    // Pagination
    const totalPages = Math.ceil(doctors.length / ITEMS_PER_PAGE);
    const startIndex = (doctorCurrentPage - 1) * ITEMS_PER_PAGE;
    const paginatedDoctors = doctors.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    list.innerHTML = paginatedDoctors.map(doctor => `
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

    // Render pagination
    renderPagination(paginationEl, totalPages, doctorCurrentPage, (page) => {
        doctorCurrentPage = page;
        loadDoctors();
    });
}

function renderPagination(container, totalPages, currentPage, onPageChange) {
    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = '<div class="pagination-controls">';

    // Previous button
    html += `<button class="pagination-btn ${currentPage === 1 ? 'disabled' : ''}" 
             ${currentPage === 1 ? 'disabled' : ''} data-page="${currentPage - 1}">❮ Prev</button>`;

    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            html += `<button class="pagination-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
        } else if (i === currentPage - 2 || i === currentPage + 2) {
            html += '<span class="pagination-ellipsis">...</span>';
        }
    }

    // Next button
    html += `<button class="pagination-btn ${currentPage === totalPages ? 'disabled' : ''}" 
             ${currentPage === totalPages ? 'disabled' : ''} data-page="${currentPage + 1}">Next ❯</button>`;

    html += '</div>';
    container.innerHTML = html;

    // Add click listeners
    container.querySelectorAll('.pagination-btn:not(.disabled)').forEach(btn => {
        btn.addEventListener('click', () => {
            const page = parseInt(btn.getAttribute('data-page'));
            onPageChange(page);
        });
    });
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

    // Check if the user being deleted is a doctor and notify affected patients
    const users = await DB.getUsers();
    const userToDelete = users.find(u => u.id === userId);

    if (userToDelete && userToDelete.role === 'doctor') {
        // Get all appointments with this doctor
        const appointments = await DB.getAppointments();
        const affectedAppointments = appointments.filter(a => a.doctorId === userId && a.status !== 'completed');

        // Get unique patient IDs
        const affectedPatientIds = [...new Set(affectedAppointments.map(a => a.patientId))];

        // Notify each affected patient
        for (const patientId of affectedPatientIds) {
            await DB.addNotification({
                userId: patientId,
                type: 'doctor_deleted',
                title: 'Doctor No Longer Available',
                message: `Dr. ${userToDelete.name} (${userToDelete.specialty || 'General'}) is no longer available in our system. Your pending appointments with this doctor have been cancelled. Please book a new appointment with another doctor.`,
                read: false
            });
        }

        // Cancel affected appointments
        for (const apt of affectedAppointments) {
            await DB.updateAppointment(apt.id, { status: 'cancelled' });
        }
    }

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
    let patients = users.filter(u => u.role === 'patient');
    const list = document.getElementById('patientsList');
    const paginationEl = document.getElementById('patientsPagination');

    // Apply search filter
    if (patientSearchTerm) {
        patients = patients.filter(p =>
            p.name.toLowerCase().includes(patientSearchTerm) ||
            p.email.toLowerCase().includes(patientSearchTerm) ||
            (p.phone && p.phone.toLowerCase().includes(patientSearchTerm))
        );
    }

    if (patients.length === 0) {
        list.innerHTML = '<div class="empty-state">No patient accounts found.</div>';
        paginationEl.innerHTML = '';
        return;
    }

    patients.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const totalPages = Math.ceil(patients.length / ITEMS_PER_PAGE);
    const startIndex = (patientCurrentPage - 1) * ITEMS_PER_PAGE;
    const paginatedPatients = patients.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    list.innerHTML = paginatedPatients.map(patient => `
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

    // Render pagination
    renderPagination(paginationEl, totalPages, patientCurrentPage, (page) => {
        patientCurrentPage = page;
        loadPatients();
    });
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
