// Book Appointment Page JavaScript
const API_BASE_URL = 'http://localhost:3000';
let currentUser = null;
let selectedDoctor = null;
let selectedDate = null;
let selectedTime = null;
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let doctorsData = [];
let isRescheduleMode = false;
let rescheduleAppointmentId = null;
let existingAppointment = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', initBookAppointment);

async function initBookAppointment() {
    currentUser = getCurrentUser();

    if (!currentUser || currentUser.role !== 'patient') {
        window.location.href = '../Authentication/login.html';
        return;
    }

    // Check if we're in reschedule mode
    const urlParams = new URLSearchParams(window.location.search);
    rescheduleAppointmentId = urlParams.get('reschedule');
    isRescheduleMode = !!rescheduleAppointmentId;

    displayUserInfo();
    initEventListeners();

    // Update page title if rescheduling
    if (isRescheduleMode) {
        const pageTitle = document.querySelector('h1');
        if (pageTitle) pageTitle.textContent = 'Reschedule Appointment';
        document.title = 'Reschedule Appointment - HealthCare+';
    }

    // Ensure step1 is visible and step2, step3 are hidden
    const step1 = document.getElementById('step1');
    const step2 = document.getElementById('step2');
    const step3 = document.getElementById('step3');
    const successMessage = document.getElementById('successMessage');

    if (step1) step1.style.display = 'block';
    if (step2) step2.style.display = 'none';
    if (step3) step3.style.display = 'none';
    if (successMessage) successMessage.style.display = 'none';

    await loadDoctors();

    // Load existing appointment data if rescheduling
    if (isRescheduleMode) {
        await loadExistingAppointment();
    }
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

    // Step navigation
    document.getElementById('nextStep1')?.addEventListener('click', () => goToStep(2));
    document.getElementById('prevStep2')?.addEventListener('click', () => goToStep(1));
    document.getElementById('nextStep2')?.addEventListener('click', () => goToStep(3));
    document.getElementById('prevStep3')?.addEventListener('click', () => goToStep(2));
    document.getElementById('confirmBooking')?.addEventListener('click', confirmBooking);

    // Filters
    document.getElementById('specialtyFilter')?.addEventListener('change', filterDoctors);
    document.getElementById('searchDoctor')?.addEventListener('input', filterDoctors);
}

// ==================== STEP NAVIGATION ====================
function goToStep(step) {
    // Hide all steps
    document.querySelectorAll('.step-content').forEach(s => s.style.display = 'none');

    // Show target step
    const targetStep = document.getElementById(`step${step}`);
    if (targetStep) targetStep.style.display = 'block';

    // Update step indicators
    document.querySelectorAll('.booking-step').forEach((s, index) => {
        s.classList.remove('active', 'completed');
        if (index + 1 < step) {
            s.classList.add('completed');
        } else if (index + 1 === step) {
            s.classList.add('active');
        }
    });

    // Generate calendar when going to step 2
    if (step === 2) {
        generateCalendar();
    }

    // If going to step 3, update summary
    if (step === 3) {
        updateAppointmentSummary();
    }
}

// ==================== LOAD EXISTING APPOINTMENT ====================
async function loadExistingAppointment() {
    if (!rescheduleAppointmentId) return;

    try {
        const response = await fetch(`${API_BASE_URL}/appointments/${rescheduleAppointmentId}`);
        if (!response.ok) throw new Error('Failed to load appointment');

        existingAppointment = await response.json();

        // Pre-select the doctor
        if (existingAppointment.doctorId) {
            selectedDoctor = doctorsData.find(d => d.id === existingAppointment.doctorId);
            if (selectedDoctor) {
                document.getElementById('nextStep1').disabled = false;
                renderDoctors(doctorsData);
            }
        }

        // Pre-fill date and time if available
        if (existingAppointment.date) {
            const aptDate = new Date(existingAppointment.date);
            currentMonth = aptDate.getMonth();
            currentYear = aptDate.getFullYear();
        }
    } catch (error) {
        console.error('Error loading existing appointment:', error);
        showAlert('danger', 'Failed to load appointment data');
    }
}

