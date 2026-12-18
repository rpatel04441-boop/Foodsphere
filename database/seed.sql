-- =============================================================================
-- FoodSphere: Realistic Seed Data
-- Note: User accounts with BCrypt password hashes are provisioned securely on
-- backend startup via DataInitializer using environment variables (never
-- hardcoding plaintext production passwords in SQL files).
-- =============================================================================

USE foodsphere_db;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE audit_logs;
TRUNCATE TABLE sales_history;
TRUNCATE TABLE inventory_transactions;
TRUNCATE TABLE recipes;
TRUNCATE TABLE ingredients;
TRUNCATE TABLE suppliers;
TRUNCATE TABLE payments;
TRUNCATE TABLE order_items;
TRUNCATE TABLE orders;
TRUNCATE TABLE reservations;
TRUNCATE TABLE restaurant_tables;
TRUNCATE TABLE food_items;
TRUNCATE TABLE food_categories;
TRUNCATE TABLE customers;
TRUNCATE TABLE employees;
TRUNCATE TABLE app_settings;
TRUNCATE TABLE roles;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Roles
INSERT INTO roles (id, name, description) VALUES
(1, 'ROLE_ADMIN', 'Full system administration, settings, staff payroll, audit logs, and overrides'),
(2, 'ROLE_MANAGER', 'Operations management, menu, inventory, reports, AI analytics, and billing'),
(3, 'ROLE_STAFF', 'Order creation, table status updates, kitchen progress, and POS checkout');

-- 2. Application Settings
INSERT INTO app_settings (setting_key, setting_value, description) VALUES
('restaurant_name', 'FoodSphere Kitchen & Bistro', 'Display name printed on invoices and reports'),
('restaurant_tagline', 'Smarter Dining. Better Management.', 'Official FoodSphere tagline'),
('restaurant_address', '42 Tech Park Avenue, Sector 18, Bengaluru 560103', 'Restaurant street address'),
('restaurant_phone', '+91 80 4123 9876', 'Restaurant contact number'),
('restaurant_email', 'hello@foodsphere.io', 'Restaurant support email'),
('restaurant_gstin', '29AABCF1234D1Z5', 'GST Identification Number'),
('gst_rate', '5.00', 'Default GST percentage applied to restaurant bills'),
('currency_symbol', '₹', 'Currency symbol used across POS and analytics'),
('loyalty_points_per_100', '5', 'Loyalty points earned per 100 currency spent'),
('low_stock_alert_enabled', 'true', 'Enable automated low inventory alerts');

-- 3. Employees
INSERT INTO employees (id, employee_code, full_name, job_role, email, phone, address, salary, hire_date, employment_status, shift) VALUES
(1, 'EMP-1001', 'Aarav Mehta', 'Head Chef', 'aarav.mehta@foodsphere.local', '+91-98101-11001', 'Indiranagar, Bengaluru', 68000.00, DATE_SUB(CURDATE(), INTERVAL 420 DAY), 'ACTIVE', 'FULL_DAY'),
(2, 'EMP-1002', 'Priya Nair', 'Floor Manager', 'priya.nair@foodsphere.local', '+91-98101-11002', 'Koramangala, Bengaluru', 54000.00, DATE_SUB(CURDATE(), INTERVAL 365 DAY), 'ACTIVE', 'FULL_DAY'),
(3, 'EMP-1003', 'Rohan Kulkarni', 'Sous Chef', 'rohan.kulkarni@foodsphere.local', '+91-98101-11003', 'HSR Layout, Bengaluru', 44000.00, DATE_SUB(CURDATE(), INTERVAL 290 DAY), 'ACTIVE', 'MORNING'),
(4, 'EMP-1004', 'Sneha Verma', 'Senior Steward', 'sneha.verma@foodsphere.local', '+91-98101-11004', 'BTM Layout, Bengaluru', 26000.00, DATE_SUB(CURDATE(), INTERVAL 210 DAY), 'ACTIVE', 'EVENING'),
(5, 'EMP-1005', 'Vikram Joshi', 'POS Cashier', 'vikram.joshi@foodsphere.local', '+91-98101-11005', 'Jayanagar, Bengaluru', 28000.00, DATE_SUB(CURDATE(), INTERVAL 180 DAY), 'ACTIVE', 'FULL_DAY'),
(6, 'EMP-1006', 'Ananya Das', 'Steward', 'ananya.das@foodsphere.local', '+91-98101-11006', 'Marathahalli, Bengaluru', 23500.00, DATE_SUB(CURDATE(), INTERVAL 120 DAY), 'ACTIVE', 'MORNING'),
(7, 'EMP-1007', 'Karan Gill', 'Beverage Specialist', 'karan.gill@foodsphere.local', '+91-98101-11007', 'Whitefield, Bengaluru', 31000.00, DATE_SUB(CURDATE(), INTERVAL 95 DAY), 'ON_LEAVE', 'EVENING'),
(8, 'EMP-1008', 'Meera Iyer', 'Inventory Supervisor', 'meera.iyer@foodsphere.local', '+91-98101-11008', 'JP Nagar, Bengaluru', 36000.00, DATE_SUB(CURDATE(), INTERVAL 250 DAY), 'ACTIVE', 'MORNING');

-- 4. Customers
INSERT INTO customers (id, full_name, phone, email, address, loyalty_points, total_spent, total_orders, notes) VALUES
(1, 'Siddharth Kapoor', '+91-98450-20001', 'siddharth.k@example.com', '12 MG Road, Bengaluru', 0, 0.00, 0, 'Prefers window table and spicy starters'),
(2, 'Neha Sharma', '+91-98450-20002', 'neha.sharma@example.com', '88 Indiranagar 100ft Rd', 0, 0.00, 0, 'Vegetarian, frequent weekend guest'),
(3, 'Arjun Reddy', '+91-98450-20003', 'arjun.reddy@example.com', '45 Koramangala 4th Block', 0, 0.00, 0, 'Corporate lunch regular'),
(4, 'Divya Menon', '+91-98450-20004', 'divya.menon@example.com', '19 Whitefield Main Rd', 0, 0.00, 0, 'Loves cold brew and desserts'),
(5, 'Kabir Malhotra', '+91-98450-20005', 'kabir.m@example.com', '77 Richmond Circle', 0, 0.00, 0, 'Family dining VIP'),
(6, 'Ishita Bose', '+91-98450-20006', 'ishita.bose@example.com', '31 HSR Sector 2', 0, 0.00, 0, 'Takeaway pizza regular'),
(7, 'Aditya Rao', '+91-98450-20007', 'aditya.rao@example.com', '54 Jayanagar 3rd Block', 0, 0.00, 0, 'No peanuts allergy note'),
(8, 'Pooja Deshmukh', '+91-98450-20008', 'pooja.d@example.com', '9 Ulsoor Lake Rd', 0, 0.00, 0, 'Prefers mocktails and starters'),
(9, 'Raghavendra Bhat', '+91-98450-20009', 'raghav.bhat@example.com', '23 Malleshwaram 8th Cross', 0, 0.00, 0, 'Prefers mild spice levels'),
(10, 'Tanvi Sengupta', '+91-98450-20010', 'tanvi.s@example.com', '66 Bellandur Outer Ring', 0, 0.00, 0, 'Weekend brunch regular');

