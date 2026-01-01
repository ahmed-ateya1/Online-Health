// Login Page JavaScript
document.addEventListener('DOMContentLoaded', function () {
    // Check if already logged in
    const user = DB.getCurrentUser();
    if (user) {
        redirectToDashboard(user.role);
    }
});

// Redirect to dashboard based on role
function redirectToDashboard(role) {
    const paths = {
        patient: 'pages/patient/patient-dashboard.html',
        doctor: 'pages/doctor/doctor-dashboard.html',
        admin: 'pages/admin/admin-dashboard.html'
    };
    window.location.href = paths[role] || 'index.html';
}

// Login handler
document.getElementById('loginBtn').addEventListener('click', async function () {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    // Validate
    if (!email || !password) {
        Toast.error('Please enter email and password');
        return;
    }

    // Find user by email
    const user = await DB.findUser(email);

    if (!user) {
        Toast.error('User not found. Please register first.');
        return;
    }

    if (user.password !== password) {
        Toast.error('Invalid password');
        return;
    }

    // Check if doctor is approved
    if (user.role === 'doctor' && !user.approved) {
        Toast.warning('Your account is pending admin approval');
        return;
    }

    // Login successful - save to session and redirect
    DB.setCurrentUser(user);
    Toast.success('Login successful! Redirecting...');
    setTimeout(() => redirectToDashboard(user.role), 1000);
});

// Enter key support
document.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        document.getElementById('loginBtn').click();
    }
});
