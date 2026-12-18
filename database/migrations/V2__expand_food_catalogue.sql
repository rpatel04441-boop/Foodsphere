-- =============================================================================
-- FoodSphere V2 Migration: Expanded 88-Item Food Catalogue, Images & Bestsellers
-- Safe & Idempotent: Never deletes existing data; never duplicates records.
-- =============================================================================

USE foodsphere_db;

-- 1. Ensure is_bestseller column exists on food_items (MySQL 8.0+ and MariaDB 10.4+ compatible)
SET @col_exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'food_items'
      AND COLUMN_NAME = 'is_bestseller'
);

SET @add_col_sql := IF(
    @col_exists = 0,
    'ALTER TABLE food_items ADD COLUMN is_bestseller BOOLEAN NOT NULL DEFAULT FALSE AFTER is_veg',
    'SELECT 1'
);

PREPARE stmt_add_is_bestseller FROM @add_col_sql;
EXECUTE stmt_add_is_bestseller;
DEALLOCATE PREPARE stmt_add_is_bestseller;

-- 2. Add new regional/cuisine categories while preserving existing categories 1..5
INSERT INTO food_categories (name, description, display_order, is_active)
SELECT 'North Indian', 'Rich Mughlai gravies, tandoor classics, and freshly baked Indian breads', 6, TRUE
WHERE NOT EXISTS (SELECT 1 FROM food_categories WHERE LOWER(name) = 'north indian');

INSERT INTO food_categories (name, description, display_order, is_active)
SELECT 'South Indian', 'Crispy dosas, steamed idlis, vadas, uttapams, and coastal rice specialties', 7, TRUE
WHERE NOT EXISTS (SELECT 1 FROM food_categories WHERE LOWER(name) = 'south indian');

INSERT INTO food_categories (name, description, display_order, is_active)
SELECT 'Chinese', 'Wok-tossed Indo-Chinese noodles, fried rice, momos, and sizzling starters', 8, TRUE
WHERE NOT EXISTS (SELECT 1 FROM food_categories WHERE LOWER(name) = 'chinese');

-- 3. Attach genuine local photographs & bestseller flags to existing 20 dishes (preserving existing uploads)
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/paneer-tikka-platter.jpg'), is_bestseller = TRUE WHERE name = 'Paneer Tikka Platter';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/crispy-honey-chilli-lotus-stem.jpg') WHERE name = 'Crispy Honey Chilli Lotus Stem';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/chicken-malai-kebab.jpg'), is_bestseller = TRUE WHERE name = 'Chicken Malai Kebab';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/herb-garlic-bruschetta.jpg') WHERE name = 'Herb Garlic Bruschetta';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/butter-chicken-signature-bowl.jpg'), is_bestseller = TRUE WHERE name = 'Butter Chicken Signature Bowl';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/dal-makhani-butter-naan.jpg'), is_bestseller = TRUE WHERE name = 'Dal Makhani & Butter Naan';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/truffle-mushroom-risotto.jpg') WHERE name = 'Truffle Mushroom Risotto';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/paneer-lababdar-combo.jpg') WHERE name = 'Paneer Lababdar Combo';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/smash-cheeseburger-fries.jpg'), is_bestseller = TRUE WHERE name = 'Smash Cheeseburger & Fries';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/margherita-woodfire-pizza.jpg'), is_bestseller = TRUE WHERE name = 'Margherita Woodfire Pizza';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/spicy-peri-peri-veg-wrap.jpg') WHERE name = 'Spicy Peri-Peri Veg Wrap';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/loaded-masala-fries.jpg') WHERE name = 'Loaded Masala Fries';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/fresh-mint-virgin-mojito.jpg'), is_bestseller = TRUE WHERE name = 'Fresh Mint Virgin Mojito';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/cold-brew-artisanal-coffee.jpg') WHERE name = 'Cold Brew Artisanal Coffee';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/mango-basil-cooler.jpg') WHERE name = 'Mango Basil Cooler';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/classic-masala-chai-flask.jpg') WHERE name = 'Classic Masala Chai Flask';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/sizzling-chocolate-brownie.jpg') WHERE name = 'Sizzling Chocolate Brownie';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/saffron-rasmalai-cheesecake.jpg') WHERE name = 'Saffron Rasmalai Cheesecake';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/tiramisu-jar.jpg') WHERE name = 'Tiramisu Jar';
UPDATE food_items SET image_url = COALESCE(image_url, '/uploads/food/gulab-jamun-cr-me-tart.jpg') WHERE name LIKE 'Gulab Jamun Cr%';

