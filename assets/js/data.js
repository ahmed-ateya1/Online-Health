const API_URL = 'http://localhost:3000';
const DB = {
    async getUsers() {
        const res = await fetch(`${API_URL}/users`);
        return res.json();
    },

    async findUser(email) {
        const users = await this.getUsers();
        return users.find(u => u.email.toLowerCase() === email.toLowerCase());
    },

    async addUser(user) {
        user.createdAt = new Date().toISOString();
        const res = await fetch(`${API_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(user)
        });
        return res.json();
    },

    async updateUser(userId, data) {
        const res = await fetch(`${API_URL}/users/${userId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return res.json();
    },

    async deleteUser(userId) {
        await fetch(`${API_URL}/users/${userId}`, { method: 'DELETE' });
    },

    async getDoctors(includeUnapproved = false) {
        const users = await this.getUsers();
        return users.filter(u => u.role === 'doctor' && (includeUnapproved || u.approved));
    },

    async getPatients() {
        const users = await this.getUsers();
        return users.filter(u => u.role === 'patient');
    },

    getCurrentUser() {
        return JSON.parse(localStorage.getItem('currentUser') || 'null');
    },

    setCurrentUser(user) {
        localStorage.setItem('currentUser', JSON.stringify(user));
    },

    logout() {
        localStorage.removeItem('currentUser');
    },

    async getAppointments() {
        const res = await fetch(`${API_URL}/appointments`);
        return res.json();
    },

    async addAppointment(apt) {
        apt.createdAt = new Date().toISOString();
        const res = await fetch(`${API_URL}/appointments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(apt)
        });
        return res.json();
    },

    async updateAppointment(aptId, data) {
        const res = await fetch(`${API_URL}/appointments/${aptId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return res.json();
    },

    async getMedicalRecords() {
        const res = await fetch(`${API_URL}/medicalRecords`);
        return res.json();
    },

    async addMedicalRecord(record) {
        record.createdAt = new Date().toISOString();
        const res = await fetch(`${API_URL}/medicalRecords`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(record)
        });
        return res.json();
    },

    // Notifications
    async getNotifications() {
        const res = await fetch(`${API_URL}/notifications`);
        return res.json();
    },

    async getUserNotifications(userId) {
        const notifications = await this.getNotifications();
        return notifications.filter(n => n.userId === userId);
    },

    async addNotification(notification) {
        notification.createdAt = new Date().toISOString();
        const res = await fetch(`${API_URL}/notifications`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(notification)
        });
        return res.json();
    },

    async markNotificationRead(notificationId) {
        const res = await fetch(`${API_URL}/notifications/${notificationId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ read: true })
        });
        return res.json();
    },

    async deleteNotification(notificationId) {
        await fetch(`${API_URL}/notifications/${notificationId}`, { method: 'DELETE' });
    },

    // Doctor Availability
    async getDoctorAvailability(doctorId) {
        const res = await fetch(`${API_URL}/availability?doctorId=${doctorId}`);
        return res.json();
    },

    async setDoctorAvailability(availability) {
        // Check if availability already exists for this doctor and day
        const existing = await this.getDoctorAvailability(availability.doctorId);
        const existingSlot = existing.find(a => a.date === availability.date && a.startTime === availability.startTime);

        if (existingSlot) {
            // Update existing
            const res = await fetch(`${API_URL}/availability/${existingSlot.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(availability)
            });
            return res.json();
        } else {
            // Create new
            availability.createdAt = new Date().toISOString();
            const res = await fetch(`${API_URL}/availability`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(availability)
            });
            return res.json();
        }
    },

    async deleteDoctorAvailability(availabilityId) {
        await fetch(`${API_URL}/availability/${availabilityId}`, { method: 'DELETE' });
    },

    async getAvailableSlots(doctorId, date) {
        const availability = await this.getDoctorAvailability(doctorId);
        const appointments = await this.getAppointments();

        // Get doctor's available slots for the date
        const daySlots = availability.filter(a => a.doctorId === doctorId && a.date === date);

        // Get booked appointments for this doctor on this date
        const bookedTimes = appointments
            .filter(a => a.doctorId === doctorId && a.date === date && a.status !== 'cancelled')
            .map(a => a.time);

        // Filter out booked slots
        return daySlots.filter(slot => !bookedTimes.includes(slot.startTime));
    },

    async isSlotAvailable(doctorId, date, time) {
        const appointments = await this.getAppointments();
        const conflicting = appointments.find(a =>
            a.doctorId === doctorId &&
            a.date === date &&
            a.time === time &&
            a.status !== 'cancelled'
        );
        return !conflicting;
    }
};