// ==================== LOAD DOCTORS ====================
async function loadDoctors() {
    const grid = document.getElementById('doctorsGrid');
    if (!grid) return;

    grid.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading doctors...</div>';

    try {
        const response = await fetch(`${API_BASE_URL}/users?role=doctor&isActive=true`);
        if (!response.ok) throw new Error('Failed to load doctors');

        doctorsData = await response.json();
        renderDoctors(doctorsData);
    } catch (error) {
        console.error('Error loading doctors:', error);
        grid.innerHTML = '<p class="text-danger">Failed to load doctors. Please try again.</p>';
    }
}

function renderDoctors(doctors) {
    const grid = document.getElementById('doctorsGrid');
    if (!grid) return;

    if (doctors.length === 0) {
        grid.innerHTML = '<p style="text-align: center; color: var(--text-muted);">No doctors found</p>';
        return;
    }

    grid.innerHTML = doctors.map(doctor => {
        const initials = `${doctor.firstName[0]}${doctor.lastName[0]}`.toUpperCase();
        const isSelected = selectedDoctor?.id === doctor.id;

        return `
            <div class="doctor-select-card ${isSelected ? 'selected' : ''}" onclick="selectDoctor('${doctor.id}')" data-id="${doctor.id}">
                <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 15px;">
                    <div class="avatar" style="width: 60px; height: 60px; font-size: 1.25rem;">${initials}</div>
                    <div>
                        <h4 style="margin: 0;">Dr. ${doctor.firstName} ${doctor.lastName}</h4>
                        <p style="margin: 5px 0 0; color: var(--primary-color); font-weight: 500;">${doctor.specialty}</p>
                    </div>
                </div>
                <div style="display: flex; flex-direction: column; gap: 8px; font-size: 0.875rem;">
                    <p style="margin: 0;"><i class="fas fa-briefcase-medical" style="width: 20px; color: var(--text-muted);"></i> ${doctor.yearsOfExperience} years experience</p>
                    <p style="margin: 0;"><i class="fas fa-coins" style="width: 20px; color: var(--text-muted);"></i> ${doctor.consultationFee} EGP</p>
                </div>
                ${doctor.bio ? `<p style="margin: 10px 0 0; font-size: 0.8rem; color: var(--text-muted);">${doctor.bio}</p>` : ''}
                ${isSelected ? '<div style="position: absolute; top: 10px; right: 10px; color: var(--primary-color);"><i class="fas fa-check-circle fa-lg"></i></div>' : ''}
            </div>
        `;
    }).join('');
}

function filterDoctors() {
    const specialty = document.getElementById('specialtyFilter')?.value.toLowerCase();
    const search = document.getElementById('searchDoctor')?.value.toLowerCase();

    const filtered = doctorsData.filter(doctor => {
        const matchesSpecialty = !specialty || doctor.specialty.toLowerCase().includes(specialty);
        const matchesSearch = !search ||
            `${doctor.firstName} ${doctor.lastName}`.toLowerCase().includes(search) ||
            doctor.specialty.toLowerCase().includes(search);
        return matchesSpecialty && matchesSearch;
    });

    renderDoctors(filtered);
}

function selectDoctor(doctorId) {
    selectedDoctor = doctorsData.find(d => d.id === doctorId);

    // Update UI - re-render to show selection
    renderDoctors(doctorsData);

    // Enable next button
    document.getElementById('nextStep1').disabled = false;

    // Reset date and time selection
    selectedDate = null;
    selectedTime = null;
    document.getElementById('nextStep2').disabled = true;

    // Regenerate calendar with doctor availability
    generateCalendar();
}

