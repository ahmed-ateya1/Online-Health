const loginForm = document.getElementById('loginForm');
const loginAlertContainer = document.getElementById('alertContainer');
const togglePasswordBtn = document.getElementById('togglePassword');
const passwordInput = document.getElementById('password');

const showLoginAlert = (type, message) => {
    if (!loginAlertContainer) return;
    loginAlertContainer.innerHTML = `
        <div class="alert alert-${type}">
            ${message}
        </div>
    `;
};

if (togglePasswordBtn && passwordInput) {
    togglePasswordBtn.addEventListener('click', () => {
        const isPassword = passwordInput.type === 'password';
        passwordInput.type = isPassword ? 'text' : 'password';
        togglePasswordBtn.querySelector('i').classList.toggle('fa-eye');
        togglePasswordBtn.querySelector('i').classList.toggle('fa-eye-slash');
    });
}

const validateLoginForm = () => {
    const email = document.getElementById('email')?.value.trim();
    const password = document.getElementById('password')?.value;

    if (!email || !password) {
        showLoginAlert('danger', 'Email and password are required.');
        return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showLoginAlert('danger', 'Please enter a valid email address.');
        return false;
    }

    return true;
};

const redirectByRole = (user) => {
    if (!user || !user.role) {
        window.location.href = '../index.html';
        return;
    }

    switch (user.role) {
        case 'admin':
            window.location.href = '../admin/index.html';
            break;
        case 'doctor':
            window.location.href = '../doctor/index.html';
            break;
        case 'patient':
            window.location.href = '../patient/dashboard.html';
            break;
        default:
            window.location.href = '../index.html';
    }
};

if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!validateLoginForm()) return;

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe')?.checked;

        const submitBtn = loginForm.querySelector('button[type="submit"]');
        const originalBtnContent = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';

        try {
            const response = await fetch(`http://localhost:3000/users?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`);

            if (!response.ok) {
                throw new Error('Failed to login');
            }

            const users = await response.json();

            if (!users || users.length === 0) {
                showLoginAlert('danger', 'Invalid email or password.');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnContent;
                return;
            }

            const user = users[0];

            if (user.role === 'doctor' && !user.isActive) {
                showLoginAlert('warning', 'Your account is pending admin approval. You cannot log in yet.');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnContent;
                return;
            }

            if (user.isActive === false) {
                showLoginAlert('danger', 'Your account is inactive. Please contact support.');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnContent;
                return;
            }

            const storage = rememberMe ? window.localStorage : window.sessionStorage;
            storage.setItem('currentUser', JSON.stringify({
                id: user.id,
                role: user.role,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email
            }));

            showLoginAlert('success', 'Login successful. Redirecting...');

            setTimeout(() => {
                redirectByRole(user);
            }, 800);
        } catch (error) {
            console.error(error);
            showLoginAlert('danger', 'Something went wrong. Please check if your server is running.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnContent;
        }
    });
}
