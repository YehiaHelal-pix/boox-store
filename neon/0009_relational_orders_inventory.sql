-- BOOX STORE 0009: relational order lines, idempotency and inventory ledger.
-- Requires the core schema from 0001-0004 (products, orders, shop ownership and support tables).
-- Additive only: existing order notes are retained for compatibility.
-- No historical inventory movements are fabricated from current stock.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS idempotency_key UUID,
  ADD COLUMN IF NOT EXISTS subtotal_cents BIGINT CHECK (subtotal_cents IS NULL OR subtotal_cents >= 0),
  ADD COLUMN IF NOT EXISTS discount_cents BIGINT CHECK (discount_cents IS NULL OR discount_cents >= 0),
  ADD COLUMN IF NOT EXISTS coupon_code TEXT CHECK (coupon_code IS NULL OR coupon_code ~ '^[A-Z0-9_-]{3,32}

-- Backfill structured order-level values from the first-line BOOX_ORDER_V1 payload.
-- Invalid/non-UUID keys are left NULL; duplicate legacy keys retain only the oldest key.
WITH source_lines AS (
  SELECT id, created_at,
         substring(split_part(COALESCE(notes, ''), E'\n', 1)
           FROM char_length('BOOX_ORDER_V1:') + 1) AS payload_text
  FROM public.orders
  WHERE notes LIKE 'BOOX_ORDER_V1:%'
),
parsed AS (
  SELECT id, created_at,
         CASE WHEN payload_text IS JSON OBJECT THEN payload_text::jsonb ELSE '{}'::jsonb END AS payload
  FROM source_lines
),
candidates AS (
  SELECT id, created_at,
    CASE
      WHEN payload->>'idempotency_key' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      THEN (payload->>'idempotency_key')::uuid
      ELSE NULL
    END AS candidate_key,
    CASE WHEN payload->>'subtotal_cents' ~ '^[0-9]{1,15}$'
      THEN (payload->>'subtotal_cents')::bigint ELSE NULL END AS subtotal_value,
    CASE WHEN payload->>'discount_cents' ~ '^[0-9]{1,15}$'
      THEN (payload->>'discount_cents')::bigint ELSE NULL END AS discount_value,
    CASE WHEN payload->>'coupon_code' ~ '^[A-Z0-9_-]{3,32}$'
      THEN payload->>'coupon_code' ELSE NULL END AS coupon_value
  FROM parsed
),
ranked AS (
  SELECT *,
    row_number() OVER (PARTITION BY candidate_key ORDER BY created_at ASC, id ASC) AS key_rank
  FROM candidates
)
UPDATE public.orders AS target
SET idempotency_key = CASE
      WHEN ranked.candidate_key IS NOT NULL AND ranked.key_rank = 1
      THEN ranked.candidate_key ELSE target.idempotency_key END,
    subtotal_cents = COALESCE(target.subtotal_cents, ranked.subtotal_value),
    discount_cents = COALESCE(target.discount_cents, ranked.discount_value),
    coupon_code = COALESCE(target.coupon_code, ranked.coupon_value)
FROM ranked
WHERE target.id = ranked.id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key_unique
  ON public.orders (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_unpaid_reservation_expiry
  ON public.orders (updated_at ASC, created_at ASC, id ASC)
  WHERE status = 'pending'
    AND payment_status IN ('not_submitted', 'rejected')
    AND notes LIKE 'BOOX_ORDER_V1:%';

-- Actual API paths sort the admin order list and public catalog by recency.
CREATE INDEX IF NOT EXISTS idx_orders_created_id
  ON public.orders (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_products_public_newest
  ON public.products (created_at DESC, id DESC)
  WHERE is_visible = true AND is_available = true;

-- Complete FK-side indexes found missing in both inspected schemas.
CREATE INDEX IF NOT EXISTS idx_orders_product_id
  ON public.orders (product_id)
  WHERE product_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reservations_product_id
  ON public.reservations (product_id)
  WHERE product_id IS NOT NULL;

-- Purchase-time snapshots. Product deletion nulls product_id, never the snapshot.
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  line_number SMALLINT NOT NULL CHECK (line_number BETWEEN 1 AND 20),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL CHECK (char_length(product_name) > 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 100),
  unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
  line_total_cents BIGINT GENERATED ALWAYS AS (unit_price_cents * quantity) STORED,
  CHECK (unit_price_cents * quantity <= 999999999999),
  product_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT order_items_order_line_unique UNIQUE (order_id, line_number)
);

CREATE INDEX IF NOT EXISTS idx_order_items_product
  ON public.order_items (product_id)
  WHERE product_id IS NOT NULL;

-- Idempotent backfill from the validated first-line order metadata.
-- Missing/deleted product rows keep their name/price snapshot and a NULL product_id.
WITH source_lines AS (
  SELECT id AS order_id,
         substring(split_part(COALESCE(notes, ''), E'\n', 1)
           FROM char_length('BOOX_ORDER_V1:') + 1) AS payload_text
  FROM public.orders
  WHERE notes LIKE 'BOOX_ORDER_V1:%'
),
parsed AS (
  SELECT order_id,
         CASE WHEN payload_text IS JSON OBJECT THEN payload_text::jsonb ELSE '{}'::jsonb END AS payload
  FROM source_lines
),
line_values AS (
  SELECT parsed.order_id,
         item.ordinality AS line_number,
         item.value->>'product_id' AS product_id_text,
         item.value->>'product_name' AS product_name,
         CASE WHEN item.value->>'quantity' ~ '^[0-9]{1,3}$'
           THEN (item.value->>'quantity')::integer ELSE NULL END AS quantity,
         CASE WHEN item.value->>'unit_price' ~ '^[0-9]{1,10}(\.[0-9]{1,2})?$'
           THEN round((item.value->>'unit_price')::numeric * 100)::bigint ELSE NULL END AS unit_price_cents
  FROM parsed
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(parsed.payload->'items') = 'array'
      THEN parsed.payload->'items' ELSE '[]'::jsonb END
  ) WITH ORDINALITY AS item(value, ordinality)
),
valid_orders AS (
  -- Never partially backfill an order's inventory lines. An unsafe legacy
  -- payload stays on the notes fallback path for manual review.
  SELECT order_id
  FROM line_values
  GROUP BY order_id
  HAVING count(*) BETWEEN 1 AND 20
     AND bool_and(COALESCE(
       line_number BETWEEN 1 AND 20
       AND product_name IS NOT NULL
       AND char_length(product_name) > 0
       AND quantity BETWEEN 1 AND 100
       AND unit_price_cents >= 0
       AND unit_price_cents * quantity <= 999999999999,
       false
     ))
)
INSERT INTO public.order_items
  (order_id, line_number, product_id, product_name, quantity, unit_price_cents)
SELECT
  line_values.order_id,
  line_values.line_number::smallint,
  CASE
    WHEN line_values.product_id_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}