// ==================== CALENDAR ====================
function generateCalendar() {
    const calendar = document.getElementById('calendar');
    if (!calendar) return;

    const today = new Date();
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startingDay = firstDay.getDay();
    const monthLength = lastDay.getDate();

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    let html = `
        <div class="calendar-header">
            <button type="button" onclick="changeMonth(-1)">
                <i class="fas fa-chevron-left"></i>
            </button>
            <h3>${monthNames[currentMonth]} ${currentYear}</h3>
            <button type="button" onclick="changeMonth(1)">
                <i class="fas fa-chevron-right"></i>
            </button>
        </div>
        <div class="calendar-grid">
            ${dayNames.map(day => `<div class="calendar-day-name">${day}</div>`).join('')}
    `;

    // Empty cells for days before the first day of the month
    for (let i = 0; i < startingDay; i++) {
        html += '<div class="calendar-day other-month"></div>';
    }

    // Days of the month
    for (let day = 1; day <= monthLength; day++) {
        const date = new Date(currentYear, currentMonth, day);
        const dateStr = date.toISOString().split('T')[0];
        const isPast = date < new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const isToday = dateStr === today.toISOString().split('T')[0];
        const isSelected = dateStr === selectedDate;

        // Check if doctor is available on this day
        const isAvailable = selectedDoctor &&
            selectedDoctor.availableDays &&
            selectedDoctor.availableDays.includes(getDayName(date.getDay()));

        let classes = 'calendar-day';
        if (isPast) classes += ' disabled';
        if (isToday) classes += ' today';
        if (isSelected) classes += ' selected';
        if (!isAvailable && !isPast && selectedDoctor) classes += ' disabled';

        const clickHandler = (isPast || (!isAvailable && selectedDoctor)) ? '' : `onclick="selectDate('${dateStr}')"`;

        html += `<div class="${classes}" ${clickHandler}>${day}</div>`;
    }

    html += '</div>';
    calendar.innerHTML = html;
}

function getDayName(dayIndex) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayIndex];
}

function changeMonth(delta) {
    currentMonth += delta;
    if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    } else if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    }
    generateCalendar();
}