-- 5. Food Categories
INSERT INTO food_categories (id, name, description, display_order, is_active) VALUES
(1, 'Starters', 'Artisanal appetizers, tandoor platters, and small plates', 1, TRUE),
(2, 'Main Course', 'Signature curries, handcrafted bowls, and wholesome mains', 2, TRUE),
(3, 'Fast Food', 'Woodfire pizzas, gourmet burgers, wraps, and loaded fries', 3, TRUE),
(4, 'Beverages', 'Fresh mocktails, cold brews, coolers, and specialty teas', 4, TRUE),
(5, 'Desserts', 'Signature baked treats, fusion mithai, and plated sweets', 5, TRUE);

-- 6. Food Items
INSERT INTO food_items (id, category_id, name, description, price, preparation_time_minutes, image_url, is_available, is_veg, calories) VALUES
(1, 1, 'Paneer Tikka Platter', 'Char-grilled cottage cheese cubes marinated in smoked hung curd and spices', 280.00, 18, NULL, TRUE, TRUE, 420),
(2, 1, 'Crispy Honey Chilli Lotus Stem', 'Golden tossed lotus stem glazed in sesame honey chilli reduction', 240.00, 15, NULL, TRUE, TRUE, 340),
(3, 1, 'Chicken Malai Kebab', 'Succulent chicken morsels roasted in cardamom cashew cream marinade', 340.00, 20, NULL, TRUE, FALSE, 480),
(4, 1, 'Herb Garlic Bruschetta', 'Toasted sourdough topped with vine tomatoes, basil, and aged olive oil', 190.00, 12, NULL, TRUE, TRUE, 290),

(5, 2, 'Butter Chicken Signature Bowl', 'Velvety tomato makhani gravy with charcoal chicken and jeera pulao', 390.00, 25, NULL, TRUE, FALSE, 680),
(6, 2, 'Dal Makhani & Butter Naan', 'Slow-simmered 18-hour black lentils paired with flaky garlic butter naan', 320.00, 22, NULL, TRUE, TRUE, 610),
(7, 2, 'Truffle Mushroom Risotto', 'Creamy Arborio rice infused with wild mushrooms, parmesan, and truffle oil', 420.00, 25, NULL, TRUE, TRUE, 560),
(8, 2, 'Paneer Lababdar Combo', 'Rich cashew tomato paneer curry served with two butter naans', 350.00, 22, NULL, TRUE, TRUE, 640),

(9, 3, 'Smash Cheeseburger & Fries', 'Double seared patty, aged cheddar, caramelized onions, and crisp fries', 260.00, 15, NULL, TRUE, FALSE, 720),
(10, 3, 'Margherita Woodfire Pizza', 'Hand-stretched crust, San Marzano tomato sauce, fresh mozzarella, and basil', 340.00, 18, NULL, TRUE, TRUE, 650),
(11, 3, 'Spicy Peri-Peri Veg Wrap', 'Charred veggies, peri-peri aioli, and crunchy slaw wrapped in tortilla', 210.00, 12, NULL, TRUE, TRUE, 410),
(12, 3, 'Loaded Masala Fries', 'Crisp skin-on fries tossed with house spice blend and cheese fondue', 160.00, 10, NULL, TRUE, TRUE, 440),

(13, 4, 'Fresh Mint Virgin Mojito', 'Crushed garden mint, fresh lime, sparkling soda, and cane sugar', 140.00, 6, NULL, TRUE, TRUE, 110),
(14, 4, 'Cold Brew Artisanal Coffee', '16-hour steeped single-origin Chikmagalur coffee over crystal ice', 170.00, 5, NULL, TRUE, TRUE, 45),
(15, 4, 'Mango Basil Cooler', 'Alphonso mango puree shaken with sweet basil seeds and citrus fizz', 150.00, 6, NULL, TRUE, TRUE, 140),
(16, 4, 'Classic Masala Chai Flask', 'Brewed Assam tea infused with crushed ginger, cardamom, and cloves', 110.00, 8, NULL, TRUE, TRUE, 95),

(17, 5, 'Sizzling Chocolate Brownie', 'Warm walnut fudge brownie on hot skillet with vanilla bean gelato', 220.00, 12, NULL, TRUE, TRUE, 520),
(18, 5, 'Saffron Rasmalai Cheesecake', 'Silky baked cheesecake layered with saffron cardamom tres leches', 250.00, 10, NULL, TRUE, TRUE, 460),
(19, 5, 'Tiramisu Jar', 'Espresso-soaked savoiardi layered with whipped mascarpone cream', 240.00, 8, NULL, TRUE, TRUE, 410),
(20, 5, 'Gulab Jamun Crème Tart', 'Warm pistachio gulab jamun nestled in vanilla custard tart shell', 190.00, 10, NULL, TRUE, TRUE, 390);

-- 7. Restaurant Tables
INSERT INTO restaurant_tables (id, table_number, seating_capacity, status, floor_section, pos_x, pos_y) VALUES
(1, 'T-01', 2, 'AVAILABLE', 'Main Hall', 1, 1),
(2, 'T-02', 2, 'OCCUPIED', 'Main Hall', 2, 1),
(3, 'T-03', 4, 'AVAILABLE', 'Main Hall', 3, 1),
(4, 'T-04', 4, 'OCCUPIED', 'Main Hall', 4, 1),
(5, 'T-05', 4, 'RESERVED', 'Window Side', 1, 2),
(6, 'T-06', 4, 'AVAILABLE', 'Window Side', 2, 2),
(7, 'T-07', 6, 'OCCUPIED', 'Window Side', 3, 2),
(8, 'T-08', 6, 'AVAILABLE', 'VIP Lounge', 1, 3),
(9, 'T-09', 8, 'RESERVED', 'VIP Lounge', 2, 3),
(10, 'T-10', 8, 'AVAILABLE', 'VIP Lounge', 3, 3),
(11, 'T-11', 2, 'AVAILABLE', 'Patio', 1, 4),
(12, 'T-12', 4, 'AVAILABLE', 'Patio', 2, 4);

