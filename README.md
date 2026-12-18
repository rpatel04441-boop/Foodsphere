# FoodSphere — AI-Powered Restaurant Management System

> **Smarter Dining. Better Management.**

FoodSphere is a full-stack, production-style SaaS restaurant management platform combining POS ordering, table floor management, reservations, GST billing with PDF invoices, recipe-based automated inventory deduction, CRM, staff management, reports/CSV/PDF export, and genuine Python Scikit-learn AI/ML analytics.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide React, Axios
- **Backend:** Java 17+, Spring Boot 3.4.5, Spring Security (JWT + BCrypt), Spring Data JPA, Hibernate, OpenPDF, Apache Commons CSV
- **AI/ML Service:** Python 3.11+, FastAPI, Scikit-learn, Pandas, NumPy, PyMySQL
- **Database:** MySQL 8.0+ / MariaDB 10.4+

---

## Project Structure

```text
FoodSphere/
├── frontend/               # React + Vite + Tailwind CSS SaaS application (18 pages)
│   ├── public/favicon.svg  # Official FoodSphere vector favicon
│   └── src/
│       ├── assets/         # Light & dark vector SVG brand logos
│       ├── components/     # BrandLogo, LoadingScreen, Modal, StatCard, StatusBadge
│       ├── context/        # AuthContext (JWT session & RBAC helpers)
│       ├── hooks/          # useCurrency
│       ├── layouts/        # MainLayout (Navy sidebar + responsive header)
│       ├── pages/          # All 18 functional application pages
│       └── services/       # Axios client + blob PDF/CSV download helper
├── backend/                # Spring Boot REST API
│   ├── src/main/java/com/foodsphere/
│   │   ├── config/         # DataInitializer, RestClientConfig, WebMvcConfig
│   │   ├── controller/     # 14 REST controllers
│   │   ├── dto/            # Java record DTOs with Bean Validation
│   │   ├── entity/         # 18 JPA entities & enums
│   │   ├── exception/      # GlobalExceptionHandler & domain exceptions
│   │   ├── repository/     # 18 Spring Data JPA repositories
│   │   ├── security/       # JWT filter, JwtService, SecurityConfig
│   │   └── service/        # Transactional business, PDF, CSV, and AI proxy services
│   └── pom.xml
├── ai-service/             # Python FastAPI + Scikit-learn ML microservice
│   ├── app/                # Config, PyMySQL db helper, schemas, FastAPI router
│   ├── models/             # Sales forecaster, CF recommender, inventory predictor, insights, AI assistant
│   ├── tests/              # Pytest suite against live DB
│   ├── main.py
│   └── requirements.txt
├── database/
│   ├── schema.sql          # Normalized 18-table schema
│   └── seed.sql            # Realistic menu, tables, recipes, orders, payments & history
├── docs/
│   ├── project-report.md   # Complete BTech CSE minor project report
│   ├── ER-diagram.md       # Mermaid ER diagram & constraints
│   ├── DFD.md              # Level 0, Level 1 & Level 2 DFDs
│   └── API-documentation.md
├── .env.example
└── README.md
```

---

## Setup & Execution Instructions

### 1. Prerequisites
- **Java 17+** (verified on JDK 24) & **Apache Maven 3.9+**
- **Node.js 20+ / 22 LTS** & **npm**
- **Python 3.11+** & **pip**
- **MySQL 8.0+** or **XAMPP MariaDB 10.4+**

### 2. Database Setup (MySQL / MariaDB)
Start MySQL on port `3306`, then import `schema.sql` and `seed.sql` using `utf8mb4`:

```bash
mysql -u root -p --default-character-set=utf8mb4 < database/schema.sql
mysql -u root -p --default-character-set=utf8mb4 foodsphere_db < database/seed.sql
mysql -u root -p --default-character-set=utf8mb4 foodsphere_db < database/migrations/V2__expand_food_catalogue.sql
```

*(For XAMPP on Windows without a root password, omit `-p`.)*

### 3. Configure Environment
Copy `.env.example` to `.env` and set secure values for `JWT_SECRET`, `DB_PASSWORD`, and `FOODSPHERE_INIT_ADMIN_PASSWORD`.

> **Security Note:** Never hardcode production passwords. On startup, `DataInitializer` provisions the initial `ROLE_ADMIN` account from `FOODSPHERE_INIT_ADMIN_PASSWORD` (or generates a secure one-time random password logged once to stdout if left unset).

### 4. Start the Python AI/ML Microservice (`:8000`)

```bash
cd ai-service
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

### 5. Start the Spring Boot Backend (`:8080`)

In PowerShell (example dev startup):
```powershell
cd backend
$env:FOODSPHERE_INIT_ADMIN_PASSWORD="YourSecureAdminPassword!"
mvn spring-boot:run
```
Optional dev demo accounts can also be enabled via `$env:FOODSPHERE_INIT_DEMO_USERS="true"` along with `FOODSPHERE_INIT_MANAGER_PASSWORD` and `FOODSPHERE_INIT_STAFF_PASSWORD`.

### 6. Start the React Frontend (`:5173`)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Running Tests

- **Backend Integration Tests (JUnit + H2):**
  ```bash
  cd backend
  mvn test
  ```
- **AI/ML Service Tests (Pytest against live `foodsphere_db`):**
  ```bash
  cd ai-service
  python -m pytest -v
  ```
- **Frontend Production Build Check:**
  ```bash
  cd frontend
  npm run build
  ```
