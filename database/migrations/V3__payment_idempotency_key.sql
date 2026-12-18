-- ============================================================================
-- FoodSphere Migration V3: Add Idempotency Key to Payments
-- Safe for both MySQL 8.0+ and MariaDB 10.4+ (re-runnable without errors)
-- ============================================================================

USE foodsphere_db;

SET @col_exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'payments'
      AND COLUMN_NAME = 'idempotency_key'
);

SET @add_col_sql := IF(
    @col_exists = 0,
    'ALTER TABLE payments ADD COLUMN idempotency_key VARCHAR(80) NULL AFTER transaction_reference',
    'SELECT 1'
);

PREPARE stmt_add_idempotency_key FROM @add_col_sql;
EXECUTE stmt_add_idempotency_key;
DEALLOCATE PREPARE stmt_add_idempotency_key;

SET @idx_exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'payments'
      AND COLUMN_NAME = 'idempotency_key'
      AND NON_UNIQUE = 0
);

SET @add_idx_sql := IF(
    @idx_exists = 0,
    'ALTER TABLE payments ADD CONSTRAINT uk_payments_idempotency_key UNIQUE (idempotency_key)',
    'SELECT 1'
);

PREPARE stmt_add_idempotency_idx FROM @add_idx_sql;
EXECUTE stmt_add_idempotency_idx;
DEALLOCATE PREPARE stmt_add_idempotency_idx;
