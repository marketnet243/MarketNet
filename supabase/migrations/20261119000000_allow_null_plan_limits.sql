-- Migration: 20261119000000_allow_null_plan_limits.sql
-- Description: Allows NULL in plan limit columns so the Pro plan can be set
--              to "unlimited" (null = no limit) in the following migration.
--              Must run BEFORE 20261120000000_usd_currency_and_remove_business_plan.sql.

alter table public.plans
  alter column max_products          drop not null,
  alter column max_photos            drop not null,
  alter column max_active_promotions drop not null;