-- Every stock delta is an auditable event tied to the order that caused it.
-- Existing balances are not backfilled as fake historical movements.
CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE RESTRICT,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL CHECK (char_length(product_name) BETWEEN 1 AND 240),
  movement_type TEXT NOT NULL
    CHECK (movement_type IN ('reservation', 'release', 'adjustment', 'sale', 'return')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  stock_before INTEGER NOT NULL CHECK (stock_before >= 0),
  stock_after INTEGER NOT NULL CHECK (stock_after >= 0),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT inventory_movement_event_product_type_unique UNIQUE (event_id, product_id, movement_type),
  CONSTRAINT inventory_movement_reference_check CHECK (
    (movement_type = 'adjustment' AND order_id IS NULL)
    OR (movement_type <> 'adjustment' AND order_id IS NOT NULL)
  ),
  CONSTRAINT inventory_movement_delta_check CHECK (
    (movement_type IN ('reservation', 'sale') AND stock_before - quantity = stock_after)
    OR
    (movement_type IN ('release', 'return') AND stock_before + quantity = stock_after)
    OR
    (movement_type = 'adjustment' AND stock_before <> stock_after
      AND abs(stock_after - stock_before) = quantity)
  )
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_created
  ON public.inventory_movements (product_id, created_at DESC)
  WHERE product_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_inventory_movements_order_created
  ON public.inventory_movements (order_id, created_at DESC);

-- Missing leading-key indexes for existing foreign-key joins/deletes.
CREATE INDEX IF NOT EXISTS idx_admin_users_shop_id
  ON public.admin_users (shop_id);
CREATE INDEX IF NOT EXISTS idx_support_conversations_order_id
  ON public.support_conversations (order_id)
  WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_support_proposals_conversation_id
  ON public.support_proposals (conversation_id)
  WHERE conversation_id IS NOT NULL;

);

