// Patient Dashboard JavaScript
const API_BASE_URL = 'http://localhost:3000';
let currentUser = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', initDashboard);

async function initDashboard() {
    currentUser = getCurrentUser();

    if (!currentUser || currentUser.role !== 'patient') {
        window.location.href = '../Authentication/login.html';
        return;
    }

    displayUserInfo();
    initEventListeners();

    await Promise.all([
        loadDashboardStats(),
        loadUpcomingAppointments(),
        loadRecentRecords()
    ]);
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
    const welcomeName = document.getElementById('welcomeName');

    const fullName = `${currentUser.firstName} ${currentUser.lastName}`;
    const initials = `${currentUser.firstName[0]}${currentUser.lastName[0]}`.toUpperCase();

    if (userName) userName.textContent = fullName;
    if (userAvatar) userAvatar.textContent = initials;
    if (welcomeName) welcomeName.textContent = currentUser.firstName;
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

    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('collapsed');
        });
    }
}

// ==================== DASHBOARD STATS ====================
async function loadDashboardStats() {
    try {
        const [appointments, records, prescriptions] = await Promise.all([
            fetch(`${API_BASE_URL}/appointments?patientId=${currentUser.id}`).then(res => res.json()),
            fetch(`${API_BASE_URL}/medicalRecords?patientId=${currentUser.id}`).then(res => res.json()),
            fetch(`${API_BASE_URL}/prescriptions?patientId=${currentUser.id}`).then(res => res.json())
        ]);

        const today = new Date().toISOString().split('T')[0];

        const upcomingCount = appointments.filter(apt =>
            apt.status === 'scheduled' && apt.date >= today
        ).length;

        const completedCount = appointments.filter(apt =>
            apt.status === 'completed'
        ).length;

        const recordsCount = records.length;

        const activePrescriptions = prescriptions.filter(pres =>
            pres.status === 'active'
        ).length;

        document.getElementById('upcomingCount').textContent = upcomingCount;
        document.getElementById('completedCount').textContent = completedCount;
        document.getElementById('recordsCount').textContent = recordsCount;
        document.getElementById('prescriptionsCount').textContent = activePrescriptions;

        // Update notification count
        const notificationCount = document.getElementById('notificationCount');
        if (notificationCount) {
            notificationCount.textContent = upcomingCount;
            notificationCount.style.display = upcomingCount > 0 ? 'flex' : 'none';
        }
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

// ==================== UPCOMING APPOINTMENTS ====================
async function loadUpcomingAppointments() {
    const container = document.getElementById('upcomingAppointments');
    if (!container) return;

    try {
        const today = new Date().toISOString().split('T')[0];
        const appointments = await fetch(
            `${API_BASE_URL}/appointments?patientId=${currentUser.id}&status=scheduled`
        ).then(res => res.json());

        const upcomingAppointments = appointments
            .filter(apt => apt.date >= today)
            .sort((a, b) => new Date(a.date + ' ' + a.time) - new Date(b.date + ' ' + b.time))
            .slice(0, 3);

        if (upcomingAppointments.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-times"></i>
                    <p>No upcoming appointments</p>
                    <a href="book-appointment.html" class="btn btn-primary btn-sm">Book Now</a>
                </div>
            `;
            return;
        }

        // Fetch doctor details
        const doctorIds = [...new Set(upcomingAppointments.map(apt => apt.doctorId))];
        const doctors = await Promise.all(
            doctorIds.map(id => fetch(`${API_BASE_URL}/users/${id}`).then(res => res.json()))
        );
        const doctorMap = Object.fromEntries(doctors.map(d => [d.id, d]));

        container.innerHTML = upcomingAppointments.map(apt => {
            const doctor = doctorMap[apt.doctorId];
            const appointmentDate = new Date(apt.date);
            const formattedDate = appointmentDate.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
            });

            return `
                <div class="appointment-card">
                    <div class="appointment-date">
                        <span class="day">${appointmentDate.getDate()}</span>
                        <span class="month">${appointmentDate.toLocaleDateString('en-US', { month: 'short' })}</span>
                    </div>
                    <div class="appointment-info">
                        <h4>Dr. ${doctor?.firstName || ''} ${doctor?.lastName || ''}</h4>
                        <p><i class="fas fa-stethoscope"></i> ${doctor?.specialty || 'N/A'}</p>
                        <p><i class="fas fa-clock"></i> ${apt.time} - ${apt.type}</p>
                    </div>
                    <div class="appointment-status">
                        <span class="badge badge-primary">Scheduled</span>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading appointments:', error);
        container.innerHTML = '<p class="text-danger">Failed to load appointments</p>';
    }
}

// ==================== RECENT RECORDS ====================
async function loadRecentRecords() {
    const container = document.getElementById('recentRecords');
    if (!container) return;

    try {
        const records = await fetch(
            `${API_BASE_URL}/medicalRecords?patientId=${currentUser.id}&_sort=date&_order=desc&_limit=3`
        ).then(res => res.json());

        if (records.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-file-medical"></i>
                    <p>No medical records yet</p>
                </div>
            `;
            return;
        }

        // Fetch doctor details
        const doctorIds = [...new Set(records.map(rec => rec.doctorId))];
        const doctors = await Promise.all(
            doctorIds.map(id => fetch(`${API_BASE_URL}/users/${id}`).then(res => res.json()))
        );
        const doctorMap = Object.fromEntries(doctors.map(d => [d.id, d]));

        container.innerHTML = records.map(record => {
            const doctor = doctorMap[record.doctorId];
            const recordDate = new Date(record.date);
            const formattedDate = recordDate.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });

            return `
                <div class="record-card">
                    <div class="record-icon">
                        <i class="fas fa-file-medical"></i>
                    </div>
                    <div class="record-info">
                        <h4>${record.type}</h4>
                        <p>Dr. ${doctor?.firstName || ''} ${doctor?.lastName || ''}</p>
                        <p class="text-muted">${formattedDate}</p>
                    </div>
                    <div class="record-diagnosis">
                        <span class="diagnosis-text">${record.diagnosis}</span>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading records:', error);
        container.innerHTML = '<p class="text-danger">Failed to load records</p>';
    }
}
