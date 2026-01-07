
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
    document.querySelector('#userName').textContent = currentUser.name;
    document.querySelector('#welcomeMessage').textContent = `Welcome, ${currentUser.name}!`;

    setupEventListeners();
    loadProfile();
    setMinDate();
    checkNotifications();
}

async function checkNotifications() {
    const notifications = await DB.getUserNotifications(currentUser.id);
    const unreadNotifications = notifications.filter(n => !n.read);

    if (unreadNotifications.length > 0) {
        showNotifications(unreadNotifications);
    }
}

function showNotifications(notifications) {
    notifications.forEach(notification => {
        Toast.info(`${notification.title}: ${notification.message}`);
        // Mark as read
        DB.markNotificationRead(notification.id);
    });
}

function setupEventListeners() {
    document.querySelector('#logoutBtn').addEventListener('click', function () {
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
            document.querySelector(`#${tabName}`).classList.add('active');

            if (tabName === 'appointments') loadAppointments();
            else if (tabName === 'records') loadMedicalRecords();
            else if (tabName === 'book') loadDoctors();
        });
    });

    document.querySelector('#updateProfileBtn').addEventListener('click', updateProfile);
    document.querySelector('#bookAppointmentBtn').addEventListener('click', bookAppointment);

    // Add event listeners for doctor and date selection to load available slots
    document.querySelector('#doctorSelect').addEventListener('change', loadAvailableSlots);
    document.querySelector('#appointmentDate').addEventListener('change', loadAvailableSlots);
}

function loadProfile() {
    document.querySelector('#profileName').value = currentUser.name;
    document.querySelector('#profileEmail').value = currentUser.email;
    document.querySelector('#profilePhone').value = currentUser.phone || '';
    document.querySelector('#profileAddress').value = currentUser.address || '';
}

async function updateProfile() {
    const name = document.querySelector('#profileName').value.trim();
    const phone = document.querySelector('#profilePhone').value.trim();
    const address = document.querySelector('#profileAddress').value.trim();

    if (!name) {
        Toast.error('Name is required');
        return;
    }

    const updatedUser = await DB.updateUser(currentUser.id, { name, phone, address });
    currentUser = updatedUser;
    DB.setCurrentUser(updatedUser);

    document.querySelector('#userName').textContent = name;
    document.querySelector('#welcomeMessage').textContent = `Welcome, ${name}!`;
    Toast.success('Profile updated successfully!');
}

async function loadDoctors() {
    const doctors = await DB.getDoctors();
    const select = document.querySelector('#doctorSelect');
    select.innerHTML = '<option value="">Choose a doctor...</option>';
    doctors.forEach(doc => {
        const option = document.createElement('option');
        option.value = doc.id;
        option.textContent = `Dr. ${doc.name} - ${doc.specialty}`;
        select.appendChild(option);
    });

    // Clear time slots when reloading
    const timeSelect = document.querySelector('#appointmentTime');
    if (timeSelect.tagName === 'SELECT') {
        timeSelect.innerHTML = '<option value="">Select a doctor and date first</option>';
    }
}

async function loadAvailableSlots() {
    const doctorId = document.querySelector('#doctorSelect').value;
    const date = document.querySelector('#appointmentDate').value;
    const timeContainer = document.querySelector('#appointmentTime').parentElement;

    // Replace the time input with a select if not already done
    let timeSelect = document.querySelector('#appointmentTime');
    if (timeSelect.tagName !== 'SELECT') {
        const newSelect = document.createElement('select');
        newSelect.id = 'appointmentTime';
        timeSelect.replaceWith(newSelect);
        timeSelect = newSelect;
    }

    if (!doctorId || !date) {
        timeSelect.innerHTML = '<option value="">Select a doctor and date first</option>';
        return;
    }

    // Get available slots for this doctor on this date
    const availableSlots = await DB.getAvailableSlots(doctorId, date);

    if (availableSlots.length === 0) {
        timeSelect.innerHTML = '<option value="">No available slots for this date</option>';
        return;
    }

    // Sort slots by time
    availableSlots.sort((a, b) => a.startTime.localeCompare(b.startTime));

    timeSelect.innerHTML = '<option value="">Select a time slot...</option>';
    availableSlots.forEach(slot => {
        const option = document.createElement('option');
        option.value = slot.startTime;
        option.textContent = `${slot.startTime} - ${slot.endTime}`;
        timeSelect.appendChild(option);
    });
}

function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    document.querySelector('#appointmentDate').setAttribute('min', today);
}

async function bookAppointment() {
    const doctorId = document.querySelector('#doctorSelect').value;
    const date = document.querySelector('#appointmentDate').value;
    const time = document.querySelector('#appointmentTime').value;
    const reason = document.querySelector('#appointmentReason').value.trim();

    if (!doctorId || !date || !time || !reason) {
        Toast.error('Please fill in all fields')
        return;
    }

    // Check if the slot is still available (double-booking prevention)
    const isAvailable = await DB.isSlotAvailable(doctorId, date, time);
    if (!isAvailable) {
        Toast.error('This time slot has already been booked. Please select another time.');
        loadAvailableSlots(); // Refresh available slots
        return;
    }

    const users = await DB.getUsers();
    const doctor = users.find(u => u.id === doctorId);

    await DB.addAppointment({
        patientId: currentUser.id,
        patientName: currentUser.name,
        doctorId: doctor.id,
        doctorName: doctor.name,
        doctorSpecialty: doctor.specialty,
        date: date,
        time: time,
        reason: reason,
        status: 'pending'
    });

    Toast.success('Appointment booked successfully!');

    // Clear form
    document.querySelector('#doctorSelect').value = '';
    document.querySelector('#appointmentDate').value = '';
    document.querySelector('#appointmentTime').innerHTML = '<option value="">Select a doctor and date first</option>';
    document.querySelector('#appointmentReason').value = '';
}


async function loadAppointments() {
    const appointments = await DB.getAppointments();
    const patientAppointments = appointments.filter(a => a.patientId === currentUser.id);
    const list = document.querySelector('#appointmentsList');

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
    const list = document.querySelector('#recordsList');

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