-- 4. Insert 68 New Food Items across North Indian, South Indian, Chinese, Fast Food, Beverages, Desserts
-- Using INSERT ... SELECT ... WHERE NOT EXISTS to guarantee zero duplicates on repeated execution

-- NORTH INDIAN (12)
INSERT INTO food_items (category_id, name, description, price, preparation_time_minutes, image_url, is_available, is_veg, is_bestseller, calories)
SELECT c.id, v.name, v.description, v.price, v.prep, v.img, TRUE, v.veg, v.best, v.cal
FROM food_categories c
JOIN (
    SELECT 'Paneer Butter Masala' AS name, 'Soft cottage cheese simmered in creamy tomato-butter makhani gravy with kasuri methi' AS description, 310.00 AS price, 20 AS prep, '/uploads/food/paneer-butter-masala.jpg' AS img, TRUE AS veg, TRUE AS best, 540 AS cal
    UNION ALL SELECT 'Shahi Paneer', 'Royal Mughlai paneer curry cooked in saffron, cashew, and aromatic cardamom cream', 320.00, 22, '/uploads/food/shahi-paneer.jpg', TRUE, FALSE, 560
    UNION ALL SELECT 'Dal Makhani', '24-hour slow-cooked black urad lentils finished with white butter and fresh cream', 260.00, 20, '/uploads/food/dal-makhani.jpg', TRUE, TRUE, 470
    UNION ALL SELECT 'Kadai Paneer', 'Wok-tossed paneer with bell peppers, onions, and freshly pounded coriander-chilli masala', 300.00, 20, '/uploads/food/kadai-paneer.jpg', TRUE, FALSE, 490
    UNION ALL SELECT 'Chole Bhature', 'Spiced Amritsari chickpea curry served with two fluffy golden bhaturas and pickle', 220.00, 16, '/uploads/food/chole-bhature.jpg', TRUE, TRUE, 620
    UNION ALL SELECT 'Butter Chicken', 'Tandoor-roasted chicken tikka folded into velvety spiced tomato-butter sauce', 380.00, 24, '/uploads/food/butter-chicken.jpg', FALSE, TRUE, 640
    UNION ALL SELECT 'Chicken Tikka', 'Succulent boneless chicken chunks marinated in hung curd, Kashmiri chilli, and char-grilled', 340.00, 20, '/uploads/food/chicken-tikka.jpg', FALSE, TRUE, 430
    UNION ALL SELECT 'Dal Tadka', 'Comforting yellow toor and moong lentils tempered with cumin, garlic, and ghee', 210.00, 15, '/uploads/food/dal-tadka.jpg', TRUE, FALSE, 340
    UNION ALL SELECT 'Garlic Naan', 'Leavened tandoor flatbread brushed with roasted minced garlic and melted butter', 85.00, 8, '/uploads/food/garlic-naan.jpg', TRUE, TRUE, 240
    UNION ALL SELECT 'Tandoori Roti', 'Whole wheat crisp Indian flatbread baked fresh in a clay tandoor', 45.00, 6, '/uploads/food/tandoori-roti.jpg', TRUE, FALSE, 140
    UNION ALL SELECT 'Palak Paneer', 'Velvety farm spinach puree simmered with fresh paneer cubes and tempered garlic', 295.00, 20, '/uploads/food/palak-paneer.jpg', TRUE, FALSE, 410
    UNION ALL SELECT 'Aloo Paratha with Curd', 'Crisp whole wheat stuffed potato flatbread served with chilled curd and mango pickle', 140.00, 14, '/uploads/food/aloo-paratha-with-curd.jpg', TRUE, FALSE, 380
) v
WHERE c.name = 'North Indian'
  AND NOT EXISTS (SELECT 1 FROM food_items fi WHERE LOWER(fi.name) = LOWER(v.name));

