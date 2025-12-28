
const roleInput = document.getElementById('role');
const roleOptions = document.querySelectorAll('.role-option');
const patientFields = document.getElementById('patientFields');
const doctorFields = document.getElementById('doctorFields');
const registerForm = document.getElementById('registerForm');
const alertContainer = document.getElementById('alertContainer');
const termsCheckbox = document.getElementById('terms');

if (roleInput && roleOptions.length > 0 && patientFields && doctorFields) {
    const updateRoleUI = (selectedRole) => {
        roleInput.value = selectedRole;

        roleOptions.forEach((option) => {
            if (option.dataset.role === selectedRole) {
                option.classList.add('active');
            } else {
                option.classList.remove('active');
            }
        });

        if (selectedRole === 'doctor') {
            doctorFields.style.display = 'block';
            patientFields.style.display = 'none';

            const specialty = document.getElementById('specialty');
            const license = document.getElementById('license');
            const experience = document.getElementById('experience');
            if (specialty) specialty.required = true;
            if (license) license.required = true;
            if (experience) experience.required = true;

            const dob = document.getElementById('dateOfBirth');
            const gender = document.getElementById('gender');
            const bloodType = document.getElementById('bloodType');
            if (dob) dob.required = false;
            if (gender) gender.required = false;
            if (bloodType) bloodType.required = false;
        } else {
            doctorFields.style.display = 'none';
            patientFields.style.display = 'block';

            const dob = document.getElementById('dateOfBirth');
            const gender = document.getElementById('gender');
            const bloodType = document.getElementById('bloodType');
            if (dob) dob.required = true;
            if (gender) gender.required = true;
            if (bloodType) bloodType.required = true;

            const specialty = document.getElementById('specialty');
            const license = document.getElementById('license');
            const experience = document.getElementById('experience');
            if (specialty) specialty.required = false;
            if (license) license.required = false;
            if (experience) experience.required = false;
        }
    };

    updateRoleUI(roleInput.value || 'patient');

    roleOptions.forEach((option) => {
        option.addEventListener('click', () => {
            const selectedRole = option.dataset.role || 'patient';
            updateRoleUI(selectedRole);
        });
    });
}

document.querySelectorAll('.toggle-password').forEach(button => {
    button.addEventListener('click', function () {
        const input = this.closest('.input-group').querySelector('input');
        const icon = this.querySelector('i');

        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.replace('fa-eye', 'fa-eye-slash');
        } else {
            input.type = 'password';
            icon.classList.replace('fa-eye-slash', 'fa-eye');
        }
    });
});

const showAlert = (type, message) => {
    if (!alertContainer) return;
    alertContainer.innerHTML = `
        <div class="alert alert-${type}">
            ${message}
        </div>
    `;
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

const collectFormData = () => {
    const formData = new FormData(registerForm);
    const role = formData.get('role') || 'patient';

    const baseUser = {
        role,
        firstName: formData.get('firstName')?.trim(),
        lastName: formData.get('lastName')?.trim(),
        email: formData.get('email')?.trim(),
        phone: formData.get('phone')?.trim() || '',
        password: formData.get('password')
    };

    if (role === 'patient') {
        return {
            ...baseUser,
            dateOfBirth: formData.get('dateOfBirth') || '',
            gender: formData.get('gender') || '',
            bloodType: formData.get('bloodType') || ''
        };
    }

    return {
        ...baseUser,
        specialty: formData.get('specialty') || '',
        licenseNumber: formData.get('license')?.trim() || '',
        yearsOfExperience: Number(formData.get('experience') || 0),
        consultationFee: Number(formData.get('consultationFee') || 0),
        bio: formData.get('bio')?.trim() || ''
    };
};

const validateForm = () => {
    const formData = new FormData(registerForm);
    const role = formData.get('role') || 'patient';
    const firstName = formData.get('firstName')?.trim();
    const lastName = formData.get('lastName')?.trim();
    const email = formData.get('email')?.trim();
    const phone = formData.get('phone')?.trim();
    const password = formData.get('password');
    const confirmPassword = formData.get('confirmPassword');

    if (!firstName || firstName.length < 2) {
        showAlert('danger', 'First name must be at least 2 characters.');
        return false;
    }

    if (!lastName || lastName.length < 2) {
        showAlert('danger', 'Last name must be at least 2 characters.');
        return false;
    }

    if (!email) {
        showAlert('danger', 'Email is required.');
        return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showAlert('danger', 'Please enter a valid email address.');
        return false;
    }

    if (!phone) {
        showAlert('danger', 'Phone number is required.');
        return false;
    }

    if (role === 'patient') {
        const dob = formData.get('dateOfBirth');
        const gender = formData.get('gender');
        const bloodType = formData.get('bloodType');

        if (!dob) {
            showAlert('danger', 'Date of birth is required.');
            return false;
        }
        if (!gender) {
            showAlert('danger', 'Please select your gender.');
            return false;
        }
        if (!bloodType) {
            showAlert('danger', 'Please select your blood type.');
            return false;
        }
    }

    if (role === 'doctor') {
        const specialty = formData.get('specialty');
        const license = formData.get('license')?.trim();
        const experience = formData.get('experience');

        if (!specialty) {
            showAlert('danger', 'Please select a specialty.');
            return false;
        }
        if (!license) {
            showAlert('danger', 'Please enter your license number.');
            return false;
        }
        if (experience === '' || Number(experience) < 0) {
            showAlert('danger', 'Please enter your years of experience.');
            return false;
        }
    }

    if (!password || password.length < 6) {
        showAlert('danger', 'Password must be at least 6 characters.');
        return false;
    }

    if (password !== confirmPassword) {
        showAlert('danger', 'Passwords do not match.');
        return false;
    }

    if (termsCheckbox && !termsCheckbox.checked) {
        showAlert('danger', 'You must agree to the Terms of Service and Privacy Policy.');
        return false;
    }
    return true;
};

// Check if email already exists
const checkEmailExists = async (email) => {
    try {
        const response = await fetch(`http://localhost:3000/users?email=${encodeURIComponent(email)}`);
        if (!response.ok) return false;
        const users = await response.json();
        return users && users.length > 0;
    } catch (error) {
        return false;
    }
};

if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        const submitBtn = registerForm.querySelector('button[type="submit"]');
        const originalBtnContent = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registering...';

        const newUser = collectFormData();

        try {
            const emailExists = await checkEmailExists(newUser.email);
            if (emailExists) {
                showAlert('danger', 'An account with this email already exists.');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnContent;
                return;
            }

            const response = await fetch('http://localhost:3000/users', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    ...newUser,
                    createdAt: new Date().toISOString().split('T')[0],
                    isActive: newUser.role === 'doctor' ? false : true
                })
            });

            if (!response.ok) {
                throw new Error('Failed to register user');
            }

            if (newUser.role === 'doctor') {
                showAlert(
                    'success',
                    'Account created successfully. Your profile is pending admin approval before you can log in.'
                );
            } else {
                showAlert('success', 'Account created successfully. Redirecting to login page...');
            }

            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1500);
        } catch (error) {
            showAlert('danger', 'Something went wrong. Please check if your server is running.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnContent;
        }
    });
} 
