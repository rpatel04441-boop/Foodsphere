# FoodSphere — Data Flow Diagrams (DFD Level 0, Level 1, Level 2)

## 1. DFD Level 0 (Context Diagram)

```mermaid
flowchart LR
    Admin["Admin / Manager"] -->|Auth, Config, Reports, AI Queries| FS["0.0 FoodSphere AI Restaurant System"]
    Staff["Waitstaff / Cashier"] -->|Orders, Table Status, POS Payments| FS
    Guest["Restaurant Customer"] -->|Bookings & Dining Orders| Staff
    FS -->|Dashboards, PDF Invoices, CSV Reports, AI Insights| Admin
    FS -->|Receipts, Kitchen Queue, Floor Status| Staff
    FS <-->|Read/Write Operational Data| DB[("MySQL Database: foodsphere_db")]
    FS <-->|ML Forecasts, Recommendations, AI Q&A| AI["Python FastAPI AI/ML Engine"]
```

## 2. DFD Level 1 (Major Functional Subsystems)

```mermaid
flowchart TD
    User["Authenticated User (Admin/Manager/Staff)"]

    P1["1.0 Authentication & RBAC Security"]
    P2["2.0 Menu & Recipe Management"]
    P3["3.0 Order & Floor Management"]
    P4["4.0 POS Billing & PDF Invoicing"]
    P5["5.0 Inventory & Auto Stock Deduction"]
    P6["6.0 Analytics, Reports & Export"]
    P7["7.0 AI/ML Forecasting & FoodSphere AI"]

    D1[("users / roles / audit_logs")]
    D2[("food_categories / food_items / recipes")]
    D3[("restaurant_tables / reservations / orders")]
    D4[("payments / customers / app_settings")]
    D5[("ingredients / suppliers / inventory_transactions")]
    D6[("sales_history")]

    User -->|Credentials / JWT| P1
    P1 <--> D1

    User -->|Menu & Recipe CRUD| P2
    P2 <--> D2

    User -->|Create Order / Table Booking| P3
    P3 <--> D3
    P3 -->|Read Prices & Tax| D2
    P3 -->|Read GST Rate| D4

    User -->|Checkout Cash/UPI/Card| P4
    P4 <--> D4
    P4 -->|Mark Order Completed| P3
    P4 -->|Trigger Stock Deduction| P5

    P5 <--> D5
    P5 -->|Read Dish BOM| D2

    User -->|Filter Dates & Export PDF/CSV| P6
    P6 <--> D3
    P6 <--> D4
    P6 <--> D6

    User -->|Forecast / Insights / AI Chat| P7
    P7 -->|Read-Only Parameterized Queries| D3
    P7 -->|Read-Only Time Series| D6
    P7 -->|Read-Only Consumption| D5
```

## 3. DFD Level 2 (Order Completion, Billing & Inventory Auto-Deduction)

```mermaid
flowchart TD
    Staff["POS Cashier / Steward"] -->|1. Select Order + Payment Method| S1["4.1 Lock Order Row (Pessimistic Write)"]
    S1 --> S2{"4.2 Check payments.order_id Exists?"}
    S2 -->|Yes| Err1["409 Conflict: Duplicate Billing Blocked"]
    S2 -->|No| S3["4.3 Load GST % & Recalculate Totals"]
    S3 --> S4["4.4 Persist Payment & Invoice #"]
    S4 --> S5["4.5 Award Customer Loyalty Points"]
    S5 --> S6{"5.1 Order inventory_deducted == true?"}
    S6 -->|Yes| Skip["Skip Deduction (Idempotent Guard)"]
    S6 -->|No| S7["5.2 Fetch OrderItems × Recipes"]
    S7 --> S8["5.3 Subtract Ingredient Stock & Log CONSUMPTION"]
    S8 --> S9["5.4 Mark inventory_deducted = true"]
    S9 --> S10["3.1 Release Dine-In Table & Sync sales_history"]
    S10 --> S11["4.6 Generate OpenPDF Tax Invoice"]
```