-- Backfill structured order-level values from the first-line BOOX_ORDER_V1 payload.
-- Invalid/non-UUID keys are left NULL; duplicate legacy keys retain only the oldest key.
WITH source_lines AS (
  SELECT id, created_at,
         substring(split_part(COALESCE(notes, ''), E'\n', 1)
           FROM char_length('BOOX_ORDER_V1:') + 1) AS payload_text
  FROM public.orders
  WHERE notes LIKE 'BOOX_ORDER_V1:%'
),
parsed AS (
  SELECT id, created_at,
         CASE WHEN payload_text IS JSON OBJECT THEN payload_text::jsonb ELSE '{}'::jsonb END AS payload
  FROM source_lines
),
candidates AS (
  SELECT id, created_at,
    CASE
      WHEN payload->>'idempotency_key' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      THEN (payload->>'idempotency_key')::uuid
      ELSE NULL
    END AS candidate_key,
    CASE WHEN payload->>'subtotal_cents' ~ '^[0-9]{1,15}$'
      THEN (payload->>'subtotal_cents')::bigint ELSE NULL END AS subtotal_value,
    CASE WHEN payload->>'discount_cents' ~ '^[0-9]{1,15}$'
      THEN (payload->>'discount_cents')::bigint ELSE NULL END AS discount_value,
    CASE WHEN payload->>'coupon_code' ~ '^[A-Z0-9_-]{3,32}$'
      THEN payload->>'coupon_code' ELSE NULL END AS coupon_value
  FROM parsed
),
ranked AS (
  SELECT *,
    row_number() OVER (PARTITION BY candidate_key ORDER BY created_at ASC, id ASC) AS key_rank
  FROM candidates
)
UPDATE public.orders AS target
SET idempotency_key = CASE
      WHEN ranked.candidate_key IS NOT NULL AND ranked.key_rank = 1
      THEN ranked.candidate_key ELSE target.idempotency_key END,
    subtotal_cents = COALESCE(target.subtotal_cents, ranked.subtotal_value),
    discount_cents = COALESCE(target.discount_cents, ranked.discount_value),
    coupon_code = COALESCE(target.coupon_code, ranked.coupon_value)
FROM ranked
WHERE target.id = ranked.id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key_unique
  ON public.orders (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_unpaid_reservation_expiry
  ON public.orders (updated_at ASC, created_at ASC, id ASC)
  WHERE status = 'pending'
    AND payment_status IN ('not_submitted', 'rejected')
    AND notes LIKE 'BOOX_ORDER_V1:%';

-- Purchase-time snapshots. Product deletion nulls product_id, never the snapshot.
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  line_number SMALLINT NOT NULL CHECK (line_number BETWEEN 1 AND 20),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL CHECK (char_length(product_name) > 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 100),
  unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
  line_total_cents BIGINT GENERATED ALWAYS AS (unit_price_cents * quantity) STORED,
  product_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT order_items_order_line_unique UNIQUE (order_id, line_number)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_line
  ON public.order_items (order_id, line_number);
CREATE INDEX IF NOT EXISTS idx_order_items_product
  ON public.order_items (product_id)
  WHERE product_id IS NOT NULL;

-- Idempotent backfill from the validated first-line order metadata.
-- Missing/deleted product rows keep their name/price snapshot and a NULL product_id.
WITH source_lines AS (
  SELECT id AS order_id,
         substring(split_part(COALESCE(notes, ''), E'\n', 1)
           FROM char_length('BOOX_ORDER_V1:') + 1) AS payload_text
  FROM public.orders
  WHERE notes LIKE 'BOOX_ORDER_V1:%'
),
parsed AS (
  SELECT order_id,
         CASE WHEN payload_text IS JSON OBJECT THEN payload_text::jsonb ELSE '{}'::jsonb END AS payload
  FROM source_lines
),
line_values AS (
  SELECT parsed.order_id,
         item.ordinality AS line_number,
         item.value->>'product_id' AS product_id_text,
         item.value->>'product_name' AS product_name,
         CASE WHEN item.value->>'quantity' ~ '^[0-9]{1,3}$'
           THEN (item.value->>'quantity')::integer ELSE NULL END AS quantity,
         CASE WHEN item.value->>'unit_price' ~ '^[0-9]{1,10}(\.[0-9]{1,2})?$'
           THEN round((item.value->>'unit_price')::numeric * 100)::bigint ELSE NULL END AS unit_price_cents
  FROM parsed
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(parsed.payload->'items') = 'array'
      THEN parsed.payload->'items' ELSE '[]'::jsonb END
  ) WITH ORDINALITY AS item(value, ordinality)
)
INSERT INTO public.order_items
  (order_id, line_number, product_id, product_name, quantity, unit_price_cents)