function selectDate(dateStr) {
    selectedDate = dateStr;
    selectedTime = null;

    generateCalendar();
    loadTimeSlots();

    const dateDisplay = document.getElementById('selectedDateDisplay');
    if (dateDisplay) {
        const date = new Date(dateStr);
        dateDisplay.textContent = date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    document.getElementById('nextStep2').disabled = true;
}

// ==================== TIME SLOTS ====================
async function loadTimeSlots() {
    const container = document.getElementById('timeSlots');
    if (!container || !selectedDoctor || !selectedDate) return;

    container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading slots...</div>';

    try {
        // Get existing appointments for the selected doctor and date
        const existingAppointments = await fetch(
            `${API_BASE_URL}/appointments?doctorId=${selectedDoctor.id}&date=${selectedDate}&status=scheduled`
        ).then(res => res.json());

        const bookedTimes = existingAppointments.map(apt => apt.time);
        const availableSlots = selectedDoctor.availableSlots || ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];

        if (availableSlots.length === 0) {
            container.innerHTML = '<p class="text-muted">No time slots available for this date</p>';
            return;
        }

        container.innerHTML = availableSlots.map(slot => {
            const isBooked = bookedTimes.includes(slot);
            const isSelected = slot === selectedTime;
            let classes = 'time-slot';
            if (isBooked) classes += ' booked';
            if (isSelected) classes += ' selected';

            const clickHandler = isBooked ? '' : `onclick="selectTime('${slot}')"`;

            return `
                <button class="${classes}" ${clickHandler} ${isBooked ? 'disabled' : ''}>
                    ${slot}
                    ${isBooked ? '<span class="booked-label">Booked</span>' : ''}
                </button>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading time slots:', error);
        container.innerHTML = '<p class="text-danger">Failed to load time slots</p>';
    }
}

function selectTime(time) {
    selectedTime = time;

    document.querySelectorAll('.time-slot').forEach(slot => {
        slot.classList.remove('selected');
        if (slot.textContent.trim().startsWith(time)) {
            slot.classList.add('selected');
        }
    });

    document.getElementById('nextStep2').disabled = false;
}

// ==================== APPOINTMENT SUMMARY ====================
function updateAppointmentSummary() {
    const summary = document.getElementById('appointmentSummary');
    if (!summary || !selectedDoctor || !selectedDate || !selectedTime) return;

    const date = new Date(selectedDate);
    const formattedDate = date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    summary.innerHTML = `
        <div class="summary-item">
            <div class="summary-icon"><i class="fas fa-user-md"></i></div>
            <div class="summary-content">
                <h4>Doctor</h4>
                <p>Dr. ${selectedDoctor.firstName} ${selectedDoctor.lastName}</p>
                <p class="text-muted">${selectedDoctor.specialty}</p>
            </div>
        </div>
        <div class="summary-item">
            <div class="summary-icon"><i class="fas fa-calendar"></i></div>
            <div class="summary-content">
                <h4>Date</h4>
                <p>${formattedDate}</p>
            </div>
        </div>
        <div class="summary-item">
            <div class="summary-icon"><i class="fas fa-clock"></i></div>
            <div class="summary-content">
                <h4>Time</h4>
                <p>${selectedTime}</p>
            </div>
        </div>
        <div class="summary-item">
            <div class="summary-icon"><i class="fas fa-coins"></i></div>
            <div class="summary-content">
                <h4>Consultation Fee</h4>
                <p>${selectedDoctor.consultationFee} EGP</p>
            </div>
        </div>
    `;
}

// ==================== CONFIRM BOOKING ====================
async function confirmBooking() {
    const type = document.getElementById('appointmentType')?.value || 'consultation';
    const reason = document.getElementById('reason')?.value || '';
    const notes = document.getElementById('notes')?.value || '';

    if (!reason.trim()) {
        showAlert('danger', 'Please provide a reason for your visit');
        return;
    }

    const confirmBtn = document.getElementById('confirmBooking');
    const originalText = confirmBtn.innerHTML;
    const buttonText = isRescheduleMode ? 'Rescheduling...' : 'Booking...';
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${buttonText}`;

    try {
        if (isRescheduleMode && rescheduleAppointmentId) {
            // Update existing appointment (PATCH)
            const updateData = {
                doctorId: selectedDoctor.id,
                date: selectedDate,
                time: selectedTime,
                type: type,
                reason: reason,
                notes: notes,
                status: 'scheduled'
            };

            const response = await fetch(`${API_BASE_URL}/appointments/${rescheduleAppointmentId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updateData)
            });

            if (!response.ok) throw new Error('Failed to reschedule appointment');

            showAlert('success', 'Appointment rescheduled successfully!');
        } else {
            // Create new appointment (POST)
            const appointment = {
                id: generateId(),
                patientId: currentUser.id,
                doctorId: selectedDoctor.id,
                date: selectedDate,
                time: selectedTime,
                type: type,
                reason: reason,
                notes: notes,
                status: 'scheduled',
                createdAt: new Date().toISOString().split('T')[0]
            };

            const response = await fetch(`${API_BASE_URL}/appointments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(appointment)
            });

            if (!response.ok) throw new Error('Failed to book appointment');
        }

        // Show success message
        document.querySelectorAll('.step-content').forEach(s => s.style.display = 'none');
        const successMsg = document.getElementById('successMessage');
        if (successMsg) {
            // Update success message for reschedule
            if (isRescheduleMode) {
                const successTitle = successMsg.querySelector('h2');
                const successText = successMsg.querySelector('p');
                if (successTitle) successTitle.textContent = 'Appointment Rescheduled Successfully!';
                if (successText) successText.textContent = 'Your appointment has been rescheduled. You will receive a confirmation shortly.';
            }
            successMsg.style.display = 'block';
        }

        // Update step indicators
        document.querySelectorAll('.booking-step').forEach(s => s.classList.add('completed'));
    } catch (error) {
        console.error(`Error ${isRescheduleMode ? 'rescheduling' : 'booking'} appointment:`, error);
        showAlert('danger', `Failed to ${isRescheduleMode ? 'reschedule' : 'book'} appointment. Please try again.`);
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = originalText;
    }
}

function generateId() {
    return 'apt' + Date.now().toString(36) + Math.random().toString(36).substr(2);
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
