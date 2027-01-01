-- 0009: product deletion grants, idempotent and additive.
-- Live failure 2027-01-01: the admin delete-confirm button did
-- nothing because the product route had no DELETE handler at all
-- (405, swallowed silently by the UI). The handler now exists;
-- this file makes sure the app role may actually delete product
-- rows and their image metadata. Safe to run repeatedly.
BEGIN;

DO $$
BEGIN
  IF to_regclass('public.products') IS NULL
     OR to_regclass('public.product_images') IS NULL
     OR to_regclass('public.admin_users') IS NULL THEN
    RAISE EXCEPTION '0009: not the reconciled Boox database - aborting';
  END IF;
END $$;

GRANT DELETE ON public.products TO boox_app;
GRANT DELETE ON public.product_images TO boox_app;

COMMIT;