-- SOUTH INDIAN (10)
INSERT INTO food_items (category_id, name, description, price, preparation_time_minutes, image_url, is_available, is_veg, is_bestseller, calories)
SELECT c.id, v.name, v.description, v.price, v.prep, v.img, TRUE, v.veg, v.best, v.cal
FROM food_categories c
JOIN (
    SELECT 'Masala Dosa' AS name, 'Golden fermented rice crepe filled with spiced potato masala, served with sambhar and chutneys' AS description, 170.00 AS price, 14 AS prep, '/uploads/food/masala-dosa.jpg' AS img, TRUE AS veg, TRUE AS best, 380 AS cal
    UNION ALL SELECT 'Plain Dosa', 'Crisp paper-thin golden dosa roasted with clarified butter, paired with coconut chutney & sambhar', 130.00, 10, '/uploads/food/plain-dosa.jpg', TRUE, FALSE, 260
    UNION ALL SELECT 'Idli Sambhar', 'Three pillowy steamed rice cakes served piping hot with drumstick sambhar and twin chutneys', 120.00, 10, '/uploads/food/idli-sambhar.jpg', TRUE, TRUE, 240
    UNION ALL SELECT 'Medu Vada', 'Crispy spiced urad dal lentil doughnuts with curry leaves, served with sambhar and chutney', 130.00, 12, '/uploads/food/medu-vada.jpg', TRUE, FALSE, 310
    UNION ALL SELECT 'Onion Uttapam', 'Thick savory lentil-rice pancake topped with caramelized onions, green chillies, and coriander', 160.00, 14, '/uploads/food/onion-uttapam.jpg', TRUE, FALSE, 330
    UNION ALL SELECT 'Mysore Dosa', 'Crisp dosa smeared with fiery red garlic-chilli Mysore chutney and spiced potato filling', 190.00, 15, '/uploads/food/mysore-dosa.jpg', TRUE, TRUE, 410
    UNION ALL SELECT 'Lemon Rice', 'Fragrant South Indian tempered rice tossed with fresh lemon juice, mustard seeds, and peanuts', 150.00, 12, '/uploads/food/lemon-rice.jpg', TRUE, FALSE, 350
    UNION ALL SELECT 'Curd Rice', 'Cooling creamy yogurt rice finished with mustard, curry leaves, ginger, and pomegranate pearls', 140.00, 10, '/uploads/food/curd-rice.jpg', TRUE, FALSE, 310
    UNION ALL SELECT 'Ghee Roast Rava Dosa', 'Lacy crispy semolina crepe roasted in pure desi ghee with black pepper and cumin', 185.00, 14, '/uploads/food/ghee-roast-rava-dosa.jpg', TRUE, FALSE, 390
    UNION ALL SELECT 'Paneer Chettinad', 'Aromatic Karaikudi-style spiced paneer cooked with roasted peppercorns, fennel, and curry leaves', 285.00, 18, '/uploads/food/paneer-chettinad.jpg', TRUE, FALSE, 440
) v
WHERE c.name = 'South Indian'
  AND NOT EXISTS (SELECT 1 FROM food_items fi WHERE LOWER(fi.name) = LOWER(v.name));

