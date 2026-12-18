# FoodSphere — AI-Powered Restaurant Management System
## BTech CSE Minor Project Report

**Official Title:** FoodSphere – AI-Powered Restaurant Management System  
**Tagline:** *Smarter Dining. Better Management.*

---

## 1. Project Introduction

Modern restaurants operate across tightly coupled workflows: table turnover, kitchen order orchestration, GST-compliant point-of-sale (POS) billing, perishable ingredient inventory, customer loyalty management, staff administration, and financial reporting. Traditional standalone billing tools isolate these workflows, forcing managers to reconcile stock manually, miss early ingredient shortages, and rely on guesswork for menu promotions and demand planning.

**FoodSphere** is a full-stack, AI-powered SaaS restaurant management platform engineered with **React.js + Vite + Tailwind CSS**, **Java Spring Boot + Spring Security + Spring Data JPA**, **MySQL / MariaDB**, and a dedicated **Python FastAPI + Scikit-learn + Pandas** AI/ML microservice.

---

## 2. Problem Statement

Conventional restaurant software suffers from four critical operational gaps:
1. **Disconnected Billing & Inventory:** Completing a sale rarely updates raw ingredient stock automatically based on dish recipes, leading to hidden wastage, unexpected stockouts, and duplicate deductions.
2. **Manual Financial & POS Errors:** Static spreadsheets or non-transactional billing allow duplicate invoicing, inconsistent GST calculation, and weak role access control over sensitive staff salaries and settings.
3. **Lack of Demand & Inventory Forecasting:** Managers lack data-driven predictions of upcoming daily revenue, impending ingredient stockouts, peak dining hours, and slow-moving menu dishes.
4. **High Friction in Operational Reporting:** Extracting quick answers (e.g., today's sales, best-selling dish, or low-stock ingredients) requires digging through multiple static tables.

---

## 3. Objectives

- Design a **3NF-normalized MySQL relational schema** (18 tables) with strict referential integrity, decimal monetary precision, and audit logging.
- Build a **stateless JWT + BCrypt role-based Spring Boot REST API** enforcing `ADMIN`, `MANAGER`, and `STAFF` authorization boundaries.
- Implement **transactional POS order & billing workflows** with configurable GST rates, duplicate-billing locks, PDF invoice generation, and idempotent **recipe-based automatic inventory deduction**.
- Develop a genuine **Python FastAPI AI/ML microservice** powered by Scikit-learn, Pandas, and NumPy for sales forecasting, item-based food recommendations, inventory shortage prediction, business insights, and a safe parameterized **FoodSphere AI Assistant**.
- Deliver an original, commercially styled **React + Tailwind SaaS interface** spanning 18 operational pages with custom FoodSphere light/dark vector SVG logos and interactive Recharts visualizations.

---

## 4. Scope

FoodSphere covers end-to-end restaurant operations for single-branch fine-dining, casual bistro, and quick-service venues supporting Dine-In, Takeaway, and Delivery channels:
- **Role-Based Portal Access:** Admin, Manager, and Staff authentication, user provisioning, profile management, and password validation.
- **Floor & Reservation Control:** Visual floor layout across hall sections, table capacity validation, reservation overlap checking, and one-click seating.
- **Menu, Orders & POS Billing:** Category/dietary filters, image uploads, recipe ingredient mapping, live order queue progression, Cash/UPI/Card settlement, printable receipts, and downloadable PDF tax invoices.
- **Inventory & Suppliers:** Multi-supplier tracking, low-stock threshold alerts, manual restock/waste/adjustment ledgers, and automated consumption on order completion.
- **CRM, Staff & Reporting:** Customer loyalty points & order history, role-protected employee payroll, date-filtered analytics, CSV exports, and branded PDF business reports.
- **Artificial Intelligence:** Scikit-learn time-series revenue prediction, cosine-similarity collaborative filtering recommendations, stock depletion forecasting, promotion generation, and natural-language Q&A via **FoodSphere AI**.

---

## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide React, Axios |
| **Backend** | Java 17+ (compiled on JDK 24 targeting release 17), Spring Boot 3.4.5, Spring Security (JWT + BCrypt), Spring Data JPA, Hibernate 6, Bean Validation, OpenPDF 2.0.3, Apache Commons CSV |
| **AI/ML Service** | Python 3.13, FastAPI, Uvicorn, Scikit-learn, Pandas, NumPy, PyMySQL |
| **Database** | MySQL 8 / MariaDB 10.4+ (InnoDB, `utf8mb4_unicode_ci`) |
| **Testing** | JUnit 5, SpringBootTest + MockMvc + H2, Pytest + FastAPI TestClient, Live Browser E2E Verification |

---

## 6. System Architecture

```mermaid
flowchart TB
    Client["React.js + Vite + Tailwind Frontend (:5173)"]
    Gateway["Spring Boot REST API & Security Layer (:8080)"]
    AI["Python FastAPI + Scikit-learn AI Service (:8000)"]
    DB[("MySQL / MariaDB Database: foodsphere_db (:3306)")]
    PDF["OpenPDF & Commons CSV Generators"]
    FS[("Local Image Storage (/uploads)")]

    Client -->|"REST JSON + Bearer JWT"| Gateway
    Gateway -->|"JPA / Hibernate Transactions"| DB
    Gateway -->|"HTTP Proxy (/api/ai/*)"| AI
    Gateway -->|"Binary Streams"| PDF
    Gateway -->|"Multipart Dish Images"| FS
    AI -->|"Read-Only Parameterized SQL (PyMySQL)"| DB
```

---

## 7. Entity Relationship Diagram & Database Schema

The complete Mermaid ER diagram and constraint design are documented in [ER-diagram.md](./ER-diagram.md).  
DDL and seed scripts reside in [database/schema.sql](../database/schema.sql) and [database/seed.sql](../database/seed.sql).

**Core Normalized Tables (18):**  
`roles`, `users`, `employees`, `customers`, `food_categories`, `food_items`, `restaurant_tables`, `reservations`, `orders`, `order_items`, `payments`, `suppliers`, `ingredients`, `recipes`, `inventory_transactions`, `sales_history`, `audit_logs`, and `app_settings`.

---

## 8. Data Flow Diagrams (DFD Level 0, 1 & 2)

Complete Mermaid Level 0 Context Diagram, Level 1 Subsystem DFD, and Level 2 Order-Billing-Deduction DFD are documented in [DFD.md](./DFD.md).

---

## 9. Module Descriptions

1. **Authentication & Security Module (`AuthController`, `JwtService`, `SecurityConfig`):** Issues signed HS256 JWT tokens, enforces BCrypt strength-12 password hashing, validates strong passwords, restricts registration/settings/audit logs to `ADMIN` and staff payroll to `ADMIN`/`MANAGER`, and bootstraps the initial admin securely from environment variables (`DataInitializer`).
2. **Menu & Recipe Module (`MenuController`, `MenuService`):** Full dish CRUD, 5 seeded categories (`Starters`, `Main Course`, `Fast Food`, `Beverages`, `Desserts`), dietary & availability filters, image uploads, and per-dish ingredient BOM recipes.
3. **Order & Floor Operations (`OrderController`, `TableController`, `ReservationController`):** Unique order numbering (`FS-YYYYMMDD-XXXXXX`), table occupation/release lifecycle, time-slot conflict checks on reservations, and status progression (`PENDING` → `CONFIRMED` → `PREPARING` → `READY` → `SERVED` → `COMPLETED` / `CANCELLED`).
4. **POS Billing & Invoicing (`PaymentController`, `PaymentService`):** Transactional payment settlement with configurable GST rate (`app_settings.gst_rate`), masked card reference enforcement, `UNIQUE(order_id)` duplicate-billing prevention, loyalty points awarding, printable browser receipts, and OpenPDF invoice PDF export.
5. **Inventory & Supply Chain (`InventoryController`, `InventoryService`):** Pessimistic locking during stock adjustments and automated recipe deductions when orders complete (`inventory_deducted` idempotent guard), logging every change to `inventory_transactions`.
6. **CRM, Staff & Reports (`CustomerController`, `StaffController`, `ReportController`):** Customer spending/order history, employee salary records, multi-dimensional sales/food/category/inventory/payment reports with CSV and PDF export.

---

## 10. AI & Machine Learning Algorithms

1. **AI Sales Prediction (`models/sales_forecaster.py`):** Merges `sales_history` with live today's `orders`. Constructs cyclical calendar features (`sin(2π·dow/7)`, `cos(2π·dow/7)`), weekend indicator, `day_index`, and 7-day rolling revenue mean; trains a `StandardScaler + Ridge(alpha=6.0)` regressor for N-day revenue and order count forecasts with residual confidence intervals (`±1.28σ`) and graceful `<5 days` fallback.
2. **AI Food Recommendation (`models/recommender.py`):** Builds an Order × FoodItem matrix from completed orders and computes item-item **Cosine Similarity** (`sklearn.metrics.pairwise.cosine_similarity`). For known customers, blends item-based similarity with normalized popularity; for guests/cold starts, seamlessly falls back to weighted popularity + revenue ranking.
3. **AI Inventory Prediction (`models/inventory_forecaster.py`):** Computes observed daily consumption rates per ingredient from `inventory_transactions` and `recipes × order_items`, forecasts consumption over the selected horizon, classifies `CRITICAL` / `HIGH` / `MEDIUM` / `SAFE` stockout risk, predicts stockout dates, and calculates restock quantities and estimated supplier cost.
4. **AI Business Insights (`models/insights_engine.py`):** Aggregates top-selling items, slow-moving menu dishes, category revenue shares, hourly peak ordering distribution, 7-day sales growth, and dynamically builds cross-sell & off-peak promotion recommendations.
5. **FoodSphere AI Assistant (`models/assistant_engine.py`):** Uses `TfidfVectorizer` + cosine similarity and deterministic keyword rules to map natural-language manager questions exclusively to **whitelisted, parameterized read-only SQL functions**—never executing arbitrary AI-generated SQL. Clearly distinguishes `historical_fact` from `ai_prediction`.

---

## 11. API Documentation

Complete endpoint reference, HTTP methods, RBAC permissions, and request/response summaries are documented in [API-documentation.md](./API-documentation.md).

---

## 12. Visual Verification & Screenshots

Live UI verification captured post-fix browser screenshot evidence of the running system:
- **FoodSphere AI Assistant Conversational UI (`screenshots/ai-assistant.png`):** Verified rendering of the FoodSphere dark/light vector logos, `VERIFIED DB FACT` badges, prompt chips, crisp `₹` currency formatting, and structured ranking tables.

![FoodSphere AI Assistant](./screenshots/ai-assistant.png)

---

## 13. Testing Results

| Test Suite | Scope Covered | Observed Outcome |
| :--- | :--- | :--- |
| **Backend Integration (`mvn test`)** | Authentication, JWT, RBAC (`ADMIN` vs `STAFF` 403), Menu CRUD with recipes, Order GST/discount calculations, Payment processing, Invoice PDF generation (`application/pdf`), Duplicate billing conflict (`409`), Single inventory deduction & double-deduction prevention, Table auto-release | **2/2 test methods passed, 0 failures, 0 skipped** (Spring Boot Test + H2 MySQL mode) |
| **AI/ML Service (`python -m pytest -v`)** | Health check, Ridge Sales Forecast against live MySQL, Item-based CF & Popularity fallback recommendations, Inventory shortage prediction, Business insights, All 6 FoodSphere AI Assistant queries | **6/6 tests passed** in 2.91s against live `foodsphere_db` |
| **Frontend Production Build (`npm run build`)** | Full React 18 + Vite 7 + Tailwind CSS compilation & code-splitting across all 18 pages | **Build succeeded** (`2082` modules transformed in 4.00s, 0 errors) |
| **Live Full-Stack API & Browser E2E** | Live verification of MySQL (`3306`) + FastAPI (`8000`) + Spring Boot (`8080`) + Vite (`5173`) across 11 UI routes (`/login`, `/dashboard`, `/menu`, `/orders/new`, `/tables`, `/billing`, `/inventory`, `/ai-insights`, `/ai-assistant`, `/reports`, `/settings`), plus CSV & PDF binary export checks | **All 11 routes HTTP 200, 0 console/JS errors, 0 4xx/5xx errors; CSV & `%PDF-` exports verified** |

---

## 14. Future Enhancements

- Real-time Kitchen Display System (KDS) updates over WebSockets (`STOMP`).
- QR code table self-ordering portal for guests linked directly to table sessions.
- Automated WhatsApp/Email reservation confirmations and digital PDF invoice delivery.
- Multi-branch franchise consolidation dashboard and supplier purchase-order automation.

---

## 15. Conclusion

FoodSphere successfully integrates full-stack enterprise engineering with practical machine learning into a unified restaurant management solution. By eliminating the disconnect between POS billing, recipe-level inventory depletion, role-based security, and predictive analytics, FoodSphere delivers *"Smarter Dining. Better Management."* cleanly and reliably.
