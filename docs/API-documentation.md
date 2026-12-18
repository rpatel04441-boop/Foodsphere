# FoodSphere — REST API Documentation

**Base Backend URL:** `http://localhost:8080/api`  
**Base AI Microservice URL:** `http://localhost:8000/api/ai`  
**Authentication:** Bearer JWT (`Authorization: Bearer <token>`)

---

## 1. Authentication & Profile (`/api/auth`)

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticate with username/email & password; returns JWT + user profile |
| `POST` | `/api/auth/register` | `ADMIN` | Register a new Admin, Manager, or Staff account with password strength enforcement |
| `GET` | `/api/auth/me` | Authenticated | Get currently signed-in user profile |
| `PUT` | `/api/auth/profile` | Authenticated | Update full name, email, phone, avatar |
| `POST` | `/api/auth/change-password` | Authenticated | Verify current password and set strong new password |
| `GET` | `/api/auth/users` | `ADMIN` | List all portal user accounts |
| `PATCH` | `/api/auth/users/{id}/toggle` | `ADMIN` | Activate or deactivate a user account |

## 2. Dashboard & Settings

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service health check |
| `GET` | `/api/dashboard/summary` | Authenticated | Real-time MySQL dashboard metrics, 14-day trend, category chart, alerts |
| `GET` | `/api/settings/public` | Authenticated | Public restaurant metadata, currency symbol, and active GST rate |
| `GET` | `/api/settings` | `ADMIN` | All system configuration entries |
| `PUT` | `/api/settings` | `ADMIN` | Update GST rate, restaurant info, loyalty rules |
| `GET` | `/api/audit-logs` | `ADMIN` | Paginated security & operational audit trail |

## 3. Food Menu & Categories

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Authenticated | List ordered menu categories |
| `POST` | `/api/categories` | `ADMIN`, `MANAGER` | Create a new category |
| `GET` | `/api/menu` | Authenticated | Search, filter (`categoryId`, `available`, `veg`, `bestseller`, `search`), sort, and paginate food items |
| `GET` | `/api/menu/{id}` | Authenticated | Fetch single food item with recipe BOM |
| `POST` | `/api/menu` | `ADMIN`, `MANAGER` | Create dish with optional ingredient recipe mapping |
| `PUT` | `/api/menu/{id}` | `ADMIN`, `MANAGER` | Update dish details and recipe mapping |
| `DELETE` | `/api/menu/{id}` | `ADMIN`, `MANAGER` | Delete food item |
| `POST` | `/api/menu/{id}/image` | `ADMIN`, `MANAGER` | Multipart upload food image (PNG/JPG/WEBP) |

## 4. Orders & POS Billing

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/orders` | Authenticated | Paginated orders with status, type, date range, and text filters |
| `GET` | `/api/orders/{id}` | Authenticated | Get full order details & items |
| `POST` | `/api/orders` | Authenticated | Create order, compute subtotal/discount/GST, occupy dine-in table |
| `PUT` | `/api/orders/{id}/items` | Authenticated | Modify items on active unpaid orders |
| `PATCH` | `/api/orders/{id}/status` | Authenticated | Transition status (`PENDING` → `CONFIRMED` → `PREPARING` → `READY` → `SERVED` → `COMPLETED` / `CANCELLED`); triggers single inventory deduction on `COMPLETED` |
| `GET` | `/api/payments` | Authenticated | Paginated payment history |
| `POST` | `/api/payments` | Authenticated | Settle order (`CASH`, `UPI`, `CARD`), prevent duplicate billing (`409`), update loyalty points, complete order |
| `GET` | `/api/payments/{id}/invoice/pdf` | Authenticated | Download branded FoodSphere PDF tax invoice |

## 5. Tables, Reservations, Customers, Inventory, Staff

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET/POST/PUT/DELETE` | `/api/tables` | Read: All / Write: `ADMIN`, `MANAGER` | Floor layout & table CRUD (`PATCH /api/tables/{id}/status` for all authenticated) |
| `GET/POST` | `/api/reservations` | Authenticated | Filter by date/status, create conflict-checked bookings |
| `PATCH` | `/api/reservations/{id}/status` | Authenticated | Seat, complete, cancel, or mark no-show |
| `GET/POST/PUT/DELETE` | `/api/customers` | Delete: `ADMIN`, `MANAGER` | Customer CRM & `GET /api/customers/{id}/orders` |
| `GET/POST/PUT` | `/api/suppliers` | Write: `ADMIN`, `MANAGER` | Supplier directory |
| `GET/POST/PUT/DELETE` | `/api/inventory/ingredients` | Write: `ADMIN`, `MANAGER` | Ingredient management & `/low-stock` alerts |
| `POST` | `/api/inventory/ingredients/{id}/stock` | `ADMIN`, `MANAGER` | Atomic `RESTOCK`, `WASTE`, or `ADJUSTMENT` with transaction ledger |
| `GET` | `/api/inventory/transactions` | Authenticated | Paginated stock movement audit history |
| `GET/POST/PUT/DELETE` | `/api/staff` | `ADMIN`, `MANAGER` (`DELETE` `ADMIN`) | Protected employee HR & salary management |

## 6. Reports & AI Endpoints

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reports/summary` | `ADMIN`, `MANAGER` | Daily series, food-wise, category-wise, payment & inventory report |
| `GET` | `/api/reports/export/csv` | `ADMIN`, `MANAGER` | Download CSV (`type=sales\|food\|category\|inventory\|payments`) |
| `GET` | `/api/reports/export/pdf` | `ADMIN`, `MANAGER` | Download branded PDF business report |
| `GET` | `/api/ai/sales-forecast?days=7` | `ADMIN`, `MANAGER` | Scikit-learn Ridge revenue & order forecast |
| `GET` | `/api/ai/recommendations?customerId=&limit=6&vegOnly=false` | Authenticated | Item-based Collaborative Filtering, popular dishes, vegetarian dishes, and co-ordered food combinations |
| `GET` | `/api/ai/inventory-predictions?days=7` | `ADMIN`, `MANAGER` | Daily consumption velocity, stockout dates & restock quantities |
| `GET` | `/api/ai/business-insights` | `ADMIN`, `MANAGER` | Best sellers, slow movers, peak hours, growth & promotions |
| `POST` | `/api/ai/assistant` | `ADMIN`, `MANAGER` | Safe parameterized intent-routed FoodSphere AI query engine |
