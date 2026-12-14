-- MySQL: run in the FinFlow database before upgrading an existing installation.
-- Older term loans may have no linked credit wallet. Preserve existing IDs and foreign keys.
SET @wallet_change = (
    SELECT CONCAT('ALTER TABLE debt_loans MODIFY COLUMN wallet_id ', COLUMN_TYPE,
                  IF(CHARACTER_SET_NAME IS NULL, '', CONCAT(' CHARACTER SET ', CHARACTER_SET_NAME, ' COLLATE ', COLLATION_NAME)),
                  ' NULL')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'debt_loans'
      AND column_name = 'wallet_id' AND is_nullable = 'NO'
);
SET @wallet_change = COALESCE(@wallet_change, 'SELECT 1');
PREPARE wallet_update FROM @wallet_change;
EXECUTE wallet_update;
DEALLOCATE PREPARE wallet_update;

SET @payment_change = IF(EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'debt_loans' AND column_name = 'monthly_payment'
), 'SELECT 1', 'ALTER TABLE debt_loans ADD COLUMN monthly_payment DECIMAL(15,0) NULL');
PREPARE payment_update FROM @payment_change;
EXECUTE payment_update;
DEALLOCATE PREPARE payment_update;
