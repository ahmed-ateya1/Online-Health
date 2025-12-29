const API_BASE_URL = 'http://localhost:3000';
let currentUser = getCurrentUser();

// ==================== INITIALIZATION ====================

const initDashboard = async () => {
    // Check authentication
    currentUser = getCurrentUser();
    
    if (!currentUser || currentUser.role !== 'patient') {
        window.location.href = '../Authentication/login.html';
        return;
    }

    // Display user info
    displayUserInfo();
    
    // Load initial data
    await Promise.all([
        loadDoctors(),
        loadAppointments(),
        loadMedicalRecords(),
        loadProfile()
    ]);

    // Update statistics
    updateStatistics();

    // Initialize event listeners
    initEventListeners();
    initNavigation();
};

// ==================== AUTHENTICATION ====================

const getCurrentUser = () => {
    const userStr = sessionStorage.getItem('currentUser') || localStorage.getItem('currentUser');
    if (!userStr) return null;
    try {
        return JSON.parse(userStr);
    } catch {
        return null;
    }
};

const displayUserInfo = () => {
    const userName = document.getElementById('userName');
    const welcomeName = document.getElementById('welcomeName');
    const fullName = `${currentUser.firstName} ${currentUser.lastName}`;
    
    if (userName) userName.textContent = fullName;
    if (welcomeName) welcomeName.textContent = currentUser.firstName;
};

const logout = () => {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('currentUser');
        localStorage.removeItem('currentUser');
        window.location.href = '../Authentication/login.html';
    }
};

// ==================== NAVIGATION ====================

const initNavigation = () => {
    const navLinks = document.querySelectorAll('.nav-link[data-section]');
    const sections = document.querySelectorAll('.content-section');
    const pageTitle = document.getElementById('pageTitle');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const sectionId = link.getAttribute('data-section');

            // Update active states
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            // Show selected section
            sections.forEach(section => {
                if (section.id === sectionId) {
                    section.classList.add('active');
                } else {
                    section.classList.remove('active');
                }
            });

            // Update page title
            const titles = {
                'overview': 'Dashboard',
                'profile': 'My Profile',
                'book-appointment': 'Book Appointment',
                'appointments': 'My Appointments',
                'medical-records': 'Medical Records'
            };
            if (pageTitle) pageTitle.textContent = titles[sectionId] || 'Dashboard';

            // Reload data when switching to appointments or records
            if (sectionId === 'appointments') loadAppointments();
            if (sectionId === 'medical-records') loadMedicalRecords();
        });
    });
};

// ==================== EVENT LISTENERS ====================

const initEventListeners = () => {
    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }

    // Profile form
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', handleProfileUpdate);
    }

    // Booking form
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
        bookingForm.addEventListener('submit', handleBooking);
    }

    // Set minimum date for appointments
    const appointmentDate = document.getElementById('appointmentDate');
    if (appointmentDate) {
        const today = new Date().toISOString().split('T')[0];
        appointmentDate.setAttribute('min', today);
    }
};

// ==================== ALERTS ====================

const showAlert = (type, message) => {
    const alertContainer = document.getElementById('alertContainer');
    if (!alertContainer) return;

    alertContainer.innerHTML = `
        <div class="alert alert-${type}">
            ${message}
        </div>
    `;

    window.scrollTo({ top: 0, behavior: 'smooth' });

    setTimeout(() => {
        alertContainer.innerHTML = '';
    }, 5000);
};

// ==================== PROFILE ====================

const loadProfile = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/users/${currentUser.id}`);
        if (!response.ok) throw new Error('Failed to load profile');

        const user = await response.json();

        document.getElementById('profileFirstName').value = user.firstName || '';
        document.getElementById('profileLastName').value = user.lastName || '';
        document.getElementById('profileEmail').value = user.email || '';
        document.getElementById('profilePhone').value = user.phone || '';
        document.getElementById('profileBloodType').value = user.bloodType || '';
    } catch (error) {
        console.error('Error loading profile:', error);
        showAlert('danger', 'Failed to load profile information');
    }
};

const handleProfileUpdate = async (e) => {
    e.preventDefault();

    const firstName = document.getElementById('profileFirstName').value.trim();
    const lastName = document.getElementById('profileLastName').value.trim();
    const phone = document.getElementById('profilePhone').value.trim();

    if (!firstName || !lastName) {
        showAlert('danger', 'First name and last name are required');
        return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalContent = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';

    try {
        const response = await fetch(`${API_BASE_URL}/users/${currentUser.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ firstName, lastName, phone })
        });

        if (!response.ok) throw new Error('Failed to update profile');

        // Update session
        const storage = sessionStorage.getItem('currentUser') ? sessionStorage : localStorage;
        const updatedUser = { ...currentUser, firstName, lastName };
        storage.setItem('currentUser', JSON.stringify(updatedUser));
        currentUser = updatedUser;

        displayUserInfo();
        showAlert('success', 'Profile updated successfully!');
    } catch (error) {
        console.error('Error updating profile:', error);
        showAlert('danger', 'Failed to update profile');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalContent;
    }
};

// ==================== DOCTORS ====================

