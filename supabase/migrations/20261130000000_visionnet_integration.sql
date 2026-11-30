-- Intégration VisionNet : attribution des utilisateurs et file d'attente des événements serveur

alter table public.profiles
  add column if not exists vn_ref text,
  add column if not exists vn_vid text,
  add column if not exists vn_attributed_at timestamptz,
  add column if not exists vn_signup_sent_at timestamptz;

create index if not exists idx_profiles_vn_ref
  on public.profiles (vn_ref)
  where vn_ref is not null;

create table if not exists public.visionnet_event_queue (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (
    event_type in (
      'signup',
      'onboarding_step',
      'activation',
      'subscription_activated',
      'subscription_cancelled'
    )
  ),
  external_user_id text not null,
  vn_ref text,
  visitor_id text,
  step text,
  metadata jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  attempts integer not null default 0,
  next_retry_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists idx_visionnet_event_queue_pending
  on public.visionnet_event_queue (status, next_retry_at)
  where status = 'pending';

alter table public.visionnet_event_queue enable row level security;
-- Aucune politique publique : accès réservé exclusivement au service_role côté serveur.