-- CHINESE (12)
INSERT INTO food_items (category_id, name, description, price, preparation_time_minutes, image_url, is_available, is_veg, is_bestseller, calories)
SELECT c.id, v.name, v.description, v.price, v.prep, v.img, TRUE, v.veg, v.best, v.cal
FROM food_categories c
JOIN (
    SELECT 'Veg Hakka Noodles' AS name, 'High-flame wok-tossed noodles with crisp julienned cabbage, carrots, bell peppers, and soy' AS description, 210.00 AS price, 15 AS prep, '/uploads/food/veg-hakka-noodles.jpg' AS img, TRUE AS veg, TRUE AS best, 440 AS cal
    UNION ALL SELECT 'Chicken Hakka Noodles', 'Street-style smoky wok-tossed hakka noodles loaded with tender chicken strips and greens', 250.00, 16, '/uploads/food/chicken-hakka-noodles.jpg', FALSE, FALSE, 510
    UNION ALL SELECT 'Veg Fried Rice', 'Aromatic long-grain rice stir-fried with sweet corn, French beans, spring onions, and sesame oil', 200.00, 14, '/uploads/food/veg-fried-rice.jpg', TRUE, FALSE, 410
    UNION ALL SELECT 'Chicken Fried Rice', 'Savory Indo-Chinese fried rice tossed with scrambled egg, diced chicken, and roasted garlic', 245.00, 16, '/uploads/food/chicken-fried-rice.jpg', FALSE, FALSE, 490
    UNION ALL SELECT 'Veg Manchurian', 'Crispy vegetable dumplings tossed in tangy garlic-soy-ginger Manchurian gravy', 220.00, 16, '/uploads/food/veg-manchurian.jpg', TRUE, TRUE, 420
    UNION ALL SELECT 'Chilli Paneer', 'Batter-fried cottage cheese tossed with diced peppers, green chillies, and fiery soy glaze', 260.00, 16, '/uploads/food/chilli-paneer.jpg', TRUE, TRUE, 460
    UNION ALL SELECT 'Spring Rolls', 'Golden crunchy pastry rolls stuffed with seasoned glass noodles and shredded veggies', 180.00, 12, '/uploads/food/spring-rolls.jpg', TRUE, FALSE, 320
    UNION ALL SELECT 'Steamed Momos', 'Delicate steamed Himalayan dumplings stuffed with minced veggies, served with fiery red chutney', 160.00, 14, '/uploads/food/steamed-momos.jpg', TRUE, TRUE, 280
    UNION ALL SELECT 'Fried Momos', 'Crisp golden pan-fried vegetable momos served with spicy Schezwan dipping sauce', 180.00, 14, '/uploads/food/fried-momos.jpg', TRUE, FALSE, 360
    UNION ALL SELECT 'Chilli Chicken', 'Crispy boneless chicken wok-tossed with garlic, bell peppers, spring onions, and chilli sauce', 290.00, 18, '/uploads/food/chilli-chicken.jpg', FALSE, TRUE, 490
    UNION ALL SELECT 'Veg Schezwan Noodles', 'Fiery wok-tossed noodles coated in house-crafted roasted red chilli Schezwan sauce', 225.00, 15, '/uploads/food/veg-schezwan-noodles.jpg', TRUE, FALSE, 460
    UNION ALL SELECT 'Crispy Chilli Corn', 'Crunchy golden sweet corn kernels tossed with cracked pepper, spring onion, and tangy chilli dust', 210.00, 13, '/uploads/food/crispy-chilli-corn.jpg', TRUE, FALSE, 370
) v
WHERE c.name = 'Chinese'
  AND NOT EXISTS (SELECT 1 FROM food_items fi WHERE LOWER(fi.name) = LOWER(v.name));

-- FAST FOOD (12)
INSERT INTO food_items (category_id, name, description, price, preparation_time_minutes, image_url, is_available, is_veg, is_bestseller, calories)
SELECT c.id, v.name, v.description, v.price, v.prep, v.img, TRUE, v.veg, v.best, v.cal
FROM food_categories c
JOIN (
    SELECT 'Margherita Pizza' AS name, 'Classic hand-tossed thin crust with crushed plum tomato sauce, mozzarella, and fresh basil' AS description, 299.00 AS price, 16 AS prep, '/uploads/food/margherita-pizza.jpg' AS img, TRUE AS veg, TRUE AS best, 610 AS cal
    UNION ALL SELECT 'Farmhouse Pizza', 'Loaded garden pizza topped with crisp capsicum, mushrooms, sweet corn, and red onions', 379.00, 18, '/uploads/food/farmhouse-pizza.jpg', TRUE, TRUE, 680
    UNION ALL SELECT 'Paneer Pizza', 'Spiced tandoori paneer cubes, red paprika, onions, and bubbling mozzarella on fresh crust', 359.00, 18, '/uploads/food/paneer-pizza.jpg', TRUE, FALSE, 690
    UNION ALL SELECT 'Veg Burger', 'Crispy herb-potato vegetable patty with iceberg lettuce, tomatoes, and signature burger sauce', 149.00, 12, '/uploads/food/veg-burger.jpg', TRUE, FALSE, 430
    UNION ALL SELECT 'Cheese Burger', 'Melted double cheddar cheese layered over seared patty, gherkins, and brioche bun', 179.00, 12, '/uploads/food/cheese-burger.jpg', TRUE, TRUE, 510
    UNION ALL SELECT 'Chicken Burger', 'Crispy buttermilk-fried chicken fillet with creamy slaw, pickles, and toasted sesame bun', 219.00, 14, '/uploads/food/chicken-burger.jpg', FALSE, TRUE, 580
    UNION ALL SELECT 'French Fries', 'Golden crisp salted potato fries served hot with classic tomato ketchup', 119.00, 8, '/uploads/food/french-fries.jpg', TRUE, FALSE, 320
    UNION ALL SELECT 'Peri Peri Fries', 'Crunchy fries dusted generously with tangy African bird-eye peri-peri spice and cheese dip', 149.00, 10, '/uploads/food/peri-peri-fries.jpg', TRUE, TRUE, 350
    UNION ALL SELECT 'Grilled Sandwich', 'Toasted sourdough layered with garden veggies, mint chutney, and melted cheddar', 169.00, 10, '/uploads/food/grilled-sandwich.jpg', TRUE, FALSE, 390
    UNION ALL SELECT 'Club Sandwich', 'Triple-decker toasted club layered with roast chicken, fried egg, lettuce, and mayo', 229.00, 12, '/uploads/food/club-sandwich.jpg', FALSE, FALSE, 540
    UNION ALL SELECT 'Paneer Tikka Sandwich', 'Smoky grilled cottage cheese tikka slices pressed in buttered multigrain bread', 199.00, 12, '/uploads/food/paneer-tikka-sandwich.jpg', TRUE, FALSE, 450
    UNION ALL SELECT 'Cheesy Garlic Bread', 'Warm garlic herb baguette slices baked with mozzarella and oregano flakes', 159.00, 10, '/uploads/food/cheesy-garlic-bread.jpg', TRUE, FALSE, 360
) v
WHERE c.name = 'Fast Food'
  AND NOT EXISTS (SELECT 1 FROM food_items fi WHERE LOWER(fi.name) = LOWER(v.name));