const loadDoctors = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/users?role=doctor&isActive=true`);
        if (!response.ok) throw new Error('Failed to load doctors');

        const doctors = await response.json();
        const doctorSelect = document.getElementById('doctorSelect');
        
        if (!doctorSelect) return;

        doctorSelect.innerHTML = '<option value="">Choose a doctor...</option>';

        doctors.forEach(doctor => {
            const option = document.createElement('option');
            option.value = doctor.id;
            option.textContent = `Dr. ${doctor.firstName} ${doctor.lastName} - ${doctor.specialty}`;
            option.dataset.name = `${doctor.firstName} ${doctor.lastName}`;
            option.dataset.specialty = doctor.specialty;
            doctorSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading doctors:', error);
        showAlert('danger', 'Failed to load doctors list');
    }
};

// ==================== APPOINTMENTS ====================

const handleBooking = async (e) => {
    e.preventDefault();

    const doctorSelect = document.getElementById('doctorSelect');
    const doctorId = doctorSelect.value;
    const date = document.getElementById('appointmentDate').value;
    const time = document.getElementById('appointmentTime').value;
    const reason = document.getElementById('appointmentReason').value.trim();

    if (!doctorId || !date || !time || !reason) {
        showAlert('danger', 'Please fill in all fields');
        return;
    }

    const selectedOption = doctorSelect.options[doctorSelect.selectedIndex];
    const doctorName = selectedOption.dataset.name;
    const doctorSpecialty = selectedOption.dataset.specialty;

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalContent = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Booking...';

    try {
        // Create appointment object
        const appointment = {
            patientId: currentUser.id,
            patientName: `${currentUser.firstName} ${currentUser.lastName}`,
            doctorId: doctorId,
            doctorName: doctorName,
            doctorSpecialty: doctorSpecialty,
            date: date,
            time: time,
            reason: reason,
            status: 'pending',
            createdAt: new Date().toISOString()
        };

        const response = await fetch(`${API_BASE_URL}/appointments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(appointment)
        });

        if (!response.ok) throw new Error('Failed to book appointment');

        showAlert('success', 'Appointment booked successfully!');
        
        // Clear form
        e.target.reset();

        // Update stats and reload appointments
        await loadAppointments();
        updateStatistics();
    } catch (error) {
        console.error('Error booking appointment:', error);
        showAlert('danger', 'Failed to book appointment');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalContent;
    }
};

const loadAppointments = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/appointments?patientId=${currentUser.id}`);
        if (!response.ok) throw new Error('Failed to load appointments');

        const appointments = await response.json();
        const appointmentsList = document.getElementById('appointmentsList');

        if (!appointmentsList) return;

        if (appointments.length === 0) {
            appointmentsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-times"></i>
                    <p>No appointments found</p>
                    <p>Book your first appointment to get started!</p>
                </div>
            `;
            return;
        }

        // Sort by date (newest first)
        appointments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        appointmentsList.innerHTML = appointments.map(apt => `
            <div class="appointment-card">
                <div class="appointment-header">
                    <h4><i class="fas fa-user-md"></i> Dr. ${apt.doctorName}</h4>
                    <span class="badge badge-${getStatusColor(apt.status)}">${apt.status.toUpperCase()}</span>
                </div>
                <div class="appointment-body">
                    <p><strong>Specialty:</strong> ${apt.doctorSpecialty}</p>
                    <p><strong>Date:</strong> ${formatDate(apt.date)} at ${apt.time}</p>
                    <p><strong>Reason:</strong> ${apt.reason}</p>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading appointments:', error);
        showAlert('danger', 'Failed to load appointments');
    }
};

// ==================== MEDICAL RECORDS ====================

const loadMedicalRecords = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/medicalRecords?patientId=${currentUser.id}`);
        if (!response.ok) throw new Error('Failed to load medical records');

        const records = await response.json();
        const recordsList = document.getElementById('recordsList');

        if (!recordsList) return;

        if (records.length === 0) {
            recordsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-file-medical-alt"></i>
                    <p>No medical records found</p>
                    <p>Medical records will appear here after doctor visits</p>
                </div>
            `;
            return;
        }

        // Sort by date (newest first)
        records.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        recordsList.innerHTML = records.map(record => `
            <div class="record-card">
                <div class="record-header">
                    <h4><i class="fas fa-notes-medical"></i> Visit on ${formatDate(record.date)}</h4>
                </div>
                <div class="record-body">
                    <p><strong>Doctor:</strong> Dr. ${record.doctorName}</p>
                    <p><strong>Diagnosis:</strong> ${record.diagnosis}</p>
                    <p><strong>Prescription:</strong> ${record.prescription}</p>
                    ${record.notes ? `<p><strong>Notes:</strong> ${record.notes}</p>` : ''}
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading medical records:', error);
        showAlert('danger', 'Failed to load medical records');
    }
};

// ==================== STATISTICS ====================

const updateStatistics = async () => {
    try {
        const [appointmentsRes, recordsRes] = await Promise.all([
            fetch(`${API_BASE_URL}/appointments?patientId=${currentUser.id}`),
            fetch(`${API_BASE_URL}/medicalRecords?patientId=${currentUser.id}`)
        ]);

        const appointments = await appointmentsRes.json();
        const records = await recordsRes.json();

        const today = new Date().toISOString().split('T')[0];
        
        const upcoming = appointments.filter(apt => 
            (apt.status === 'pending' || apt.status === 'confirmed') && apt.date >= today
        ).length;

        const completed = appointments.filter(apt => apt.status === 'completed').length;

        document.getElementById('upcomingCount').textContent = upcoming;
        document.getElementById('completedCount').textContent = completed;
        document.getElementById('recordsCount').textContent = records.length;
    } catch (error) {
        console.error('Error updating statistics:', error);
    }
};

// ==================== UTILITIES ====================

const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
};

const getStatusColor = (status) => {
    const colors = {
        'pending': 'warning',
        'confirmed': 'success',
        'completed': 'info',
        'cancelled': 'danger'
    };
    return colors[status] || 'secondary';
};

// ==================== INITIALIZE ON LOAD ====================

document.addEventListener('DOMContentLoaded', initDashboard);