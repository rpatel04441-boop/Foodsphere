# FoodSphere — Entity Relationship (ER) Diagram

## 1. Conceptual & Normalized Schema Overview

FoodSphere uses a 3NF-normalized MySQL/MariaDB relational database (`foodsphere_db`) with 18 core tables supporting RBAC authentication, restaurant operations, POS billing, recipe-level inventory auto-deduction, historical sales analytics, and audit logging.

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigns
    USERS ||--o| EMPLOYEES : links_to
    USERS ||--o{ ORDERS : creates
    USERS ||--o{ PAYMENTS : processes
    USERS ||--o{ INVENTORY_TRANSACTIONS : logs
    USERS ||--o{ AUDIT_LOGS : triggers

    FOOD_CATEGORIES ||--o{ FOOD_ITEMS : categorizes
    FOOD_ITEMS ||--o{ ORDER_ITEMS : ordered_as
    FOOD_ITEMS ||--o{ RECIPES : composed_of

    SUPPLIERS ||--o{ INGREDIENTS : supplies
    INGREDIENTS ||--o{ RECIPES : used_in
    INGREDIENTS ||--o{ INVENTORY_TRANSACTIONS : tracks

    CUSTOMERS ||--o{ ORDERS : places
    CUSTOMERS ||--o{ RESERVATIONS : books

    RESTAURANT_TABLES ||--o{ ORDERS : hosts
    RESTAURANT_TABLES ||--o{ RESERVATIONS : reserved_for

    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS ||--o| PAYMENTS : settled_by
    ORDERS ||--o{ INVENTORY_TRANSACTIONS : deducts

    ROLES {
        bigint id PK
        varchar name UK
        varchar description
    }
    USERS {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        bigint role_id FK
        boolean is_active
    }
    FOOD_CATEGORIES {
        bigint id PK
        varchar name UK
        int display_order
    }
    FOOD_ITEMS {
        bigint id PK
        bigint category_id FK
        varchar name
        decimal price
        boolean is_available
    }
    RESTAURANT_TABLES {
        bigint id PK
        varchar table_number UK
        int seating_capacity
        enum status
        varchar floor_section
    }
    CUSTOMERS {
        bigint id PK
        varchar full_name
        varchar phone UK
        int loyalty_points
        decimal total_spent
    }
    ORDERS {
        bigint id PK
        varchar order_number UK
        bigint customer_id FK
        bigint table_id FK
        enum status
        decimal grand_total
        boolean inventory_deducted
    }
    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint food_item_id FK
        int quantity
        decimal line_total
    }
    PAYMENTS {
        bigint id PK
        varchar invoice_number UK
        bigint order_id UK
        enum payment_method
        enum payment_status
        decimal amount_paid
    }
    INGREDIENTS {
        bigint id PK
        bigint supplier_id FK
        varchar name UK
        decimal current_stock
        decimal minimum_stock_level
    }
    RECIPES {
        bigint id PK
        bigint food_item_id FK
        bigint ingredient_id FK
        decimal quantity_required
    }
    INVENTORY_TRANSACTIONS {
        bigint id PK
        bigint ingredient_id FK
        enum transaction_type
        decimal quantity_change
        bigint reference_order_id FK
    }
    SALES_HISTORY {
        bigint id PK
        date sales_date UK
        int completed_orders
        decimal net_revenue
    }
```

## 2. Key Integrity Constraints & Indexing

1. **Duplicate Billing Prevention**: `payments.order_id` carries a `UNIQUE` constraint paired with pessimistic row locking (`SELECT ... FOR UPDATE`) on `orders` inside `PaymentService.processPayment()`.
2. **Double Deduction Prevention**: `orders.inventory_deducted` boolean flag + `inventory_transactions.reference_order_id` verification guarantees recipe ingredients are deducted exactly once when an order completes.
3. **Monetary Precision**: All prices, discounts, taxes, salaries, and totals use `DECIMAL(12,2)` / `DECIMAL(10,2)` and stock quantities use `DECIMAL(12,3)`.
4. **Performance Indexes**: Composite & lookup indexes on `orders(created_at)`, `orders(status)`, `payments(paid_at)`, `reservations(reservation_date, status)`, and `ingredients(current_stock, minimum_stock_level)`.
