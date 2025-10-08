# CityZen - A Progressive Web App for Civic Issue Reporting

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react)
![Firebase](https://img.shields.io/badge/Firebase-10.0-FFCA28?logo=firebase)
![Vite](https://img.shields.io/badge/Vite-7.1-646CFF?logo=vite)

CityZen is a full-stack Progressive Web App (PWA) designed to bridge the gap between citizens and municipal authorities. It provides a transparent, real-time platform for reporting, tracking, and resolving civic issues like potholes, garbage collection delays, and broken streetlights.

**Live Demo:** https://cityzen-app.onrender.com

---

## 🌟 Key Features

The application is built with a sophisticated multi-role architecture, ensuring that the right information gets to the right people efficiently.

#### 👥 Multi-Role System
* **Citizen Portal:** Users can register, log in, submit detailed complaints with photo evidence, and track the status of their submissions in real-time.
* **Admin Panel:** Admins can manage the entire system, verify new complaints, and oversee user roles and departments.
* **Department Head Dashboard:** Each department head can view complaints specifically assigned to their department, monitor worker activity, and assign tasks to their team.
* **Worker Field App:** Workers receive a list of tasks assigned directly to them, can view issue details, get directions, and mark tasks as complete.

#### ♻️ End-to-End Complaint Lifecycle
1.  **Submission & AI Classification:** A citizen submits a complaint with a description and photo. Google's Gemini AI automatically analyzes the submission to classify it into the correct municipal department.
2.  **Admin Verification:** An admin verifies the legitimacy of the complaint and confirms/corrects the AI's classification before forwarding it.
3.  **Department Assignment:** The relevant Department Head sees the verified complaint and assigns it to an available worker from their specific department.
4.  **Resolution:** The assigned worker is notified, travels to the location, resolves the issue, and marks the task as complete.
5.  **Tracking:** The status of the complaint is updated in real-time at every stage, visible to relevant parties.

#### ✨ Additional Features
* **AI-Powered Categorization:** Uses the Google Gemini API for intelligent, automated classification of new issues based on text and image analysis.
* **Third-Party Image Hosting:** Utilizes Cloudinary for robust and scalable image uploads.
* **Department-Based User Management:** A comprehensive system for creating users and assigning them to specific roles and departments.
* **Secure Authentication:** Full user registration, login, and password reset functionality powered by Firebase Authentication.
* **Real-time Database:** Built on Firebase Firestore for instant data synchronization across all user dashboards.
* **Role-Based Access Control:** Users can only see the data and dashboards relevant to their role and/or department.

---

## 📸 Screenshots

A visual tour of CityZen in action across its different roles and functionalities.

### Citizen Portal

**Complaint Submission:**
![Citizen Complaint Form Example](./screenshots/citizen_form.png)
_Citizens can easily submit issues with detailed descriptions and image uploads._

**Complaint Tracking:**
![Citizen Tracking Dashboard Example](./screenshots/citizen_tracking.png)
_View the real-time status and history of all submitted complaints._

### Admin Panel

**Complaint Verification & Forwarding:**
![Admin Complaint Verification Example](./screenshots/admin_complaints.png)
_Admins review new submissions, confirm AI classification, and forward to departments._

**User & Department Management:**
![Admin User Management Example](./screenshots/admin_user_management.png)
_Admins manage user accounts, roles, and get an overview of department staffing._

### Department Head Dashboard

**Department-Specific Task Assignment:**
![Department Head Dashboard Example](./screenshots/depthead_dashboard.png)
_Department heads view verified complaints for their specific department and assign them to workers._

### Worker Field App

**Assigned Task Management:**
![Worker Dashboard Example](./screenshots/worker_dashboard.png)
_Workers see tasks assigned to them, access details, get directions, and update status._

---

## 🛠️ Tech Stack

* **Frontend:** React 18, Vite
* **Backend & Database:** Firebase (Authentication, Firestore)
* **AI Classification:** Google Gemini API
* **Image Hosting:** Cloudinary API
* **Routing:** React Router
* **Styling:** Plain CSS with a custom, modern theme

---

## 🚀 Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites
* Node.js (v20.x or later)
* An active Firebase project with Authentication and Firestore enabled.
* A Cloudinary account for image hosting.
* A Google Gemini API key.

### Installation & Setup

1.  **Clone the repository:**
    ```sh
    git clone https://github.com/Victor-dev18/Cityzen-app
    cd cityzen-app
    ```
2.  **Install NPM packages:**
    ```sh
    npm install
    ```
3.  **Set up your environment variables:**
    * Create a file named `.env` in the root of your project.
    * Add the following variables, replacing the placeholders with your actual API keys and credentials:
        ```env
        # Get these from your Firebase project settings
        VITE_FIREBASE_API_KEY=your-firebase-api-key
        VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
        VITE_FIREBASE_PROJECT_ID=your-app-id
        VITE_FIREBASE_STORAGE_BUCKET=your-app.appspot.com
        VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
        VITE_FIREBASE_APP_ID=your-app-id


        # Get this from Google AI Studio
        VITE_GEMINI_API_KEY=YOUR_GEMINI_API_KEY

        # Get these from your Cloudinary Dashboard
        VITE_CLOUDINARY_CLOUD_NAME=YOUR_CLOUD_NAME
        VITE_CLOUDINARY_UPLOAD_PRESET=YOUR_UPLOAD_PRESET
        ```
    * **Important:** Make sure your `firebase.js` file is updated to read these environment variables instead of having the keys hard-coded.

4.  **Run the development server:**
    ```sh
    npm run dev
    ```
    The application will be available at `http://localhost:5173`.

---

## 🔮 Future Work

* **Citizen Feedback:** Allow citizens to "close the loop" by confirming a resolution or reopening a ticket.
* **Analytics Dashboard:** Create a high-level view for admins to see complaint hotspots on a map, average resolution times, and department performance.
* **Real-time Notifications:** Implement push notifications to alert workers and department heads of new assignments.

---

## 📄 License

This project is licensed under the MIT License.
