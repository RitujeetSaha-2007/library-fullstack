# CampusLib — Full-Stack College Library Portal

A full-stack library management application connecting a **React** frontend to an **Express + MongoDB (Mongoose)** REST API with **bcrypt-hashed password authentication**, **JWT sessions**, and **role-based access control (RBAC)** for **Students** and **Librarians**.

- **Live Demo (Vercel):** https://library-fullstack-mu.vercel.app
- **Repository:** https://github.com/RitujeetSaha-2007/library-fullstack

## Features

- **MongoDB Database (Mongoose):** `User`, `Book`, and `Issue` schemas in `server/src/models/` with automatic seeding and an in-memory fallback when `MONGODB_URI` is not configured.
- **Signup & Login with Hashed Passwords:** Passwords hashed with `bcryptjs` (`saltRounds = 10`) and verified on login, issuing signed JWTs (`POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`).
- **Role-Based Access Control (Stretch Goal):**
  - **Librarians** can add books, update copy counts, delete books, and view/manage all student issues (`403 Forbidden` for students).
  - **Students** can browse/search the catalog, borrow books, view their own issues, and return their borrowed books.
- **React Frontend (`client/`):**
  - Login & Signup UI with quick demo account buttons (`librarian@college.edu` / `Library@123`, `student@college.edu` / `Student@123`)
  - Live KPI strip (`Titles`, `Total Copies`, `Available`, `Active Issues`, `Overdue`)
  - Search & category filter, Borrow/Return actions, and Librarian Add/Edit/Delete controls

## Run Locally

1. **Install dependencies:**
   ```bash
   npm install
   npm --prefix client install
   ```

2. **Configure environment (optional for MongoDB Atlas/local):**
   Copy `.env.example` to `.env` and set `MONGODB_URI` and `JWT_SECRET`.

3. **Run backend and frontend:**
   ```bash
   # Terminal 1 — Express + MongoDB API (port 4000)
   npm run dev

   # Terminal 2 — React Vite dev server (port 5173)
   npm run client:dev
   ```

4. **Run automated tests:**
   ```bash
   npm test
   ```
