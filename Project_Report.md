# A Project Report on
# "Placement Management System (PMC)"

**In fulfillment of the requirement for the Software Development Project**

---

## INDEX
1. [Introduction](#1-introduction)
2. [Requirement Analysis](#2-requirement-analysis)
3. [Logical Design](#3-logical-design)
4. [Physical Design](#4-physical-design)
5. [Implementation](#5-implementation)
6. [Testing](#6-testing)
7. [Limitations / Constraints](#7-limitations--constraints)
8. [Future Enhancement / Path-A-Head](#8-future-enhancement--path-a-head)
9. [Bibliography / Appendix](#9-bibliography--appendix)

---

## 1. INTRODUCTION

### 1.1 Brief Idea About the Project
The project is a web-based **Placement Management System (PMC)** designed to streamline and automate the campus recruitment process for educational institutions. Its primary aim is to reduce manual administrative tasks, minimize paperwork, and improve the overall efficiency of the placement workflow. The system manages key operations such as company registration, job postings, student registration, application tracking, and interview scheduling.

It supports multiple user roles, including **Admin (Placement Cell), Companies, and Students**, each with specific access and functionalities. Companies can easily create and manage job openings and track applicants, while students can register, build their profiles, apply for jobs, and track their interview schedules.

### 1.2 Objective of the Project
* **Paperless Operation:** Eliminate the need for traditional paperwork in the recruitment process, reducing storage challenges and ensuring quick access to student and job-related records.
* **Automation:** Automate key tasks such as job posting, application tracking, and interview scheduling to minimize human effort and reduce errors.
* **User-Friendly Management:** Provide an intuitive interface for managing users, job openings, applications, and student profiles, ensuring smooth navigation.
* **Comprehensive Data Handling:** Enable efficient tracking and management of all placement-related data to support informed decision-making.

### 1.3 Scope of the Project
* Maintain comprehensive information about admins, companies, job postings, students, and application records.
* Allow administrators to manage the platform with view, edit, delete, and update functionalities across all entities.
* Provide a user-friendly, responsive web interface for students and companies to manage the entire recruitment lifecycle.
* Enable role-based access control for different users (Admin, Company, Student), ensuring secure and controlled system access.

### 1.4 Existing System
In many institutions, managing placement activities manually is time-consuming and inefficient. Institutions face challenges handling job postings, student applications, interview schedules, and communication effectively. Traditional methods (notice boards, spreadsheets, email-based applications) lead to confusion, data loss, delays, and miscommunication.

### 1.5 Proposed System
The proposed system is designed to overcome the limitations of manual placement processes. This **web-based Placement Management System** efficiently manages all core operations, including user management, job postings, student applications, and interview scheduling.

**Key Features:**
* Role-based access control (Admin, Student, Company).
* Job posting and vacancy management by Companies.
* Student registration, profile building, and application tracking.
* Centralized dashboard for Admins to monitor and manage placement activities, companies, and interviews.

### 1.6 Platform used (Hardware & Software)
**Software Specifications:**
* **Front End:** Next.js (React Framework), TypeScript, Tailwind CSS
* **Back End:** Next.js API Routes (Node.js environment)
* **Database:** Supabase (PostgreSQL)
* **Operating System:** Windows 10 and above / macOS / Linux
* **Web Browser:** Google Chrome, Firefox, Safari

**Hardware Specifications (Minimum for Development/Hosting):**
* Minimum 4 GB RAM (8 GB Recommended)
* Dual Core Processor or Higher
* 10 GB Hard Disk Space

---

## 2. Requirement Analysis

### 2.1 Introduction
Requirement analysis involves identifying the needs of users, analyzing the limitations of the existing manual process, and defining the functional and non-functional requirements for the proposed system.

### 2.2 Tools Used for Requirement Gathering
* **Examining the Current System:** Analyzed existing manual placement processes.
* **Interviewing:** Conducted discussions with placement officers and students.
* **Observation:** Observed activities within the institution to identify practical system requirements.

### 2.3 Problems in Existing System
* Requires extensive manpower to manage job postings and applications.
* Time-consuming and prone to delays in scheduling and communication.
* Consumes a large volume of paperwork and manual spreadsheet tracking.
* Lack of a centralized system leads to poor tracking of applications.

### 2.4 Conclusion
The requirement analysis highlighted the necessity of a web-based placement system to overcome manual limitations, improve efficiency, and streamline the recruitment process.

---

## 3. Logical Design

### 3.1 Introduction
The logical design phase creates a conceptual framework, defining how data flows, relationships between entities, and user interactions.

### 3.2 DFD (Data Flow Diagram)
*(Conceptual overview)*
* **Level 0:** Student / Company / Admin interact with the Central Placement System.
* **Level 1:** Processes include Manage Users, Manage Jobs, Manage Applications, and Manage Interviews.

### 3.3 ER Diagram
Key Entities and Relationships:
* **Users:** Stores authentication data (Admin, Student, Company roles).
* **Companies:** Details like company name, website, industry.
* **Jobs:** Linked to Companies; contains job title, description, requirements.
* **Applications:** Links Students to Jobs; tracks status (Applied, Shortlisted, Selected, Rejected).
* **Interviews:** Links Applications/Students to scheduled interview slots.

### 3.4 Use Case Diagram
* **Student:** Register, Manage Profile, Search Jobs, Apply for Jobs, View Interviews.
* **Company:** Register, Post Jobs, View Applicants, Schedule Interviews, Update Status.
* **Admin:** Manage Companies, Manage Students, Manage Jobs, View Reports, Global Settings.

### 3.5 Activity Diagram
*(Example: Application Process)*
1. Student logs in -> Browses Jobs -> Clicks Apply.
2. System checks eligibility -> Submits application to Database.
3. Company logs in -> Views Application -> Shortlists -> Schedules Interview.

---

## 4. Physical Design

### 4.1 Introduction
Translates logical design into concrete implementation: database structure, module design, and UI interfaces.

### 4.2 Database design
**Normalized Tables (PostgreSQL / Supabase):**
1. **users:** id, email, role, created_at
2. **student_profiles:** user_id, full_name, roll_number, course, batch, resume_url
3. **company_profiles:** user_id, company_name, description, website, location
4. **jobs:** id, company_id, title, description, salary, deadline, status
5. **applications:** id, job_id, student_id, status, applied_at
6. **interviews:** id, application_id, interview_date, link, status

### 4.3 Module Design
* **Authentication Module:** Next.js Auth / Supabase Auth handling login, signup, and callbacks (`/auth/callback`).
* **Admin Panel (`/admin`):** Dashboard to manage companies, students, and overall interviews.
* **Company Panel (`/company`):** Interfaces to manage job postings and applicants.
* **Student Panel (`/student`):** Dashboard to manage profile, view available jobs, and track applications/interviews.

### 4.4 Input/Output Design
* **Inputs:** Login forms, job posting forms, student profile forms (Next.js client components).
* **Outputs:** Dashboards, tabular data for applicants, interview schedules, status indicators.

### 4.5 Conclusion
The physical design ensures a robust modular architecture tailored to different user roles, utilizing Next.js for a responsive front-end and Supabase for reliable data storage.

---

## 5. Implementation

### 5.1 Introduction
The implementation phase involves coding and deploying the Placement Management System using modern web technologies (Next.js, React, TypeScript, Tailwind CSS, Supabase).

### 5.2 Process Description
* **Authentication:** Secure JWT-based session management using Supabase Auth.
* **Routing:** Next.js App Router utilizes grouped routes (`(dashboard)`, `(auth)`) to isolate layouts and enforce role-based access.
* **Data Fetching:** API routes (`/api/interviews`, `/api/applications`) and direct Supabase client queries secure data access based on Row Level Security (RLS).

### 5.3 Output & report
The application renders dynamic, responsive dashboards with real-time or server-side rendered data, providing instant feedback on applications and interviews.

---

## 6. Testing

### 6.1 Introduction
Testing ensures reliability and functionality across Admin, Company, and Student workflows.

### 6.2 Types of Testing Performed
* **Functionality Testing:** Validating that applications can be submitted, jobs posted, and interviews scheduled correctly.
* **Role-Based Access Testing:** Ensuring Students cannot access Company routes, and Companies cannot access Admin routes.
* **User Interface Testing:** Validating responsive design across desktop and mobile devices using Tailwind CSS.

---

## 7. Limitations / Constraints
* **Integration limits:** The system currently relies on manual interview scheduling and lacks automated video-call generation (e.g., auto-generating Zoom/Meet links).
* **Notification System:** Advanced real-time push notifications or SMS integrations may not be fully implemented yet, relying primarily on dashboard updates.

---

## 8. Future Enhancement / Path-A-Head
* **AI-Based Job Recommendations:** Suggesting jobs to students based on their profile and skills.
* **Automated Email/SMS Alerts:** Notifying students instantly when an interview is scheduled or application status changes.
* **Advanced Analytics Dashboard:** Providing placement officers with graphical reports on placement statistics, average packages, and hiring trends.

---

## 9. Bibliography / Appendix

**References:**
* Next.js Documentation: https://nextjs.org/docs
* Supabase Documentation: https://supabase.com/docs
* React.js Documentation: https://react.dev/
* Tailwind CSS: https://tailwindcss.com/