-- BEVERAGES (12)
INSERT INTO food_items (category_id, name, description, price, preparation_time_minutes, image_url, is_available, is_veg, is_bestseller, calories)
SELECT c.id, v.name, v.description, v.price, v.prep, v.img, TRUE, v.veg, v.best, v.cal
FROM food_categories c
JOIN (
    SELECT 'Mango Shake' AS name, 'Thick Alphonso mango milkshake blended with chilled dairy cream and mango chunks' AS description, 150.00 AS price, 6 AS prep, '/uploads/food/mango-shake.jpg' AS img, TRUE AS veg, TRUE AS best, 240 AS cal
    UNION ALL SELECT 'Cold Coffee', 'Rich espresso whipped with chilled milk, vanilla ice cream, and chocolate drizzle', 160.00, 6, '/uploads/food/cold-coffee.jpg', TRUE, TRUE, 210
    UNION ALL SELECT 'Chocolate Shake', 'Decadent Belgian cocoa shake topped with whipped cream and dark chocolate shavings', 170.00, 6, '/uploads/food/chocolate-shake.jpg', TRUE, FALSE, 290
    UNION ALL SELECT 'Sweet Lassi', 'Traditional Punjabi churned yogurt drink lightly scented with rose water and cardamom', 110.00, 5, '/uploads/food/sweet-lassi.jpg', TRUE, FALSE, 190
    UNION ALL SELECT 'Mango Lassi', 'Creamy probiotic yogurt blended smooth with sweet golden Alphonso mango pulp', 140.00, 5, '/uploads/food/mango-lassi.jpg', TRUE, TRUE, 220
    UNION ALL SELECT 'Fresh Lime Soda', 'Zesty hand-squeezed lime topped with chilled sparkling soda (sweet/salted)', 95.00, 4, '/uploads/food/fresh-lime-soda.jpg', TRUE, FALSE, 85
    UNION ALL SELECT 'Masala Chai', 'Authentic slow-brewed Assam tea infused with crushed ginger, green cardamom, and spices', 70.00, 6, '/uploads/food/masala-chai.jpg', TRUE, TRUE, 95
    UNION ALL SELECT 'Cappuccino', 'Double-shot freshly pulled Arabica espresso topped with velvety micro-foam', 150.00, 6, '/uploads/food/cappuccino.jpg', TRUE, FALSE, 120
    UNION ALL SELECT 'Fresh Orange Juice', '100% cold-pressed Nagpur oranges with zero added sugar or preservatives', 145.00, 5, '/uploads/food/fresh-orange-juice.jpg', TRUE, FALSE, 110
    UNION ALL SELECT 'Mineral Water', 'Chilled 1-liter sealed natural spring mineral water bottle', 40.00, 1, '/uploads/food/mineral-water.jpg', TRUE, FALSE, 0
    UNION ALL SELECT 'Iced Peach Tea', 'Crisp black tea shaken over ice with white peach nectar and lemon zest', 135.00, 5, '/uploads/food/iced-peach-tea.jpg', TRUE, FALSE, 105
    UNION ALL SELECT 'Strawberry Milkshake', 'Fresh garden strawberries blended with chilled milk and vanilla cream', 165.00, 6, '/uploads/food/strawberry-milkshake.jpg', TRUE, FALSE, 250
) v
WHERE c.name = 'Beverages'
  AND NOT EXISTS (SELECT 1 FROM food_items fi WHERE LOWER(fi.name) = LOWER(v.name));

