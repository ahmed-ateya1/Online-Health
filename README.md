# 🏥 Online Health System

A comprehensive web-based healthcare management platform that connects patients with doctors, enabling online consultations, appointment scheduling, and medical record management.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![JSON Server](https://img.shields.io/badge/JSON_Server-000000?style=flat&logo=json&logoColor=white)

---

## 📋 Table of Contents

- [Features](#-features)
- [User Roles](#-user-roles)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Usage](#-usage)
- [Screenshots](#-screenshots)
- [Technologies Used](#-technologies-used)
- [API Endpoints](#-api-endpoints)
- [Contributing](#-contributing)

---

## ✨ Features

### General Features

- 🔐 User authentication (Login/Register)
- 👥 Multi-role support (Admin, Doctor, Patient)
- 📱 Responsive design for all devices
- 🔔 Toast notifications for user feedback
- 🎨 Modern and clean user interface

### Patient Features

- 📅 Book appointments with doctors
- 👨‍⚕️ View list of available doctors by specialty
- 📋 View personal medical records
- ✏️ Update profile information
- 📊 Track appointment status (Pending/Confirmed/Completed)

### Doctor Features

- 📆 View and manage patient appointments
- ✅ Accept or reject appointment requests
- 💊 Add prescriptions and medical records
- 👥 View patient history and records
- ⏳ Requires admin approval before accessing the system

### Admin Features

- 👨‍💼 Manage all users (Doctors & Patients)
- ✔️ Approve or reject doctor registrations
- 📊 View system statistics and reports
- 🗑️ Delete user accounts
- 📈 Monitor all appointments in the system

---

## 👥 User Roles

| Role        | Description                           | Approval Required |
| ----------- | ------------------------------------- | ----------------- |
| **Admin**   | System administrator with full access | No                |
| **Doctor**  | Healthcare provider                   | Yes (by Admin)    |
| **Patient** | Healthcare seeker                     | No                |

---

## 📁 Project Structure

```
Online-Health/
├── Index.html              # Login page
├── register.html           # Registration page
├── home.html               # Landing page
├── README.md               # Project documentation
│
├── assets/
│   ├── css/
│   │   ├── admin-dashboard.css
│   │   ├── auth.css
│   │   ├── common.css
│   │   ├── doctor-dashboard.css
│   │   ├── home.css
│   │   └── patient-dashboard.css
│   │
│   └── js/
│       ├── admin-dashboard.js
│       ├── data.js              # API & Database operations
│       ├── doctor-dashboard.js
│       ├── login.js
│       ├── patient-dashboard.js
│       ├── register.js
│       └── toast.js             # Notification system
│
├── data/
│   └── db.json                  # JSON Server database
│
└── pages/
    ├── admin/
    │   └── admin-dashboard.html
    ├── doctor/
    │   └── doctor-dashboard.html
    └── patient/
        └── patient-dashboard.html
```

---

## 🚀 Installation

### Prerequisites

- [Node.js](https://nodejs.org/) (v14 or higher)
- [JSON Server](https://www.npmjs.com/package/json-server) (for backend API)
- Modern web browser (Chrome, Firefox, Edge, Safari)

### Steps

1. **Clone the repository**

   ```bash
   git clone https://github.com/your-username/Online-Health.git
   cd Online-Health
   ```

2. **Install JSON Server globally**

   ```bash
   npm install -g json-server
   ```

3. **Start the JSON Server**

   ```bash
   json-server --watch data/db.json --port 3000
   ```

4. **Open the application**
   - Open `home.html` in your browser, or
   - Use a live server extension (recommended)

---

## 💻 Usage

### Default Admin Account

```
Email: admin@gmail.com
Password: 123123
```

### User Flow

1. **Registration**

   - Navigate to the registration page
   - Fill in your details and select your role (Patient/Doctor)
   - Doctors must select their specialty
   - Doctors need admin approval before accessing the system

2. **Login**

   - Enter your email and password
   - You will be redirected to your role-specific dashboard

3. **Patient Dashboard**

   - Update your profile
   - Browse available doctors
   - Book appointments
   - View appointment history
   - Access medical records

4. **Doctor Dashboard**

   - View incoming appointments
   - Accept or reject appointments
   - Add prescriptions for patients
   - Manage patient records

5. **Admin Dashboard**
   - View system statistics
   - Approve/Reject doctor registrations
   - Manage all users
   - View all appointments

---

## 🛠️ Technologies Used

| Technology            | Purpose                       |
| --------------------- | ----------------------------- |
| **HTML5**             | Structure and markup          |
| **CSS3**              | Styling and responsive design |
| **JavaScript (ES6+)** | Client-side functionality     |
| **JSON Server**       | RESTful API backend           |
| **LocalStorage**      | Session management            |
| **Fetch API**         | HTTP requests                 |

---

## 🔌 API Endpoints

The application uses JSON Server running on `http://localhost:3000`

| Method | Endpoint            | Description             |
| ------ | ------------------- | ----------------------- |
| GET    | `/users`            | Get all users           |
| POST   | `/users`            | Create new user         |
| PATCH  | `/users/:id`        | Update user             |
| DELETE | `/users/:id`        | Delete user             |
| GET    | `/appointments`     | Get all appointments    |
| POST   | `/appointments`     | Create appointment      |
| PATCH  | `/appointments/:id` | Update appointment      |
| GET    | `/medicalRecords`   | Get all medical records |
| POST   | `/medicalRecords`   | Create medical record   |

---

## 🩺 Medical Specialties Available

- Cardiology
- Dermatology
- ENT (Ear, Nose, Throat)
- Gastroenterology
- General Practice
- Neurology
- Ophthalmology
- Orthopedics
- Pediatrics
- Psychiatry
- And more...

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a new branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

## 👨‍💻 Authors

- **ITI Team** - _Initial work_

---

## 🙏 Acknowledgments

- Information Technology Institute (ITI)
- All contributors who helped in building this project

---

<p align="center">Made with ❤️ for better healthcare</p>
