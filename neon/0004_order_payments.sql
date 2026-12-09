-- Order transfer proof and owner review lifecycle.
-- Apply after 0001_init.sql. Payment proof is an object-storage URL only;
-- this table/these columns never contain uploaded bytes.

CREATE SEQUENCE IF NOT EXISTS public.order_number_seq
  AS INTEGER
  MINVALUE 1
  MAXVALUE 9999
  NO CYCLE;

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.orders) > 9999 THEN
    RAISE EXCEPTION 'BX-#### order numbers support at most 9999 orders; expand the public order number format before applying this migration';
  END IF;
END $$;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_number TEXT,
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'not_submitted',
  ADD COLUMN IF NOT EXISTS payment_transaction_reference TEXT,
  ADD COLUMN IF NOT EXISTS payment_receipt_url TEXT,
  ADD COLUMN IF NOT EXISTS payment_rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS payment_verified_by TEXT,
  ADD COLUMN IF NOT EXISTS payment_verified_at TIMESTAMPTZ;

-- Existing rows receive stable, human-readable tracking numbers. New order
-- numbers are assigned by the column default below.
WITH numbered_orders AS (
  SELECT id, row_number() OVER (ORDER BY created_at, id) AS sequence_number
  FROM public.orders
  WHERE order_number IS NULL
)
UPDATE public.orders AS orders
SET order_number = 'BX-' || lpad(numbered_orders.sequence_number::text, 4, '0')
FROM numbered_orders
WHERE orders.id = numbered_orders.id;

SELECT setval(
  'public.order_number_seq',
  GREATEST(COALESCE((SELECT MAX(SUBSTRING(order_number FROM 4)::INTEGER) FROM public.orders), 0), 1),
  COALESCE((SELECT COUNT(*) > 0 FROM public.orders), false)
);

ALTER TABLE public.orders
  ALTER COLUMN order_number SET DEFAULT ('BX-' || lpad(nextval('public.order_number_seq')::text, 4, '0')),
  ALTER COLUMN order_number SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_order_number
  ON public.orders (order_number);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status_created
  ON public.orders (payment_status, created_at DESC);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_payment_status_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_status_check
      CHECK (payment_status IN ('not_submitted', 'waiting_confirmation', 'verified', 'rejected'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_payment_data_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_data_check CHECK (
        (payment_status = 'not_submitted'
          AND payment_transaction_reference IS NULL
          AND payment_receipt_url IS NULL
          AND payment_rejection_reason IS NULL
          AND payment_verified_by IS NULL
          AND payment_verified_at IS NULL)
        OR (payment_status = 'waiting_confirmation'
          AND payment_transaction_reference IS NOT NULL
          AND payment_receipt_url IS NOT NULL
          AND payment_rejection_reason IS NULL
          AND payment_verified_by IS NULL
          AND payment_verified_at IS NULL)
        OR (payment_status = 'verified'
          AND payment_transaction_reference IS NOT NULL
          AND payment_receipt_url IS NOT NULL
          AND payment_rejection_reason IS NULL
          AND payment_verified_by IS NOT NULL
          AND payment_verified_at IS NOT NULL)
        OR (payment_status = 'rejected'
          AND payment_transaction_reference IS NOT NULL
          AND payment_receipt_url IS NOT NULL
          AND payment_rejection_reason IS NOT NULL
          AND payment_verified_by IS NULL
          AND payment_verified_at IS NULL)
      );
  END IF;
END $$;