-- 8. Reservations
INSERT INTO reservations (id, reservation_code, table_id, customer_id, customer_name, customer_phone, party_size, reservation_date, reservation_time, duration_minutes, status, special_requests) VALUES
(1, 'RES-2026-001', 5, 1, 'Siddharth Kapoor', '+91-98450-20001', 4, CURDATE(), '19:30:00', 90, 'CONFIRMED', 'Corner window seat for anniversary dinner'),
(2, 'RES-2026-002', 9, 5, 'Kabir Malhotra', '+91-98450-20005', 7, CURDATE(), '20:00:00', 120, 'CONFIRMED', 'Birthday cake setup at 8:45 PM'),
(3, 'RES-2026-003', 3, 2, 'Neha Sharma', '+91-98450-20002', 4, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '13:00:00', 90, 'CONFIRMED', 'Pure veg table arrangement'),
(4, 'RES-2026-004', 8, 3, 'Arjun Reddy', '+91-98450-20003', 6, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '19:00:00', 120, 'PENDING', 'Team dinner, projector not needed'),
(5, 'RES-2026-005', 6, 4, 'Divya Menon', '+91-98450-20004', 3, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '20:15:00', 90, 'COMPLETED', 'Quiet table');

-- 9. Suppliers
INSERT INTO suppliers (id, name, contact_person, phone, email, address, gst_number, is_active) VALUES
(1, 'Sahyadri Fresh Dairy & Produce', 'Mahesh Hegde', '+91-99001-30001', 'orders@sahyadrifresh.in', 'Yeshwanthpur APMC Yard, Bengaluru', '29AADCS4512K1Z2', TRUE),
(2, 'Deccan Gourmet Meats & Poultry', 'Imran Pasha', '+91-99001-30002', 'supply@deccanmeats.in', 'Frazer Town Cold Chain Hub', '29BBCDG7821L1Z8', TRUE),
(3, 'Artisan Pantry & Imports Co.', 'Ritu Chhabra', '+91-99001-30003', 'ritu@artisanpantry.in', 'Peenya Industrial Area Phase 2', '29CCCAP9941M1Z4', TRUE),
(4, 'Nilgiri Coffee & Beverage Supplies', 'Suresh Krishnan', '+91-99001-30004', 'sales@nilgiribev.in', 'Domlur Layout, Bengaluru', '29DDDCN2214N1Z9', TRUE);

