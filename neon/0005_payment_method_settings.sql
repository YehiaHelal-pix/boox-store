-- Store the selected manual-transfer channel on each order.
-- Existing orders remain valid with NULL payment_method.
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_method TEXT;

-- Prevent the same transaction reference from being attached to two orders
-- for the same transfer channel. Legacy rows with no channel are unaffected.
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_payment_method_reference_unique
  ON public.orders (payment_method, lower(btrim(payment_transaction_reference)))
  WHERE payment_method IS NOT NULL AND payment_transaction_reference IS NOT NULL;