SELECT
  order_id,
  line_number::smallint,
  CASE
    WHEN product_id_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    THEN (SELECT product.id FROM public.products AS product WHERE product.id = product_id_text::uuid)
    ELSE NULL
  END,
  product_name,
  quantity,
  unit_price_cents
FROM line_values
WHERE line_number BETWEEN 1 AND 20
  AND product_name IS NOT NULL
  AND char_length(product_name) > 0
  AND quantity BETWEEN 1 AND 100
  AND unit_price_cents >= 0
ON CONFLICT (order_id, line_number) DO NOTHING;

-- Every stock delta is an auditable event tied to the order that caused it.
-- Existing balances are not backfilled as fake historical movements.
CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE RESTRICT,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL CHECK (char_length(product_name) BETWEEN 1 AND 240),
  movement_type TEXT NOT NULL
    CHECK (movement_type IN ('reservation', 'release', 'adjustment', 'sale', 'return')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  stock_before INTEGER NOT NULL CHECK (stock_before >= 0),
  stock_after INTEGER NOT NULL CHECK (stock_after >= 0),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT inventory_movement_event_product_type_unique UNIQUE (event_id, product_id, movement_type),
  CONSTRAINT inventory_movement_reference_check CHECK (
    (movement_type = 'adjustment' AND order_id IS NULL)
    OR (movement_type <> 'adjustment' AND order_id IS NOT NULL)
  ),
  CONSTRAINT inventory_movement_delta_check CHECK (
    (movement_type IN ('reservation', 'sale') AND stock_before - quantity = stock_after)
    OR
    (movement_type IN ('release', 'return') AND stock_before + quantity = stock_after)
    OR
    (movement_type = 'adjustment' AND stock_before <> stock_after
      AND abs(stock_after - stock_before) = quantity)
  )
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_created
  ON public.inventory_movements (product_id, created_at DESC)
  WHERE product_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_inventory_movements_order_created
  ON public.inventory_movements (order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_event
  ON public.inventory_movements (event_id);

-- Missing leading-key indexes for existing foreign-key joins/deletes.
CREATE INDEX IF NOT EXISTS idx_admin_users_shop_id
  ON public.admin_users (shop_id);
CREATE INDEX IF NOT EXISTS idx_support_conversations_order_id
  ON public.support_conversations (order_id)
  WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_support_proposals_conversation_id
  ON public.support_proposals (conversation_id)
  WHERE conversation_id IS NOT NULL;


    THEN (SELECT product.id FROM public.products AS product WHERE product.id = line_values.product_id_text::uuid)
    ELSE NULL
  END,
  line_values.product_name,
  line_values.quantity,
  line_values.unit_price_cents
FROM line_values
JOIN valid_orders USING (order_id)
ON CONFLICT (order_id, line_number) DO NOTHING;

-- Every stock delta is an auditable event tied to the order that caused it.
-- Existing balances are not backfilled as fake historical movements.
CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE RESTRICT,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL CHECK (char_length(product_name) BETWEEN 1 AND 240),
  movement_type TEXT NOT NULL
    CHECK (movement_type IN ('reservation', 'release', 'adjustment', 'sale', 'return')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  stock_before INTEGER NOT NULL CHECK (stock_before >= 0),
  stock_after INTEGER NOT NULL CHECK (stock_after >= 0),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT inventory_movement_event_product_type_unique UNIQUE (event_id, product_id, movement_type),
  CONSTRAINT inventory_movement_reference_check CHECK (
    (movement_type = 'adjustment' AND order_id IS NULL)
    OR (movement_type <> 'adjustment' AND order_id IS NOT NULL)
  ),
  CONSTRAINT inventory_movement_delta_check CHECK (
    (movement_type IN ('reservation', 'sale') AND stock_before - quantity = stock_after)
    OR
    (movement_type IN ('release', 'return') AND stock_before + quantity = stock_after)
    OR
    (movement_type = 'adjustment' AND stock_before <> stock_after
      AND abs(stock_after - stock_before) = quantity)
  )
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_created
  ON public.inventory_movements (product_id, created_at DESC)
  WHERE product_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_inventory_movements_order_created
  ON public.inventory_movements (order_id, created_at DESC);

-- Missing leading-key indexes for existing foreign-key joins/deletes.
CREATE INDEX IF NOT EXISTS idx_admin_users_shop_id
  ON public.admin_users (shop_id);
CREATE INDEX IF NOT EXISTS idx_support_conversations_order_id
  ON public.support_conversations (order_id)
  WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_support_proposals_conversation_id
  ON public.support_proposals (conversation_id)
  WHERE conversation_id IS NOT NULL;

);

-- Backfill structured order-level values from the first-line BOOX_ORDER_V1 payload.
-- Invalid/non-UUID keys are left NULL; duplicate legacy keys retain only the oldest key.
WITH source_lines AS (
  SELECT id, created_at,
         substring(split_part(COALESCE(notes, ''), E'\n', 1)
           FROM char_length('BOOX_ORDER_V1:') + 1) AS payload_text
  FROM public.orders
  WHERE notes LIKE 'BOOX_ORDER_V1:%'
),
parsed AS (
  SELECT id, created_at,
         CASE WHEN payload_text IS JSON OBJECT THEN payload_text::jsonb ELSE '{}'::jsonb END AS payload
  FROM source_lines
),
candidates AS (
  SELECT id, created_at,
    CASE
      WHEN payload->>'idempotency_key' ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      THEN (payload->>'idempotency_key')::uuid
      ELSE NULL
    END AS candidate_key,
    CASE WHEN payload->>'subtotal_cents' ~ '^[0-9]{1,15}$'
      THEN (payload->>'subtotal_cents')::bigint ELSE NULL END AS subtotal_value,
    CASE WHEN payload->>'discount_cents' ~ '^[0-9]{1,15}$'
      THEN (payload->>'discount_cents')::bigint ELSE NULL END AS discount_value,
    CASE WHEN payload->>'coupon_code' ~ '^[A-Z0-9_-]{3,32}$'
      THEN payload->>'coupon_code' ELSE NULL END AS coupon_value
  FROM parsed
),
ranked AS (
  SELECT *,
    row_number() OVER (PARTITION BY candidate_key ORDER BY created_at ASC, id ASC) AS key_rank
  FROM candidates
)
UPDATE public.orders AS target
SET idempotency_key = CASE
      WHEN ranked.candidate_key IS NOT NULL AND ranked.key_rank = 1
      THEN ranked.candidate_key ELSE target.idempotency_key END,
    subtotal_cents = COALESCE(target.subtotal_cents, ranked.subtotal_value),
    discount_cents = COALESCE(target.discount_cents, ranked.discount_value),
    coupon_code = COALESCE(target.coupon_code, ranked.coupon_value)
FROM ranked
WHERE target.id = ranked.id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key_unique
  ON public.orders (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_unpaid_reservation_expiry
  ON public.orders (updated_at ASC, created_at ASC, id ASC)
  WHERE status = 'pending'
    AND payment_status IN ('not_submitted', 'rejected')
    AND notes LIKE 'BOOX_ORDER_V1:%';

-- Purchase-time snapshots. Product deletion nulls product_id, never the snapshot.
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  line_number SMALLINT NOT NULL CHECK (line_number BETWEEN 1 AND 20),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL CHECK (char_length(product_name) > 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 100),
  unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
  line_total_cents BIGINT GENERATED ALWAYS AS (unit_price_cents * quantity) STORED,
  product_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT order_items_order_line_unique UNIQUE (order_id, line_number)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_line
  ON public.order_items (order_id, line_number);
CREATE INDEX IF NOT EXISTS idx_order_items_product
  ON public.order_items (product_id)
  WHERE product_id IS NOT NULL;

-- Idempotent backfill from the validated first-line order metadata.
-- Missing/deleted product rows keep their name/price snapshot and a NULL product_id.
WITH source_lines AS (
  SELECT id AS order_id,
         substring(split_part(COALESCE(notes, ''), E'\n', 1)
           FROM char_length('BOOX_ORDER_V1:') + 1) AS payload_text
  FROM public.orders
  WHERE notes LIKE 'BOOX_ORDER_V1:%'
),
parsed AS (
  SELECT order_id,
         CASE WHEN payload_text IS JSON OBJECT THEN payload_text::jsonb ELSE '{}'::jsonb END AS payload
  FROM source_lines
),
line_values AS (
  SELECT parsed.order_id,
         item.ordinality AS line_number,
         item.value->>'product_id' AS product_id_text,
         item.value->>'product_name' AS product_name,
         CASE WHEN item.value->>'quantity' ~ '^[0-9]{1,3}$'
           THEN (item.value->>'quantity')::integer ELSE NULL END AS quantity,
         CASE WHEN item.value->>'unit_price' ~ '^[0-9]{1,10}(\.[0-9]{1,2})?$'
           THEN round((item.value->>'unit_price')::numeric * 100)::bigint ELSE NULL END AS unit_price_cents
  FROM parsed
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(parsed.payload->'items') = 'array'
      THEN parsed.payload->'items' ELSE '[]'::jsonb END
  ) WITH ORDINALITY AS item(value, ordinality)
)
INSERT INTO public.order_items
  (order_id, line_number, product_id, product_name, quantity, unit_price_cents)
SELECT
  order_id,
  line_number::smallint,
  CASE
    WHEN product_id_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    THEN (SELECT product.id FROM public.products AS product WHERE product.id = product_id_text::uuid)
    ELSE NULL
  END,
  product_name,
  quantity,
  unit_price_cents
FROM line_values
WHERE line_number BETWEEN 1 AND 20
  AND product_name IS NOT NULL
  AND char_length(product_name) > 0
  AND quantity BETWEEN 1 AND 100
  AND unit_price_cents >= 0
ON CONFLICT (order_id, line_number) DO NOTHING;

-- Every stock delta is an auditable event tied to the order that caused it.
-- Existing balances are not backfilled as fake historical movements.
CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE RESTRICT,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL CHECK (char_length(product_name) BETWEEN 1 AND 240),
  movement_type TEXT NOT NULL
    CHECK (movement_type IN ('reservation', 'release', 'adjustment', 'sale', 'return')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  stock_before INTEGER NOT NULL CHECK (stock_before >= 0),
  stock_after INTEGER NOT NULL CHECK (stock_after >= 0),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT inventory_movement_event_product_type_unique UNIQUE (event_id, product_id, movement_type),
  CONSTRAINT inventory_movement_reference_check CHECK (
    (movement_type = 'adjustment' AND order_id IS NULL)
    OR (movement_type <> 'adjustment' AND order_id IS NOT NULL)
  ),
  CONSTRAINT inventory_movement_delta_check CHECK (
    (movement_type IN ('reservation', 'sale') AND stock_before - quantity = stock_after)
    OR
    (movement_type IN ('release', 'return') AND stock_before + quantity = stock_after)
    OR
    (movement_type = 'adjustment' AND stock_before <> stock_after
      AND abs(stock_after - stock_before) = quantity)
  )
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_created
  ON public.inventory_movements (product_id, created_at DESC)
  WHERE product_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_inventory_movements_order_created
  ON public.inventory_movements (order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_event
  ON public.inventory_movements (event_id);

-- Missing leading-key indexes for existing foreign-key joins/deletes.
CREATE INDEX IF NOT EXISTS idx_admin_users_shop_id
  ON public.admin_users (shop_id);
CREATE INDEX IF NOT EXISTS idx_support_conversations_order_id
  ON public.support_conversations (order_id)
  WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_support_proposals_conversation_id
  ON public.support_proposals (conversation_id)
  WHERE conversation_id IS NOT NULL;