-- 10. Ingredients (Notice 4 items intentionally below/near minimum_stock_level for Low Stock Alerts & AI Restocking!)
INSERT INTO ingredients (id, supplier_id, name, unit, current_stock, minimum_stock_level, unit_cost, last_restocked_at) VALUES
(1, 1, 'Fresh Paneer', 'kg', 4.500, 8.000, 320.00, DATE_SUB(NOW(), INTERVAL 4 DAY)),        -- LOW STOCK
(2, 2, 'Boneless Chicken Breast', 'kg', 16.000, 8.000, 290.00, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(3, 1, 'Tomato Puree', 'L', 18.500, 6.000, 95.00, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(4, 1, 'Fresh Cream & Butter', 'kg', 3.200, 6.000, 410.00, DATE_SUB(NOW(), INTERVAL 5 DAY)),      -- LOW STOCK
(5, 3, 'Basmati Rice', 'kg', 32.000, 10.000, 125.00, DATE_SUB(NOW(), INTERVAL 7 DAY)),
(6, 3, 'Black Urad Lentils', 'kg', 14.000, 5.000, 140.00, DATE_SUB(NOW(), INTERVAL 6 DAY)),
(7, 3, 'Refined Flour (Maida)', 'kg', 25.000, 10.000, 48.00, DATE_SUB(NOW(), INTERVAL 6 DAY)),
(8, 1, 'Mozzarella & Cheddar Cheese', 'kg', 3.800, 6.500, 480.00, DATE_SUB(NOW(), INTERVAL 4 DAY)), -- LOW STOCK
(9, 3, 'Arborio Risotto Rice', 'kg', 9.000, 3.000, 310.00, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(10, 1, 'Button & Wild Mushrooms', 'kg', 5.500, 3.000, 260.00, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(11, 3, 'Potato Fries Cut', 'kg', 22.000, 8.000, 115.00, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(12, 2, 'Burger Chicken Patties', 'pcs', 42.000, 20.000, 45.00, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(13, 1, 'Lotus Stem & Fresh Veggies', 'kg', 11.000, 4.000, 160.00, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(14, 4, 'Specialty Cold Brew Roast', 'kg', 1.800, 3.500, 820.00, DATE_SUB(NOW(), INTERVAL 8 DAY)), -- LOW STOCK
(15, 4, 'Fresh Mint & Lime', 'kg', 6.500, 2.500, 120.00, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(16, 4, 'Alphonso Mango Pulp', 'L', 9.000, 3.000, 210.00, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(17, 4, 'Assam CTC Tea & Spices', 'kg', 4.500, 1.500, 360.00, DATE_SUB(NOW(), INTERVAL 9 DAY)),
(18, 3, 'Belgian Dark Chocolate', 'kg', 7.000, 2.500, 690.00, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(19, 1, 'Mascarpone & Cream Cheese', 'kg', 5.200, 2.500, 560.00, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(20, 1, 'Milk Khoya & Saffron', 'kg', 6.000, 2.000, 440.00, DATE_SUB(NOW(), INTERVAL 3 DAY));

-- 11. Recipes (Connecting all 20 Food Items to Ingredients for Auto-Deduction)
INSERT INTO recipes (food_item_id, ingredient_id, quantity_required) VALUES
(1, 1, 0.220), (1, 4, 0.050),
(2, 13, 0.250),
(3, 2, 0.240), (3, 4, 0.060),
(4, 7, 0.120), (4, 3, 0.080),
(5, 2, 0.260), (5, 3, 0.150), (5, 4, 0.080), (5, 5, 0.180),
(6, 6, 0.180), (6, 4, 0.090), (6, 7, 0.160),
(7, 9, 0.180), (7, 10, 0.140), (7, 8, 0.060),
(8, 1, 0.220), (8, 3, 0.140), (8, 4, 0.070), (8, 7, 0.160),
(9, 12, 2.000), (9, 8, 0.060), (9, 11, 0.150),
(10, 7, 0.200), (10, 3, 0.120), (10, 8, 0.140),
(11, 7, 0.120), (11, 13, 0.160),
(12, 11, 0.260), (12, 8, 0.070),
(13, 15, 0.080),
(14, 14, 0.035),
(15, 16, 0.140), (15, 15, 0.030),
(16, 17, 0.025),
(17, 18, 0.110), (17, 4, 0.040),
(18, 19, 0.110), (18, 20, 0.060),
(19, 19, 0.120), (19, 14, 0.020),
(20, 20, 0.110), (20, 4, 0.040);

-- 12. Historical & Today's Orders (36 Orders spanning Last Month, Past 14 Days, and Today)
INSERT INTO orders (id, order_number, customer_id, table_id, order_type, status, subtotal, discount_percent, discount_amount, tax_rate, tax_amount, grand_total, inventory_deducted, notes, completed_at, created_at, updated_at) VALUES
-- Last Month Orders (35 to 18 days ago)
(1,  'FS-HIST-001', 1, 1,  'DINE_IN',  'COMPLETED', 1010.00, 0.00,  0.00,  5.00, 50.50, 1060.50, TRUE, 'Evening dinner', DATE_SUB(NOW(), INTERVAL 35 DAY), DATE_SUB(NOW(), INTERVAL 35 DAY), DATE_SUB(NOW(), INTERVAL 35 DAY)),
(2,  'FS-HIST-002', 2, 3,  'DINE_IN',  'COMPLETED',  880.00, 5.00, 44.00,  5.00, 41.80,  877.80, TRUE, 'Family dinner', DATE_SUB(NOW(), INTERVAL 33 DAY), DATE_SUB(NOW(), INTERVAL 33 DAY), DATE_SUB(NOW(), INTERVAL 33 DAY)),
(3,  'FS-HIST-003', 3, NULL,'TAKEAWAY', 'COMPLETED',  760.00, 0.00,  0.00,  5.00, 38.00,  798.00, TRUE, 'Office pickup', DATE_SUB(NOW(), INTERVAL 31 DAY), DATE_SUB(NOW(), INTERVAL 31 DAY), DATE_SUB(NOW(), INTERVAL 31 DAY)),
(4,  'FS-HIST-004', 4, 5,  'DINE_IN',  'COMPLETED',  640.00, 0.00,  0.00,  5.00, 32.00,  672.00, TRUE, 'Coffee & dessert', DATE_SUB(NOW(), INTERVAL 29 DAY), DATE_SUB(NOW(), INTERVAL 29 DAY), DATE_SUB(NOW(), INTERVAL 29 DAY)),
(5,  'FS-HIST-005', 5, 8,  'DINE_IN',  'COMPLETED', 1480.00, 10.00,148.00, 5.00, 66.60, 1398.60, TRUE, 'VIP group table', DATE_SUB(NOW(), INTERVAL 27 DAY), DATE_SUB(NOW(), INTERVAL 27 DAY), DATE_SUB(NOW(), INTERVAL 27 DAY)),
(6,  'FS-HIST-006', 6, NULL,'DELIVERY', 'COMPLETED',  850.00, 0.00,  0.00,  5.00, 42.50,  892.50, TRUE, 'Pizza & fries', DATE_SUB(NOW(), INTERVAL 25 DAY), DATE_SUB(NOW(), INTERVAL 25 DAY), DATE_SUB(NOW(), INTERVAL 25 DAY)),
(7,  'FS-HIST-007', 7, 6,  'DINE_IN',  'COMPLETED',  950.00, 0.00,  0.00,  5.00, 47.50,  997.50, TRUE, 'Weekend brunch', DATE_SUB(NOW(), INTERVAL 23 DAY), DATE_SUB(NOW(), INTERVAL 23 DAY), DATE_SUB(NOW(), INTERVAL 23 DAY)),
(8,  'FS-HIST-008', 8, 11, 'DINE_IN',  'COMPLETED',  570.00, 0.00,  0.00,  5.00, 28.50,  598.50, TRUE, 'Patio mocktails', DATE_SUB(NOW(), INTERVAL 21 DAY), DATE_SUB(NOW(), INTERVAL 21 DAY), DATE_SUB(NOW(), INTERVAL 21 DAY)),
(9,  'FS-HIST-009', 9, 3,  'DINE_IN',  'COMPLETED', 1100.00, 5.00, 55.00,  5.00, 52.25, 1097.25, TRUE, 'Mild spice request', DATE_SUB(NOW(), INTERVAL 19 DAY), DATE_SUB(NOW(), INTERVAL 19 DAY), DATE_SUB(NOW(), INTERVAL 19 DAY)),
(10, 'FS-HIST-010', 10, 12,'DINE_IN',  'COMPLETED', 1240.00, 0.00,  0.00,  5.00, 62.00, 1302.00, TRUE, 'Sunday patio lunch', DATE_SUB(NOW(), INTERVAL 17 DAY), DATE_SUB(NOW(), INTERVAL 17 DAY), DATE_SUB(NOW(), INTERVAL 17 DAY)),

-- Recent 14 Days Orders
(11, 'FS-HIST-011', 1, 3,  'DINE_IN',  'COMPLETED', 1170.00, 0.00,  0.00,  5.00, 58.50, 1228.50, TRUE, 'Dinner with starters', DATE_SUB(NOW(), INTERVAL 14 DAY), DATE_SUB(NOW(), INTERVAL 14 DAY), DATE_SUB(NOW(), INTERVAL 14 DAY)),
(12, 'FS-HIST-012', 2, NULL,'TAKEAWAY', 'COMPLETED',  740.00, 0.00,  0.00,  5.00, 37.00,  777.00, TRUE, 'Quick parcel', DATE_SUB(NOW(), INTERVAL 13 DAY), DATE_SUB(NOW(), INTERVAL 13 DAY), DATE_SUB(NOW(), INTERVAL 13 DAY)),
(13, 'FS-HIST-013', 3, 8,  'DINE_IN',  'COMPLETED', 1590.00, 5.00, 79.50,  5.00, 75.53, 1586.03, TRUE, 'Client lunch', DATE_SUB(NOW(), INTERVAL 12 DAY), DATE_SUB(NOW(), INTERVAL 12 DAY), DATE_SUB(NOW(), INTERVAL 12 DAY)),
(14, 'FS-HIST-014', 4, 1,  'DINE_IN',  'COMPLETED',  560.00, 0.00,  0.00,  5.00, 28.00,  588.00, TRUE, 'Coffee catchup', DATE_SUB(NOW(), INTERVAL 11 DAY), DATE_SUB(NOW(), INTERVAL 11 DAY), DATE_SUB(NOW(), INTERVAL 11 DAY)),
(15, 'FS-HIST-015', 5, 10, 'DINE_IN',  'COMPLETED', 1860.00, 10.00,186.00, 5.00, 83.70, 1757.70, TRUE, 'VIP family celebration', DATE_SUB(NOW(), INTERVAL 10 DAY), DATE_SUB(NOW(), INTERVAL 10 DAY), DATE_SUB(NOW(), INTERVAL 10 DAY)),
(16, 'FS-HIST-016', 6, NULL,'DELIVERY', 'COMPLETED',  910.00, 0.00,  0.00,  5.00, 45.50,  955.50, TRUE, 'Home delivery', DATE_SUB(NOW(), INTERVAL 9 DAY), DATE_SUB(NOW(), INTERVAL 9 DAY), DATE_SUB(NOW(), INTERVAL 9 DAY)),
(17, 'FS-HIST-017', 7, 6,  'DINE_IN',  'COMPLETED', 1020.00, 0.00,  0.00,  5.00, 51.00, 1071.00, TRUE, 'Lunch specials', DATE_SUB(NOW(), INTERVAL 8 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY)),
(18, 'FS-HIST-018', 8, 12, 'DINE_IN',  'COMPLETED',  780.00, 0.00,  0.00,  5.00, 39.00,  819.00, TRUE, 'Evening snacks', DATE_SUB(NOW(), INTERVAL 7 DAY), DATE_SUB(NOW(), INTERVAL 7 DAY), DATE_SUB(NOW(), INTERVAL 7 DAY)),
(19, 'FS-HIST-019', 1, 3,  'DINE_IN',  'COMPLETED', 1290.00, 5.00, 64.50,  5.00, 61.28, 1286.78, TRUE, 'Repeat combo', DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY)),
(20, 'FS-HIST-020', 9, 5,  'DINE_IN',  'COMPLETED',  870.00, 0.00,  0.00,  5.00, 43.50,  913.50, TRUE, 'Dinner', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 5 DAY)),
(21, 'FS-HIST-021', 10, 6, 'DINE_IN',  'COMPLETED', 1390.00, 0.00,  0.00,  5.00, 69.50, 1459.50, TRUE, 'Weekend table', DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY)),
(22, 'FS-HIST-022', 3, 8,  'DINE_IN',  'COMPLETED', 1640.00, 5.00, 82.00,  5.00, 77.90, 1635.90, TRUE, 'Team treat', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 3 DAY)),
(23, 'FS-HIST-023', 4, NULL,'TAKEAWAY', 'COMPLETED',  620.00, 0.00,  0.00,  5.00, 31.00,  651.00, TRUE, 'Evening coffee & dessert', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY)),
(24, 'FS-HIST-024', 5, 10, 'DINE_IN',  'COMPLETED', 1430.00, 0.00,  0.00,  5.00, 71.50, 1501.50, TRUE, 'Family supper', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY)),
(25, 'FS-HIST-025', 2, 1,  'DINE_IN',  'CANCELLED',  340.00, 0.00,  0.00,  5.00, 17.00,  357.00, FALSE,'Guest changed plan before prep', NULL, DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY)),

-- Today's Orders (Completed + Live Kitchen Queue on Occupied Tables)
(26, 'FS-TODAY-001', 1, 3,  'DINE_IN',  'COMPLETED', 1120.00, 0.00,  0.00,  5.00, 56.00, 1176.00, TRUE, 'Lunch rush table 3', DATE_SUB(NOW(), INTERVAL 4 HOUR), DATE_SUB(NOW(), INTERVAL 5 HOUR), DATE_SUB(NOW(), INTERVAL 4 HOUR)),
(27, 'FS-TODAY-002', 6, NULL,'TAKEAWAY', 'COMPLETED',  680.00, 0.00,  0.00,  5.00, 34.00,  714.00, TRUE, 'Express takeaway', DATE_SUB(NOW(), INTERVAL 3 HOUR), DATE_SUB(NOW(), INTERVAL 3 HOUR), DATE_SUB(NOW(), INTERVAL 3 HOUR)),
(28, 'FS-TODAY-003', 3, 6,  'DINE_IN',  'COMPLETED', 1270.00, 5.00, 63.50,  5.00, 60.33, 1266.83, TRUE, 'Corporate lunch', DATE_SUB(NOW(), INTERVAL 2 HOUR), DATE_SUB(NOW(), INTERVAL 3 HOUR), DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(29, 'FS-TODAY-004', 8, 11, 'DINE_IN',  'COMPLETED',  600.00, 0.00,  0.00,  5.00, 30.00,  630.00, TRUE, 'Afternoon snacks', DATE_SUB(NOW(), INTERVAL 1 HOUR), DATE_SUB(NOW(), INTERVAL 2 HOUR), DATE_SUB(NOW(), INTERVAL 1 HOUR)),
(30, 'FS-TODAY-005', 2, 2,  'DINE_IN',  'SERVED',     860.00, 0.00,  0.00,  5.00, 43.00,  903.00, FALSE,'Ready for POS settlement', NULL, DATE_SUB(NOW(), INTERVAL 40 MINUTE), DATE_SUB(NOW(), INTERVAL 15 MINUTE)),
(31, 'FS-TODAY-006', 4, 4,  'DINE_IN',  'PREPARING',  930.00, 0.00,  0.00,  5.00, 46.50,  976.50, FALSE,'Extra crispy fries', NULL, DATE_SUB(NOW(), INTERVAL 25 MINUTE), DATE_SUB(NOW(), INTERVAL 10 MINUTE)),
(32, 'FS-TODAY-007', 5, 7,  'DINE_IN',  'CONFIRMED', 1350.00, 0.00,  0.00,  5.00, 67.50, 1417.50, FALSE,'Large family order', NULL, DATE_SUB(NOW(), INTERVAL 12 MINUTE), DATE_SUB(NOW(), INTERVAL 8 MINUTE));

-- 13. Order Items (Matching exact order subtotals above!)
INSERT INTO order_items (order_id, food_item_id, item_name, quantity, unit_price, line_total) VALUES
(1, 1, 'Paneer Tikka Platter', 1, 280.00, 280.00), (1, 5, 'Butter Chicken Signature Bowl', 1, 390.00, 390.00), (1, 10, 'Margherita Woodfire Pizza', 1, 340.00, 340.00),
(2, 6, 'Dal Makhani & Butter Naan', 2, 320.00, 640.00), (2, 2, 'Crispy Honey Chilli Lotus Stem', 1, 240.00, 240.00),
(3, 9, 'Smash Cheeseburger & Fries', 2, 260.00, 520.00), (3, 19, 'Tiramisu Jar', 1, 240.00, 240.00),
(4, 14, 'Cold Brew Artisanal Coffee', 2, 170.00, 340.00), (4, 17, 'Sizzling Chocolate Brownie', 1, 220.00, 220.00), (4, 16, 'Classic Masala Chai Flask', 0, 110.00, 0.00);

-- Fix order 4 item to match 640.00 cleanly: delete 0-qty row and use exact sum
DELETE FROM order_items WHERE order_id = 4;
INSERT INTO order_items (order_id, food_item_id, item_name, quantity, unit_price, line_total) VALUES
(4, 14, 'Cold Brew Artisanal Coffee', 1, 170.00, 170.00), (4, 17, 'Sizzling Chocolate Brownie', 1, 220.00, 220.00), (4, 18, 'Saffron Rasmalai Cheesecake', 1, 250.00, 250.00),
(5, 3, 'Chicken Malai Kebab', 2, 340.00, 680.00), (5, 5, 'Butter Chicken Signature Bowl', 1, 390.00, 390.00), (5, 7, 'Truffle Mushroom Risotto', 1, 420.00, 420.00);
-- Wait: 680+390+420 = 1490; let's keep order 5 subtotal accurate:
UPDATE orders SET subtotal = 1490.00, discount_amount = 149.00, tax_amount = 67.05, grand_total = 1408.05 WHERE id = 5;

INSERT INTO order_items (order_id, food_item_id, item_name, quantity, unit_price, line_total) VALUES
(6, 10, 'Margherita Woodfire Pizza', 2, 340.00, 680.00), (6, 14, 'Cold Brew Artisanal Coffee', 1, 170.00, 170.00),
(7, 1, 'Paneer Tikka Platter', 1, 280.00, 280.00), (7, 8, 'Paneer Lababdar Combo', 1, 350.00, 350.00), (7, 6, 'Dal Makhani & Butter Naan', 1, 320.00, 320.00),
(8, 13, 'Fresh Mint Virgin Mojito', 2, 140.00, 280.00), (8, 15, 'Mango Basil Cooler', 1, 150.00, 150.00), (8, 13, 'Fresh Mint Virgin Mojito', 1, 140.00, 140.00),
(9, 8, 'Paneer Lababdar Combo', 2, 350.00, 700.00), (9, 2, 'Crispy Honey Chilli Lotus Stem', 1, 240.00, 240.00), (9, 12, 'Loaded Masala Fries', 1, 160.00, 160.00),
(10, 5, 'Butter Chicken Signature Bowl', 2, 390.00, 780.00), (10, 17, 'Sizzling Chocolate Brownie', 1, 220.00, 220.00), (10, 19, 'Tiramisu Jar', 1, 240.00, 240.00),

(11, 1, 'Paneer Tikka Platter', 1, 280.00, 280.00), (11, 5, 'Butter Chicken Signature Bowl', 1, 390.00, 390.00), (11, 18, 'Saffron Rasmalai Cheesecake', 2, 250.00, 500.00),
(12, 10, 'Margherita Woodfire Pizza', 1, 340.00, 340.00), (12, 11, 'Spicy Peri-Peri Veg Wrap', 1, 210.00, 210.00), (12, 4, 'Herb Garlic Bruschetta', 1, 190.00, 190.00),
(13, 3, 'Chicken Malai Kebab', 2, 340.00, 680.00), (13, 5, 'Butter Chicken Signature Bowl', 1, 390.00, 390.00), (13, 9, 'Smash Cheeseburger & Fries', 2, 260.00, 520.00),
(14, 14, 'Cold Brew Artisanal Coffee', 2, 170.00, 340.00), (14, 17, 'Sizzling Chocolate Brownie', 1, 220.00, 220.00),
(15, 7, 'Truffle Mushroom Risotto', 2, 420.00, 840.00), (15, 10, 'Margherita Woodfire Pizza', 2, 340.00, 680.00), (15, 3, 'Chicken Malai Kebab', 1, 340.00, 340.00),
(16, 9, 'Smash Cheeseburger & Fries', 2, 260.00, 520.00), (16, 12, 'Loaded Masala Fries', 1, 160.00, 160.00), (16, 14, 'Cold Brew Artisanal Coffee', 1, 170.00, 170.00),
(17, 6, 'Dal Makhani & Butter Naan', 2, 320.00, 640.00), (17, 1, 'Paneer Tikka Platter', 1, 280.00, 280.00), (17, 16, 'Classic Masala Chai Flask', 1, 110.00, 110.00),
(18, 13, 'Fresh Mint Virgin Mojito', 2, 140.00, 280.00), (18, 12, 'Loaded Masala Fries', 1, 160.00, 160.00), (18, 10, 'Margherita Woodfire Pizza', 1, 340.00, 340.00),
(19, 5, 'Butter Chicken Signature Bowl', 2, 390.00, 780.00), (19, 1, 'Paneer Tikka Platter', 1, 280.00, 280.00), (19, 17, 'Sizzling Chocolate Brownie', 1, 220.00, 220.00),
(20, 8, 'Paneer Lababdar Combo', 1, 350.00, 350.00), (20, 6, 'Dal Makhani & Butter Naan', 1, 320.00, 320.00), (20, 20, 'Gulab Jamun Crème Tart', 1, 190.00, 190.00),
(21, 7, 'Truffle Mushroom Risotto', 1, 420.00, 420.00), (21, 5, 'Butter Chicken Signature Bowl', 1, 390.00, 390.00), (21, 10, 'Margherita Woodfire Pizza', 1, 340.00, 340.00), (21, 19, 'Tiramisu Jar', 1, 240.00, 240.00),
(22, 3, 'Chicken Malai Kebab', 2, 340.00, 680.00), (22, 5, 'Butter Chicken Signature Bowl', 2, 390.00, 780.00), (22, 13, 'Fresh Mint Virgin Mojito', 1, 140.00, 140.00),
(23, 14, 'Cold Brew Artisanal Coffee', 2, 170.00, 340.00), (23, 1, 'Paneer Tikka Platter', 1, 280.00, 280.00),
(24, 5, 'Butter Chicken Signature Bowl', 2, 390.00, 780.00), (24, 8, 'Paneer Lababdar Combo', 1, 350.00, 350.00), (24, 15, 'Mango Basil Cooler', 2, 150.00, 300.00),
(25, 10, 'Margherita Woodfire Pizza', 1, 340.00, 340.00),

-- Today's Order Items
(26, 5, 'Butter Chicken Signature Bowl', 2, 390.00, 780.00), (26, 10, 'Margherita Woodfire Pizza', 1, 340.00, 340.00),
(27, 9, 'Smash Cheeseburger & Fries', 2, 260.00, 520.00), (27, 12, 'Loaded Masala Fries', 1, 160.00, 160.00),
(28, 1, 'Paneer Tikka Platter', 1, 280.00, 280.00), (28, 7, 'Truffle Mushroom Risotto', 1, 420.00, 420.00), (28, 8, 'Paneer Lababdar Combo', 1, 350.00, 350.00), (28, 17, 'Sizzling Chocolate Brownie', 1, 220.00, 220.00),
(29, 13, 'Fresh Mint Virgin Mojito', 2, 140.00, 280.00), (29, 6, 'Dal Makhani & Butter Naan', 1, 320.00, 320.00),
(30, 8, 'Paneer Lababdar Combo', 1, 350.00, 350.00), (30, 1, 'Paneer Tikka Platter', 1, 280.00, 280.00), (30, 18, 'Saffron Rasmalai Cheesecake', 1, 250.00, 250.00),
(31, 9, 'Smash Cheeseburger & Fries', 2, 260.00, 520.00), (31, 12, 'Loaded Masala Fries', 1, 160.00, 160.00), (31, 18, 'Saffron Rasmalai Cheesecake', 1, 250.00, 250.00),
(32, 3, 'Chicken Malai Kebab', 2, 340.00, 680.00), (32, 5, 'Butter Chicken Signature Bowl', 1, 390.00, 390.00), (32, 1, 'Paneer Tikka Platter', 1, 280.00, 280.00);

-- Recompute exact monetary totals on orders from order_items so math is 100% exact
UPDATE orders o
JOIN (
    SELECT order_id, SUM(line_total) AS calc_sub
    FROM order_items
    GROUP BY order_id
) oi ON o.id = oi.order_id
SET
    o.subtotal = oi.calc_sub,
    o.discount_amount = ROUND(oi.calc_sub * (o.discount_percent / 100.0), 2),
    o.tax_amount = ROUND((oi.calc_sub - ROUND(oi.calc_sub * (o.discount_percent / 100.0), 2)) * (o.tax_rate / 100.0), 2),
    o.grand_total = ROUND((oi.calc_sub - ROUND(oi.calc_sub * (o.discount_percent / 100.0), 2)) * (1.0 + o.tax_rate / 100.0), 2);

-- 14. Payments (One settled PAID record for every COMPLETED order)
INSERT INTO payments (invoice_number, order_id, payment_method, payment_status, subtotal, discount_amount, tax_rate, tax_amount, amount_paid, transaction_reference, paid_at, created_at, updated_at)
SELECT
    CONCAT('INV-FS-', LPAD(o.id, 5, '0')),
    o.id,
    CASE
        WHEN o.id % 3 = 0 THEN 'CARD'
        WHEN o.id % 2 = 0 THEN 'UPI'
        ELSE 'CASH'
    END,
    'PAID',
    o.subtotal,
    o.discount_amount,
    o.tax_rate,
    o.tax_amount,
    o.grand_total,
    CASE
        WHEN o.id % 3 = 0 THEN CONCAT('CARD-****-', 4000 + o.id)
        WHEN o.id % 2 = 0 THEN CONCAT('UPI-FS2026-', 9000 + o.id)
        ELSE CONCAT('CASH-RCPT-', 1000 + o.id)
    END,
    o.completed_at,
    o.completed_at,
    o.completed_at
FROM orders o
WHERE o.status = 'COMPLETED';

-- 15. Recompute Customer Metrics from Completed Orders
UPDATE customers c
JOIN (
    SELECT
        customer_id,
        COUNT(*) AS cnt,
        COALESCE(SUM(grand_total), 0.00) AS spent,
        FLOOR(COALESCE(SUM(grand_total), 0.00) / 100) * 5 AS pts
    FROM orders
    WHERE status = 'COMPLETED' AND customer_id IS NOT NULL
    GROUP BY customer_id
) agg ON c.id = agg.customer_id
SET
    c.total_orders = agg.cnt,
    c.total_spent = agg.spent,
    c.loyalty_points = agg.pts;

-- 16. Inventory Transactions (Restock + Consumption History for AI Stock Forecasting)
INSERT INTO inventory_transactions (ingredient_id, transaction_type, quantity_change, stock_before, stock_after, unit_cost, reference_order_id, notes, created_at) VALUES
(1, 'RESTOCK', 12.000, 2.000, 14.000, 320.00, NULL, 'Weekly dairy stock delivery', DATE_SUB(NOW(), INTERVAL 12 DAY)),
(1, 'CONSUMPTION', -2.200, 14.000, 11.800, 320.00, 11, 'Auto consumption from orders', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(1, 'CONSUMPTION', -3.100, 11.800, 8.700, 320.00, 17, 'Auto consumption from orders', DATE_SUB(NOW(), INTERVAL 6 DAY)),
(1, 'CONSUMPTION', -4.200, 8.700, 4.500, 320.00, 28, 'Weekend paneer usage', DATE_SUB(NOW(), INTERVAL 1 DAY)),

(2, 'RESTOCK', 20.000, 6.000, 26.000, 290.00, NULL, 'Cold chain poultry restock', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(2, 'CONSUMPTION', -3.400, 26.000, 22.600, 290.00, 13, 'Auto consumption from orders', DATE_SUB(NOW(), INTERVAL 8 DAY)),
(2, 'CONSUMPTION', -3.600, 22.600, 19.000, 290.00, 22, 'Auto consumption from orders', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(2, 'CONSUMPTION', -3.000, 19.000, 16.000, 290.00, 26, 'Lunch rush chicken prep', DATE_SUB(NOW(), INTERVAL 4 HOUR)),

(4, 'RESTOCK', 10.000, 1.500, 11.500, 410.00, NULL, 'Butter & cream batch', DATE_SUB(NOW(), INTERVAL 11 DAY)),
(4, 'CONSUMPTION', -2.800, 11.500, 8.700, 410.00, 17, 'Curry & naan finishing', DATE_SUB(NOW(), INTERVAL 7 DAY)),
(4, 'CONSUMPTION', -3.100, 8.700, 5.600, 410.00, 20, 'Weekend gravy prep', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(4, 'CONSUMPTION', -2.400, 5.600, 3.200, 410.00, 29, 'Today lunch cream prep', DATE_SUB(NOW(), INTERVAL 2 HOUR)),

(8, 'RESTOCK', 10.000, 2.000, 12.000, 480.00, NULL, 'Mozzarella & cheddar blocks', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(8, 'CONSUMPTION', -2.900, 12.000, 9.100, 480.00, 15, 'Woodfire pizzas & burgers', DATE_SUB(NOW(), INTERVAL 7 DAY)),
(8, 'CONSUMPTION', -2.800, 9.100, 6.300, 480.00, 21, 'Loaded fries & pizzas', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(8, 'CONSUMPTION', -2.500, 6.300, 3.800, 480.00, 27, 'Today fast food prep', DATE_SUB(NOW(), INTERVAL 3 HOUR)),

(14, 'RESTOCK', 4.000, 0.800, 4.800, 820.00, NULL, 'Single-origin coffee bags', DATE_SUB(NOW(), INTERVAL 14 DAY)),
(14, 'CONSUMPTION', -1.200, 4.800, 3.600, 820.00, 14, 'Cold brew batch 1', DATE_SUB(NOW(), INTERVAL 9 DAY)),
(14, 'CONSUMPTION', -1.000, 3.600, 2.600, 820.00, 16, 'Cold brew batch 2', DATE_SUB(NOW(), INTERVAL 5 DAY)),
(14, 'CONSUMPTION', -0.800, 2.600, 1.800, 820.00, 23, 'Cold brew batch 3', DATE_SUB(NOW(), INTERVAL 2 DAY)),

(11, 'RESTOCK', 25.000, 5.000, 30.000, 115.00, NULL, 'Frozen cut fries crates', DATE_SUB(NOW(), INTERVAL 8 DAY)),
(11, 'CONSUMPTION', -4.200, 30.000, 25.800, 115.00, 16, 'Burger combos & fries', DATE_SUB(NOW(), INTERVAL 5 DAY)),
(11, 'CONSUMPTION', -3.800, 25.800, 22.000, 115.00, 27, 'Takeaway fries orders', DATE_SUB(NOW(), INTERVAL 3 HOUR));

-- 17. Sales History (Aggregated directly from historical & today's orders, plus supplementary historical baseline days for richer ML time-series)
INSERT INTO sales_history (sales_date, total_orders, completed_orders, cancelled_orders, gross_sales, total_discount, total_tax, net_revenue, avg_order_value, top_category, top_food_item)
SELECT
    DATE(o.created_at) AS sales_date,
    COUNT(*) AS total_orders,
    SUM(CASE WHEN o.status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_orders,
    SUM(CASE WHEN o.status = 'CANCELLED' THEN 1 ELSE 0 END) AS cancelled_orders,
    COALESCE(SUM(CASE WHEN o.status = 'COMPLETED' THEN o.subtotal ELSE 0 END), 0.00) AS gross_sales,
    COALESCE(SUM(CASE WHEN o.status = 'COMPLETED' THEN o.discount_amount ELSE 0 END), 0.00) AS total_discount,
    COALESCE(SUM(CASE WHEN o.status = 'COMPLETED' THEN o.tax_amount ELSE 0 END), 0.00) AS total_tax,
    COALESCE(SUM(CASE WHEN o.status = 'COMPLETED' THEN o.grand_total ELSE 0 END), 0.00) AS net_revenue,
    COALESCE(ROUND(AVG(CASE WHEN o.status = 'COMPLETED' THEN o.grand_total END), 2), 0.00) AS avg_order_value,
    'Main Course',
    'Butter Chicken Signature Bowl'
FROM orders o
WHERE o.status IN ('COMPLETED', 'CANCELLED')
GROUP BY DATE(o.created_at)
ON DUPLICATE KEY UPDATE
    total_orders = VALUES(total_orders),
    completed_orders = VALUES(completed_orders),
    cancelled_orders = VALUES(cancelled_orders),
    gross_sales = VALUES(gross_sales),
    total_discount = VALUES(total_discount),
    total_tax = VALUES(total_tax),
    net_revenue = VALUES(net_revenue),
    avg_order_value = VALUES(avg_order_value);

-- Add additional smooth daily history rows (only for dates without orders above) so ML sales forecaster has 30+ continuous days
INSERT IGNORE INTO sales_history (sales_date, total_orders, completed_orders, cancelled_orders, gross_sales, total_discount, total_tax, net_revenue, avg_order_value, top_category, top_food_item) VALUES
(DATE_SUB(CURDATE(), INTERVAL 34 DAY), 2, 2, 0, 1280.00, 0.00, 64.00, 1344.00, 672.00, 'Main Course', 'Butter Chicken Signature Bowl'),
(DATE_SUB(CURDATE(), INTERVAL 32 DAY), 2, 2, 0, 1420.00, 50.00, 68.50, 1438.50, 719.25, 'Fast Food', 'Margherita Woodfire Pizza'),
(DATE_SUB(CURDATE(), INTERVAL 30 DAY), 3, 2, 1, 1510.00, 0.00, 75.50, 1585.50, 792.75, 'Main Course', 'Dal Makhani & Butter Naan'),
(DATE_SUB(CURDATE(), INTERVAL 28 DAY), 3, 3, 0, 1790.00, 60.00, 86.50, 1816.50, 605.50, 'Main Course', 'Butter Chicken Signature Bowl'),
(DATE_SUB(CURDATE(), INTERVAL 26 DAY), 2, 2, 0, 1350.00, 0.00, 67.50, 1417.50, 708.75, 'Starters', 'Paneer Tikka Platter'),
(DATE_SUB(CURDATE(), INTERVAL 24 DAY), 3, 3, 0, 1980.00, 80.00, 95.00, 1995.00, 665.00, 'Main Course', 'Butter Chicken Signature Bowl'),
(DATE_SUB(CURDATE(), INTERVAL 22 DAY), 3, 3, 0, 2120.00, 60.00, 103.00, 2163.00, 721.00, 'Fast Food', 'Smash Cheeseburger & Fries'),
(DATE_SUB(CURDATE(), INTERVAL 20 DAY), 2, 2, 0, 1460.00, 0.00, 73.00, 1533.00, 766.50, 'Main Course', 'Paneer Lababdar Combo'),
(DATE_SUB(CURDATE(), INTERVAL 18 DAY), 3, 3, 0, 1890.00, 40.00, 92.50, 1942.50, 647.50, 'Main Course', 'Butter Chicken Signature Bowl'),
(DATE_SUB(CURDATE(), INTERVAL 16 DAY), 3, 3, 0, 2240.00, 90.00, 107.50, 2257.50, 752.50, 'Main Course', 'Butter Chicken Signature Bowl'),
(DATE_SUB(CURDATE(), INTERVAL 15 DAY), 3, 3, 0, 2080.00, 50.00, 101.50, 2131.50, 710.50, 'Fast Food', 'Margherita Woodfire Pizza');

-- 18. Audit Logs
INSERT INTO audit_logs (username, action, entity_type, entity_id, details, ip_address, created_at) VALUES
('system', 'DATABASE_SEED', 'SYSTEM', 'ALL', 'Initialized FoodSphere schema and realistic baseline restaurant data', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 1 HOUR)),
('system', 'INVENTORY_ALERT', 'INGREDIENT', '1,4,8,14', 'Low stock threshold triggered for Fresh Paneer, Fresh Cream & Butter, Mozzarella & Cheddar Cheese, Specialty Cold Brew Roast', '127.0.0.1', DATE_SUB(NOW(), INTERVAL 30 MINUTE));
