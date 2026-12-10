-- Store the selected manual-transfer channel on each order.
-- Existing orders remain valid with NULL payment_method; new submissions must
-- provide one of the supported methods in the application layer.
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_method TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_payment_method_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_method_check
      CHECK (payment_method IS NULL OR payment_method IN ('vodafone_cash', 'instapay'));
  END IF;
END $$;

-- Prevent the same transaction reference from being attached to two orders
-- for the same transfer channel. Legacy rows with no channel are unaffected.
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_payment_method_reference_unique
  ON public.orders (payment_method, lower(btrim(payment_transaction_reference)))
  WHERE payment_method IS NOT NULL AND payment_transaction_reference IS NOT NULL;