-- DESSERTS (10)
INSERT INTO food_items (category_id, name, description, price, preparation_time_minutes, image_url, is_available, is_veg, is_bestseller, calories)
SELECT c.id, v.name, v.description, v.price, v.prep, v.img, TRUE, v.veg, v.best, v.cal
FROM food_categories c
JOIN (
    SELECT 'Gulab Jamun' AS name, 'Two warm melt-in-mouth khoya dumplings soaked in rose-cardamom saffron syrup' AS description, 120.00 AS price, 8 AS prep, '/uploads/food/gulab-jamun.jpg' AS img, TRUE AS veg, TRUE AS best, 340 AS cal
    UNION ALL SELECT 'Rasmalai', 'Soft poached cottage cheese medallions soaked in chilled saffron pistachio rabri', 150.00, 6, '/uploads/food/rasmalai.png', TRUE, TRUE, 310
    UNION ALL SELECT 'Chocolate Brownie', 'Warm dense dark chocolate walnut fudge brownie drizzled with ganache', 180.00, 10, '/uploads/food/chocolate-brownie.jpg', TRUE, TRUE, 420
    UNION ALL SELECT 'Vanilla Ice Cream', 'Two generous scoops of Madagascar vanilla bean artisanal ice cream', 110.00, 4, '/uploads/food/vanilla-ice-cream.jpg', TRUE, FALSE, 230
    UNION ALL SELECT 'Chocolate Ice Cream', 'Rich Belgian dark chocolate scoop finished with cocoa nibs', 125.00, 4, '/uploads/food/chocolate-ice-cream.jpg', TRUE, FALSE, 260
    UNION ALL SELECT 'Cheesecake', 'Classic creamy baked New York cheesecake topped with berry compote', 240.00, 6, '/uploads/food/cheesecake.jpg', TRUE, FALSE, 440
    UNION ALL SELECT 'Chocolate Lava Cake', 'Warm dark chocolate souffle cake with an oozing molten chocolate center', 210.00, 12, '/uploads/food/chocolate-lava-cake.jpg', TRUE, TRUE, 460
    UNION ALL SELECT 'Kheer', 'Slow-simmered basmati rice pudding infused with saffron strands, almonds, and cardamom', 140.00, 8, '/uploads/food/kheer.jpg', TRUE, FALSE, 290
    UNION ALL SELECT 'Gajar Ka Halwa', 'Traditional winter red carrot pudding slow-cooked in ghee, khoya, and roasted cashews', 160.00, 10, '/uploads/food/gajar-ka-halwa.jpg', TRUE, FALSE, 350
    UNION ALL SELECT 'Mango Kulfi', 'Traditional dense malai kulfi infused with Alphonso mango and crushed pistachios', 130.00, 5, '/uploads/food/mango-kulfi.jpg', TRUE, FALSE, 240
) v
WHERE c.name = 'Desserts'
  AND NOT EXISTS (SELECT 1 FROM food_items fi WHERE LOWER(fi.name) = LOWER(v.name));

-- 5. Safe sample orders across North Indian, South Indian, and Chinese so AI analytics reflect all categories immediately
INSERT INTO orders (order_number, customer_id, table_id, order_type, status, subtotal, discount_percent, discount_amount, tax_rate, tax_amount, grand_total, inventory_deducted, notes, completed_at, created_at, updated_at)
SELECT 'FS-CAT-001', 2, 3, 'DINE_IN', 'COMPLETED', 665.00, 0.00, 0.00, 5.00, 33.25, 698.25, TRUE, 'North Indian lunch combo', DATE_SUB(NOW(), INTERVAL 3 HOUR), DATE_SUB(NOW(), INTERVAL 4 HOUR), DATE_SUB(NOW(), INTERVAL 3 HOUR)
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'FS-CAT-001');

