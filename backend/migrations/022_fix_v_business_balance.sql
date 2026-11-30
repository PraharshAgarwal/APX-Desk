-- Migration 022: Fix v_business_balance sign convention
-- current_balance = SUM(debits) - SUM(credits)
-- Positive current_balance = business owes money (outstanding)
-- Negative current_balance = business has overpaid (credit in their favour)

CREATE OR REPLACE VIEW v_business_balance AS
SELECT
  b.id                  AS business_id,
  b.name                AS business_name,
  b.credit_limit,
  COALESCE(SUM(CASE WHEN cl.type = 'credit' THEN cl.amount ELSE 0 END), 0) AS total_credits,
  COALESCE(SUM(CASE WHEN cl.type = 'debit'  THEN cl.amount ELSE 0 END), 0) AS total_debits,
  -- current_balance: positive = owes money, negative = overpaid
  COALESCE(SUM(CASE WHEN cl.type = 'debit' THEN cl.amount ELSE -cl.amount END), 0) AS current_balance,
  -- available_credit: how much more they can order on credit
  b.credit_limit - COALESCE(SUM(CASE WHEN cl.type = 'debit' THEN cl.amount ELSE -cl.amount END), 0) AS available_credit
FROM businesses b
LEFT JOIN credit_ledger cl ON cl.business_id = b.id
GROUP BY b.id, b.name, b.credit_limit;
