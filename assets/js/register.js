
const SPECIALTIES = [
    'General Practice',
    'Internal Medicine',
    'Pediatrics',
    'Cardiology',
    'Dermatology',
    'Neurology',
    'Orthopedics',
    'Ophthalmology',
    'ENT (Ear, Nose, Throat)',
    'Psychiatry',
    'Gynecology',
    'Urology',
    'Oncology',
    'Radiology',
    'Anesthesiology',
    'Surgery',
    'Emergency Medicine',
    'Family Medicine',
    'Endocrinology',
    'Gastroenterology',
    'Pulmonology',
    'Nephrology',
    'Rheumatology',
    'Allergy & Immunology',
    'Physical Therapy'
];

function populateSpecialties() {
    const select = document.getElementById('specialty');
    select.innerHTML = '<option value="">Select Specialty</option>';
    SPECIALTIES.forEach(specialty => {
        const option = document.createElement('option');
        option.value = specialty;
        option.textContent = specialty;
        select.appendChild(option);
    });
}

document.addEventListener('DOMContentLoaded', function () {
    populateSpecialties();
});

document.getElementById('role').addEventListener('change', function () {
    document.getElementById('specialtyGroup').style.display = this.value === 'doctor' ? 'block' : 'none';
    if (this.value === 'doctor') {
        Toast.info('Note: Doctor accounts require admin approval before login.', 5000);
    }
});

document.getElementById('registerBtn').addEventListener('click', async function () {
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const role = document.getElementById('role').value;
    const specialty = document.getElementById('specialty').value;

    if (!name || !email || !password || !confirmPassword || !role) {
        Toast.error('Please fill in all required fields');
        return;
    }
    if (role === 'doctor' && !specialty) {
        Toast.error('Please select your specialty');
        return;
    }
    if (password !== confirmPassword) {
        Toast.error('Passwords do not match');
        return;
    }
    if (password.length < 6) {
        Toast.error('Password must be at least 6 characters');
        return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        Toast.error('Please enter a valid email address');
        return;
    }

    const existingUser = await DB.findUser(email);
    if (existingUser) {
        Toast.error('Email already registered');
        return;
    }

    await DB.addUser({
        name: name,
        email: email,
        password: password,
        role: role,
        approved: role === 'patient',
        specialty: role === 'doctor' ? specialty : null
    });

    const msg = role === 'doctor'
        ? 'Registration successful! Pending admin approval.'
        : 'Registration successful! Redirecting to login...';
    Toast.success(msg);
    setTimeout(() => window.location.href = 'index.html', 2000);
});

document.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        document.getElementById('registerBtn').click();
    }
});