INSERT INTO order_items (order_id, food_item_id, item_name, quantity, unit_price, line_total)
SELECT o.id, fi.id, fi.name, 1, fi.price, fi.price
FROM orders o JOIN food_items fi ON fi.name IN ('Paneer Butter Masala', 'Garlic Naan', 'Dal Makhani')
WHERE o.order_number = 'FS-CAT-001'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.food_item_id = fi.id);

INSERT INTO orders (order_number, customer_id, table_id, order_type, status, subtotal, discount_percent, discount_amount, tax_rate, tax_amount, grand_total, inventory_deducted, notes, completed_at, created_at, updated_at)
SELECT 'FS-CAT-002', 4, 6, 'DINE_IN', 'COMPLETED', 450.00, 0.00, 0.00, 5.00, 22.50, 472.50, TRUE, 'South Indian breakfast platter', DATE_SUB(NOW(), INTERVAL 2 HOUR), DATE_SUB(NOW(), INTERVAL 3 HOUR), DATE_SUB(NOW(), INTERVAL 2 HOUR)
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'FS-CAT-002');

INSERT INTO order_items (order_id, food_item_id, item_name, quantity, unit_price, line_total)
SELECT o.id, fi.id, fi.name, 1, fi.price, fi.price
FROM orders o JOIN food_items fi ON fi.name IN ('Masala Dosa', 'Idli Sambhar', 'Cold Coffee')
WHERE o.order_number = 'FS-CAT-002'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.food_item_id = fi.id);

INSERT INTO orders (order_number, customer_id, table_id, order_type, status, subtotal, discount_percent, discount_amount, tax_rate, tax_amount, grand_total, inventory_deducted, notes, completed_at, created_at, updated_at)
SELECT 'FS-CAT-003', 1, 11, 'DINE_IN', 'COMPLETED', 630.00, 0.00, 0.00, 5.00, 31.50, 661.50, TRUE, 'Indo-Chinese evening meal', DATE_SUB(NOW(), INTERVAL 1 HOUR), DATE_SUB(NOW(), INTERVAL 2 HOUR), DATE_SUB(NOW(), INTERVAL 1 HOUR)
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = 'FS-CAT-003');

INSERT INTO order_items (order_id, food_item_id, item_name, quantity, unit_price, line_total)
SELECT o.id, fi.id, fi.name, 1, fi.price, fi.price
FROM orders o JOIN food_items fi ON fi.name IN ('Veg Hakka Noodles', 'Chilli Paneer', 'Steamed Momos')
WHERE o.order_number = 'FS-CAT-003'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.food_item_id = fi.id);

-- Recompute totals on FS-CAT-001..003 and create matching PAID invoices if missing
UPDATE orders o
JOIN (SELECT order_id, SUM(line_total) AS calc_sub FROM order_items GROUP BY order_id) oi ON o.id = oi.order_id
SET
    o.subtotal = oi.calc_sub,
    o.tax_amount = ROUND(oi.calc_sub * (o.tax_rate / 100.0), 2),
    o.grand_total = ROUND(oi.calc_sub * (1.0 + o.tax_rate / 100.0), 2)
WHERE o.order_number IN ('FS-CAT-001', 'FS-CAT-002', 'FS-CAT-003');

INSERT INTO payments (invoice_number, order_id, payment_method, payment_status, subtotal, discount_amount, tax_rate, tax_amount, amount_paid, transaction_reference, paid_at, created_at, updated_at)
SELECT
    CONCAT('INV-', o.order_number),
    o.id,
    'UPI',
    'PAID',
    o.subtotal,
    o.discount_amount,
    o.tax_rate,
    o.tax_amount,
    o.grand_total,
    CONCAT('UPI-', o.order_number),
    o.completed_at,
    o.completed_at,
    o.completed_at
FROM orders o
WHERE o.order_number IN ('FS-CAT-001', 'FS-CAT-002', 'FS-CAT-003')
  AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.id);
