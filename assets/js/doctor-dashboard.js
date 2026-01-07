
let currentUser = null;
let currentAppointment = null;
let currentPatientForRecords = null;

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
    setMinAvailabilityDate();
}

function setMinAvailabilityDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('availabilityDate').setAttribute('min', today);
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
            else if (tabName === 'availability') loadAvailability();
        });
    });

    document.getElementById('closeModalBtn').addEventListener('click', closeModal);
    document.getElementById('savePrescriptionBtn').addEventListener('click', savePrescription);
    document.getElementById('addAvailabilityBtn').addEventListener('click', addAvailability);
    document.getElementById('closeRecordsModalBtn').addEventListener('click', closeRecordsModal);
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
        // Show ALL medical records for this patient (from all doctors)
        const allPatientRecords = records.filter(r => r.patientId === patientId);
        const patientAppts = doctorAppointments.filter(a => a.patientId === patientId);
        return `
            <li class="patient-item">
                <div class="patient-info">
                    <h3>${patient.name}</h3>
                    <p><strong>Email:</strong> ${patient.email}</p>
                    <p><strong>Phone:</strong> ${patient.phone || 'Not provided'}</p>
                    <p><strong>Total Appointments with you:</strong> ${patientAppts.length}</p>
                    <p><strong>Total Medical Records:</strong> ${allPatientRecords.length}</p>
                </div>
                <div class="patient-actions">
                    <button class="btn btn-primary" onclick="viewPatientRecords('${patientId}', '${patient.name}')">View All Records</button>
                </div>
            </li>
        `;
    }).join('');
}

window.viewPatientRecords = async function (patientId, patientName) {
    currentPatientForRecords = patientId;
    const records = await DB.getMedicalRecords();
    const patientRecords = records.filter(r => r.patientId === patientId);

    document.getElementById('recordsModalPatientName').textContent = patientName;
    const list = document.getElementById('patientRecordsList');

    if (patientRecords.length === 0) {
        list.innerHTML = '<div class="empty-state">No medical records found for this patient.</div>';
    } else {
        patientRecords.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        list.innerHTML = patientRecords.map(record => `
            <li class="record-item">
                <h4>Visit on ${record.date}</h4>
                <p><strong>Doctor:</strong> Dr. ${record.doctorName}</p>
                <p><strong>Diagnosis:</strong> ${record.diagnosis}</p>
                <p><strong>Prescription:</strong> ${record.prescription}</p>
                <p><strong>Notes:</strong> ${record.notes || 'No notes'}</p>
            </li>
        `).join('');
    }

    document.getElementById('recordsModal').classList.add('show');
};

function closeRecordsModal() {
    document.getElementById('recordsModal').classList.remove('show');
    currentPatientForRecords = null;
}

// Availability Functions
async function addAvailability() {
    const date = document.getElementById('availabilityDate').value;
    const startTime = document.getElementById('availabilityStartTime').value;
    const endTime = document.getElementById('availabilityEndTime').value;
    const duration = parseInt(document.getElementById('slotDuration').value);

    if (!date || !startTime || !endTime) {
        Toast.error('Please fill in all fields');
        return;
    }

    if (startTime >= endTime) {
        Toast.error('End time must be after start time');
        return;
    }

    // Generate time slots based on duration
    const slots = generateTimeSlots(startTime, endTime, duration);

    if (slots.length === 0) {
        Toast.error('No valid slots could be generated');
        return;
    }

    // Add each slot
    for (const slot of slots) {
        await DB.setDoctorAvailability({
            doctorId: currentUser.id,
            doctorName: currentUser.name,
            date: date,
            startTime: slot.start,
            endTime: slot.end,
            booked: false
        });
    }

    Toast.success(`${slots.length} time slot(s) added successfully!`);
    loadAvailability();

    // Clear form
    document.getElementById('availabilityDate').value = '';
    document.getElementById('availabilityStartTime').value = '';
    document.getElementById('availabilityEndTime').value = '';
}

function generateTimeSlots(startTime, endTime, duration) {
    const slots = [];
    let current = timeToMinutes(startTime);
    const end = timeToMinutes(endTime);

    while (current + duration <= end) {
        const slotStart = minutesToTime(current);
        const slotEnd = minutesToTime(current + duration);
        slots.push({ start: slotStart, end: slotEnd });
        current += duration;
    }

    return slots;
}

function timeToMinutes(time) {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
}

function minutesToTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

async function loadAvailability() {
    const availability = await DB.getDoctorAvailability(currentUser.id);
    const appointments = await DB.getAppointments();
    const list = document.getElementById('availabilityList');

    if (availability.length === 0) {
        list.innerHTML = '<div class="empty-state">No availability slots set. Add your available times above.</div>';
        return;
    }

    // Sort by date and time
    availability.sort((a, b) => {
        const dateCompare = new Date(a.date) - new Date(b.date);
        if (dateCompare !== 0) return dateCompare;
        return a.startTime.localeCompare(b.startTime);
    });

    // Check which slots are booked
    list.innerHTML = availability.map(slot => {
        const isBooked = appointments.some(apt =>
            apt.doctorId === currentUser.id &&
            apt.date === slot.date &&
            apt.time === slot.startTime &&
            apt.status !== 'cancelled'
        );

        const isPast = new Date(slot.date + 'T' + slot.startTime) < new Date();

        return `
            <li class="availability-item ${isBooked ? 'booked' : ''} ${isPast ? 'past' : ''}">
                <div class="slot-info">
                    <strong>${new Date(slot.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</strong>
                    <span>${slot.startTime} - ${slot.endTime}</span>
                    ${isBooked ? '<span class="badge badge-booked">Booked</span>' : '<span class="badge badge-available">Available</span>'}
                    ${isPast ? '<span class="badge badge-past">Past</span>' : ''}
                </div>
                ${!isBooked && !isPast ? `<button class="btn btn-delete btn-sm" onclick="deleteAvailability('${slot.id}')">Remove</button>` : ''}
            </li>
        `;
    }).join('');
}

window.deleteAvailability = async function (slotId) {
    if (!confirm('Are you sure you want to remove this time slot?')) return;
    await DB.deleteDoctorAvailability(slotId);
    Toast.success('Time slot removed');
    loadAvailability();
};
