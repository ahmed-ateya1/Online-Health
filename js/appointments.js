// Appointments Page JavaScript
const API_BASE_URL = 'http://localhost:3000';
let currentUser = null;
let appointmentToCancel = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', initAppointments);

async function initAppointments() {
    currentUser = getCurrentUser();

    if (!currentUser || currentUser.role !== 'patient') {
        window.location.href = '../Authentication/login.html';
        return;
    }

    displayUserInfo();
    initEventListeners();
    initTabs();
    await loadAllAppointments();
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

    // Cancel modal handlers
    const cancelModal = document.getElementById('cancelModal');
    const cancelModalClose = document.getElementById('cancelModalClose');
    const confirmCancel = document.getElementById('confirmCancel');
    const modalCloseBtn = cancelModal?.querySelector('.modal-close');

    if (cancelModalClose) {
        cancelModalClose.addEventListener('click', closeCancelModal);
    }
    if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', closeCancelModal);
    }
    if (confirmCancel) {
        confirmCancel.addEventListener('click', confirmCancelAppointment);
    }

    // Close modal on overlay click
    if (cancelModal) {
        cancelModal.addEventListener('click', (e) => {
            if (e.target === cancelModal) closeCancelModal();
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

// ==================== LOAD APPOINTMENTS ====================
async function loadAllAppointments() {
    try {
        const appointments = await fetch(
            `${API_BASE_URL}/appointments?patientId=${currentUser.id}`
        ).then(res => res.json());

        // Fetch all doctors
        const doctorIds = [...new Set(appointments.map(apt => apt.doctorId))];
        const doctors = await Promise.all(
            doctorIds.map(id => fetch(`${API_BASE_URL}/users/${id}`).then(res => res.json()))
        );
        const doctorMap = Object.fromEntries(doctors.map(d => [d.id, d]));

        const today = new Date().toISOString().split('T')[0];

        // Categorize appointments
        const upcoming = appointments.filter(apt =>
            apt.status === 'scheduled' && apt.date >= today
        ).sort((a, b) => new Date(a.date) - new Date(b.date));

        const completed = appointments.filter(apt =>
            apt.status === 'completed'
        ).sort((a, b) => new Date(b.date) - new Date(a.date));

        const cancelled = appointments.filter(apt =>
            apt.status === 'cancelled'
        ).sort((a, b) => new Date(b.date) - new Date(a.date));

        renderAppointments('upcomingAppointments', upcoming, doctorMap, 'upcoming');
        renderAppointments('completedAppointments', completed, doctorMap, 'completed');
        renderAppointments('cancelledAppointments', cancelled, doctorMap, 'cancelled');
    } catch (error) {
        console.error('Error loading appointments:', error);
    }
}

function renderAppointments(containerId, appointments, doctorMap, type) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (appointments.length === 0) {
        const messages = {
            upcoming: 'No upcoming appointments',
            completed: 'No completed appointments',
            cancelled: 'No cancelled appointments'
        };
        container.innerHTML = `
            <div class="empty-state" style="text-align: center; padding: 40px;">
                <i class="fas fa-calendar-times" style="font-size: 3rem; color: var(--text-muted); margin-bottom: 15px;"></i>
                <p style="color: var(--text-muted);">${messages[type]}</p>
                ${type === 'upcoming' ? '<a href="book-appointment.html" class="btn btn-primary" style="margin-top: 15px;">Book Appointment</a>' : ''}
            </div>
        `;
        return;
    }

    container.innerHTML = appointments.map(apt => {
        const doctor = doctorMap[apt.doctorId];
        const appointmentDate = new Date(apt.date);
        const formattedDate = appointmentDate.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        const statusBadges = {
            scheduled: '<span class="badge badge-primary">Scheduled</span>',
            completed: '<span class="badge badge-success">Completed</span>',
            cancelled: '<span class="badge badge-danger">Cancelled</span>'
        };

        const actions = type === 'upcoming' ? `
            <div class="appointment-actions">
                <button class="btn btn-outline btn-sm" onclick="rescheduleAppointment('${apt.id}')">
                    <i class="fas fa-calendar-alt"></i> Reschedule
                </button>
                <button class="btn btn-danger btn-sm" onclick="openCancelModal('${apt.id}')">
                    <i class="fas fa-times"></i> Cancel
                </button>
            </div>
        ` : '';

        return `
            <div class="appointment-item" style="display: flex; align-items: center; padding: 20px; border: 1px solid var(--border-color); border-radius: 10px; margin-bottom: 15px; background: white;">
                <div class="appointment-date-box" style="text-align: center; padding: 15px 20px; background: var(--primary-color); color: white; border-radius: 8px; margin-right: 20px;">
                    <div style="font-size: 1.5rem; font-weight: bold;">${appointmentDate.getDate()}</div>
                    <div style="font-size: 0.875rem;">${appointmentDate.toLocaleDateString('en-US', { month: 'short' })}</div>
                    <div style="font-size: 0.75rem;">${appointmentDate.getFullYear()}</div>
                </div>
                <div class="appointment-details" style="flex: 1;">
                    <h3 style="margin: 0 0 8px 0;">Dr. ${doctor?.firstName || ''} ${doctor?.lastName || ''}</h3>
                    <p style="margin: 0 0 5px 0; color: var(--text-secondary);">
                        <i class="fas fa-stethoscope"></i> ${doctor?.specialty || 'N/A'}
                    </p>
                    <p style="margin: 0 0 5px 0; color: var(--text-secondary);">
                        <i class="fas fa-clock"></i> ${apt.time} - ${apt.type.charAt(0).toUpperCase() + apt.type.slice(1)}
                    </p>
                    <p style="margin: 0; color: var(--text-muted); font-size: 0.875rem;">
                        <i class="fas fa-comment"></i> ${apt.reason || 'No reason specified'}
                    </p>
                </div>
                <div class="appointment-status-actions" style="text-align: right;">
                    ${statusBadges[apt.status]}
                    ${actions}
                </div>
            </div>
        `;
    }).join('');
}

// ==================== CANCEL APPOINTMENT ====================
function openCancelModal(appointmentId) {
    appointmentToCancel = appointmentId;
    const modal = document.getElementById('cancelModal');
    if (modal) {
        modal.classList.add('active');
    }
}

function closeCancelModal() {
    appointmentToCancel = null;
    const modal = document.getElementById('cancelModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

async function confirmCancelAppointment() {
    if (!appointmentToCancel) return;

    const confirmBtn = document.getElementById('confirmCancel');
    const originalText = confirmBtn.innerHTML;
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Cancelling...';

    try {
        const response = await fetch(`${API_BASE_URL}/appointments/${appointmentToCancel}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'cancelled' })
        });

        if (!response.ok) throw new Error('Failed to cancel appointment');

        closeCancelModal();
        await loadAllAppointments();
        showAlert('success', 'Appointment cancelled successfully');
    } catch (error) {
        console.error('Error cancelling appointment:', error);
        showAlert('danger', 'Failed to cancel appointment');
    } finally {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = originalText;
    }
}

function rescheduleAppointment(appointmentId) {
    // Redirect to book appointment page with reschedule parameter
    window.location.href = `book-appointment.html?reschedule=${appointmentId}`;
}

// ==================== ALERTS ====================
function showAlert(type, message) {
    const alertContainer = document.createElement('div');
    alertContainer.className = `alert alert-${type}`;
    alertContainer.innerHTML = message;
    alertContainer.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 9999; padding: 15px 20px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);';

    document.body.appendChild(alertContainer);

    setTimeout(() => {
        alertContainer.remove();
    }, 3000);
}
