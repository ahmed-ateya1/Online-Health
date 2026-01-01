document.addEventListener('DOMContentLoaded', function () {
    const user = DB.getCurrentUser();
    if (user) {
        redirectToDashboard(user.role);
    }
});

function redirectToDashboard(role) {
    const paths = {
        patient: 'pages/patient/patient-dashboard.html',
        doctor: 'pages/doctor/doctor-dashboard.html',
        admin: 'pages/admin/admin-dashboard.html'
    };
    window.location.href = paths[role] || 'index.html';
}

document.getElementById('loginBtn').addEventListener('click', async function () {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
        Toast.error('Please enter email and password');
        return;
    }

    const user = await DB.findUser(email);

    if (!user) {
        Toast.error('User not found. Please register first.');
        return;
    }

    if (user.password !== password) {
        Toast.error('Invalid password');
        return;
    }

    if (user.role === 'doctor' && !user.approved) {
        Toast.warning('Your account is pending admin approval');
        return;
    }

    DB.setCurrentUser(user);
    Toast.success('Login successful! Redirecting...');
    setTimeout(() => redirectToDashboard(user.role), 1000);
});

document.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        document.getElementById('loginBtn').click();
    }
});
