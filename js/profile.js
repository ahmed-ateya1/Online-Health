// Profile Page JavaScript
const API_BASE_URL = 'http://localhost:3000';
let currentUser = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', initProfile);

async function initProfile() {
    currentUser = getCurrentUser();

    if (!currentUser || currentUser.role !== 'patient') {
        window.location.href = '../Authentication/login.html';
        return;
    }

    displayUserInfo();
    initEventListeners();
    await loadProfileData();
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
    const profileName = document.getElementById('profileName');
    const profileEmail = document.getElementById('profileEmail');
    const profileAvatar = document.getElementById('profileAvatar');

    const fullName = `${currentUser.firstName} ${currentUser.lastName}`;
    const initials = `${currentUser.firstName[0]}${currentUser.lastName[0]}`.toUpperCase();

    if (userName) userName.textContent = fullName;
    if (userAvatar) userAvatar.textContent = initials;
    if (profileName) profileName.textContent = fullName;
    if (profileEmail) profileEmail.textContent = currentUser.email;
    if (profileAvatar) profileAvatar.textContent = initials;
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

    // Profile form
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', handleProfileUpdate);
    }

    // Medical form
    const medicalForm = document.getElementById('medicalForm');
    if (medicalForm) {
        medicalForm.addEventListener('submit', handleMedicalUpdate);
    }

    // Password form
    const passwordForm = document.getElementById('passwordForm');
    if (passwordForm) {
        passwordForm.addEventListener('submit', handlePasswordChange);
    }
}

// ==================== LOAD PROFILE DATA ====================
async function loadProfileData() {
    try {
        const response = await fetch(`${API_BASE_URL}/users/${currentUser.id}`);
        if (!response.ok) throw new Error('Failed to load profile');

        const user = await response.json();

        // Update personal information form
        document.getElementById('firstName').value = user.firstName || '';
        document.getElementById('lastName').value = user.lastName || '';
        document.getElementById('email').value = user.email || '';
        document.getElementById('phone').value = user.phone || '';
        document.getElementById('address').value = user.address || '';

        // Update medical information form
        document.getElementById('dateOfBirth').value = user.dateOfBirth || '';
        document.getElementById('gender').value = user.gender || '';
        document.getElementById('bloodType').value = user.bloodType || '';
        document.getElementById('allergies').value = user.allergies || '';
        document.getElementById('emergencyContact').value = user.emergencyContact || '';

        // Update header display
        displayUserInfo();
    } catch (error) {
        console.error('Error loading profile:', error);
        showAlert('danger', 'Failed to load profile information');
    }
}

// ==================== UPDATE PROFILE ====================
async function handleProfileUpdate(e) {
    e.preventDefault();

    const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const address = document.getElementById('address').value.trim();

    if (!firstName || !lastName) {
        showAlert('danger', 'First name and last name are required');
        return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalContent = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

    try {
        const response = await fetch(`${API_BASE_URL}/users/${currentUser.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ firstName, lastName, phone, address })
        });

        if (!response.ok) throw new Error('Failed to update profile');

        // Update session storage
        const storage = sessionStorage.getItem('currentUser') ? sessionStorage : localStorage;
        const updatedUser = { ...currentUser, firstName, lastName, phone, address };
        storage.setItem('currentUser', JSON.stringify(updatedUser));
        currentUser = updatedUser;

        displayUserInfo();
        showAlert('success', 'Personal information updated successfully!');
    } catch (error) {
        console.error('Error updating profile:', error);
        showAlert('danger', 'Failed to update profile. Please try again.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalContent;
    }
}

// ==================== UPDATE MEDICAL INFO ====================
async function handleMedicalUpdate(e) {
    e.preventDefault();

    const dateOfBirth = document.getElementById('dateOfBirth').value;
    const gender = document.getElementById('gender').value;
    const bloodType = document.getElementById('bloodType').value;
    const allergies = document.getElementById('allergies').value.trim();
    const emergencyContact = document.getElementById('emergencyContact').value.trim();

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalContent = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

    try {
        const response = await fetch(`${API_BASE_URL}/users/${currentUser.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dateOfBirth, gender, bloodType, allergies, emergencyContact })
        });

        if (!response.ok) throw new Error('Failed to update medical info');

        // Update session storage
        const storage = sessionStorage.getItem('currentUser') ? sessionStorage : localStorage;
        const updatedUser = { ...currentUser, dateOfBirth, gender, bloodType, allergies, emergencyContact };
        storage.setItem('currentUser', JSON.stringify(updatedUser));
        currentUser = updatedUser;

        showAlert('success', 'Medical information updated successfully!');
    } catch (error) {
        console.error('Error updating medical info:', error);
        showAlert('danger', 'Failed to update medical information. Please try again.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalContent;
    }
}

// ==================== CHANGE PASSWORD ====================
async function handlePasswordChange(e) {
    e.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;

    // Validation
    if (!currentPassword || !newPassword || !confirmNewPassword) {
        showAlert('danger', 'All password fields are required');
        return;
    }

    if (newPassword.length < 6) {
        showAlert('danger', 'New password must be at least 6 characters long');
        return;
    }

    if (newPassword !== confirmNewPassword) {
        showAlert('danger', 'New passwords do not match');
        return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalContent = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Changing...';

    try {
        // First verify current password
        const verifyResponse = await fetch(
            `${API_BASE_URL}/users?id=${currentUser.id}&password=${encodeURIComponent(currentPassword)}`
        );
        const users = await verifyResponse.json();

        if (users.length === 0) {
            showAlert('danger', 'Current password is incorrect');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalContent;
            return;
        }

        // Update password
        const response = await fetch(`${API_BASE_URL}/users/${currentUser.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: newPassword })
        });

        if (!response.ok) throw new Error('Failed to change password');

        // Clear form
        document.getElementById('currentPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmNewPassword').value = '';

        showAlert('success', 'Password changed successfully!');
    } catch (error) {
        console.error('Error changing password:', error);
        showAlert('danger', 'Failed to change password. Please try again.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalContent;
    }
}

// ==================== ALERTS ====================
function showAlert(type, message) {
    const alertContainer = document.getElementById('alertContainer');
    if (!alertContainer) {
        // Create floating alert if container doesn't exist
        const floatingAlert = document.createElement('div');
        floatingAlert.className = `alert alert-${type}`;
        floatingAlert.innerHTML = message;
        floatingAlert.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 9999; padding: 15px 20px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); max-width: 400px;';

        document.body.appendChild(floatingAlert);

        setTimeout(() => {
            floatingAlert.remove();
        }, 3000);
        return;
    }

    alertContainer.innerHTML = `
        <div class="alert alert-${type}">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'danger' ? 'exclamation-circle' : 'info-circle'}"></i>
            ${message}
        </div>
    `;

    window.scrollTo({ top: 0, behavior: 'smooth' });

    setTimeout(() => {
        alertContainer.innerHTML = '';
    }, 5000);
}
