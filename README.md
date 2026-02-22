# Ward Issue Tracking & Grievance System

A professional, MERN-stack application designed for citizen issue reporting and administrative grievance management with an official government aesthetic.

## 🚀 Features

- **Citizen Dashboard**: Report issues with images, track status, and view report history.
- **Officer/Staff Portal**: Manage assigned tasks, update resolution status, and add notes.
- **Admin Control Panel**: Full overview of statistics, user management (Admin/Staff/Citizen), and manual task assignment.
- **Premium UI**: Official government portal design using Merriweather and Inter typography.
- **Secure Auth**: JWT-based authentication with role-specific access control.

---

## 🛠️ Prerequisites

Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18.x or higher)
- [MongoDB](https://www.mongodb.com/try/download/community) (Local instance or MongoDB Atlas)
- [npm](https://www.npmjs.com/) (comes with Node.js)

---

## ⚙️ Backend Configuration

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Environment Variables:
   Create a `.env` file in the `backend/` folder:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/ward_system
   JWT_SECRET=your_secure_secret_key
   NODE_ENV=development
   ```

4. **Seed the Database** (Important for first-run):
   Replaces existing data with default wards and test accounts.
   ```bash
   npm run seed
   ```
   *Note: This creates an Admin account: `admin@example.com` / `password123`*

---

## 💻 Frontend Configuration

1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

---

## ▶️ Running the Application

You need to run both the backend and frontend simultaneously.

### 1. Start the Backend
In the `backend/` directory:
```bash
npm run dev
```
*Runs on [http://localhost:5000](http://localhost:5000)*

### 2. Start the Frontend
In the `frontend/` directory:
```bash
npm run dev
```
*Runs on [http://localhost:5173](http://localhost:5173)*

---

## 🔑 Default Test Accounts
After running `npm run seed`, you can use these credentials:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | admin@example.com | password123 |
| **Staff** | staff1@example.com | password123 |
| **Citizen** | citizen@example.com | password123 |

---

## 📁 Project Structure

- `/backend`: Express API, Mongoose Models, and `seed.js`.
- `/frontend`: React + Vite + Tailwind application.
- `/uploads`: Directory for stored complaint images (auto-created).
