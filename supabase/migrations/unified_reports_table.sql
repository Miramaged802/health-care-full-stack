-- Unified Reports Table Schema
-- Creates a single reports table used by nurses and doctors

-- Extensions
create extension if not exists "pgcrypto";

-- Table
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  doctor_id uuid references public.profiles(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,

  -- Type/status
  type text,
  status text not null default 'pending',

  -- Core content
  title text,
  content text,            -- legacy/old key
  findings text,           -- legacy/old key
  recommendations text,

  -- New/unified aliases for forward-compat mapping
  observations text,       -- maps from UI content
  patient_condition text,  -- maps from UI findings

  -- Extended clinical details
  symptoms text,
  diagnosis text,
  medications text,
  allergies text,
  lab_results text,
  imaging_findings text,
  vitals jsonb,
  pain_scale text,
  mental_status text,
  mobility_level text,
  wound_status text,
  devices text,
  follow_up_date date,
  care_goals text,
  consent_obtained boolean,
  emergency_contact_name text,
  emergency_contact_phone text,
  safety_risks text,
  nutrition_status text,
  hydration_status text,
  elimination text,
  sleep_pattern text,
  education_provided text,

  attachments jsonb,

  -- Actor info (role-based classification instead of type variants)
  created_by uuid references public.profiles(id) on delete set null,
  created_by_role text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_reports_patient on public.reports(patient_id);
create index if not exists idx_reports_doctor on public.reports(doctor_id);
create index if not exists idx_reports_appointment on public.reports(appointment_id);
create index if not exists idx_reports_created_at on public.reports(created_at);
create index if not exists idx_reports_type on public.reports(type);
create index if not exists idx_reports_status on public.reports(status);

-- Updated-at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;$$;

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at
before update on public.reports
for each row execute function public.set_updated_at();

-- RLS
alter table public.reports enable row level security;

-- Policy: allow read if user is related (patient/doctor/nurse on the request)
drop policy if exists "reports_select_related" on public.reports;
create policy "reports_select_related" on public.reports
for select to authenticated
using (
  patient_id = auth.uid()
  or doctor_id = auth.uid()
  or exists (
    select 1 from public.nurse_requests nr
    where nr.patient_id = reports.patient_id
      and (nr.nurse_id = auth.uid() or nr.assigned_nurse_id = auth.uid())
  )
);

-- Policy: allow inserts by nurses and doctors
drop policy if exists "reports_insert_by_staff" on public.reports;
create policy "reports_insert_by_staff" on public.reports
for insert to authenticated
with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('nurse','doctor')
  )
);

-- Policy: allow updates by related doctor/nurse
drop policy if exists "reports_update_related_staff" on public.reports;
create policy "reports_update_related_staff" on public.reports
for update to authenticated
using (
  doctor_id = auth.uid()
  or exists (
    select 1 from public.nurse_requests nr
    where nr.patient_id = reports.patient_id
      and (nr.nurse_id = auth.uid() or nr.assigned_nurse_id = auth.uid())
  )
)
with check (true);

-- Minimal insert defaults safety
alter table public.reports alter column status set default 'pending';

-- Compatibility: rename legacy report_type column to type if needed
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'reports' and column_name = 'report_type'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'reports' and column_name = 'type'
  ) then
    execute 'alter table public.reports rename column report_type to type';
  end if;
end$$;

-- Do not modify enum for column "type" to avoid unsafe new values; remove any defaults below

do $$
declare enum_name text;
begin
  select udt_name into enum_name
  from information_schema.columns
  where table_schema = 'public' and table_name = 'reports' and column_name = 'status' and data_type = 'USER-DEFINED'
  limit 1;

  if enum_name is not null then
    execute format('alter type %I add value if not exists ''pending''', enum_name);
    execute format('alter type %I add value if not exists ''draft''', enum_name);
    execute format('alter type %I add value if not exists ''completed''', enum_name);
    execute format('alter type %I add value if not exists ''reviewed''', enum_name);
  end if;
end$$;

-- Ensure defaults and backfill nulls (works for both text and enum types)
-- Drop default on type to avoid relying on enum values introduced in same transaction
do $$ begin
  begin
    execute 'alter table public.reports alter column type drop default';
  exception when others then
    -- ignore if no default set
    null;
  end;
end $$;

-- Allow null for type so role can drive semantics
do $$ begin
  begin
    execute 'alter table public.reports alter column type drop not null';
  exception when others then
    null;
  end;
end $$;

-- Ensure new columns exist on legacy tables
alter table public.reports add column if not exists created_by uuid;
alter table public.reports add column if not exists created_by_role text;

-- Add foreign key for created_by if missing
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'reports_created_by_fkey'
  ) then
    alter table public.reports
      add constraint reports_created_by_fkey foreign key (created_by)
      references public.profiles(id) on delete set null;
  end if;
end $$;

-- Ensure extended clinical columns exist on legacy tables
alter table public.reports add column if not exists symptoms text;
alter table public.reports add column if not exists diagnosis text;
alter table public.reports add column if not exists medications text;
alter table public.reports add column if not exists allergies text;
alter table public.reports add column if not exists lab_results text;
alter table public.reports add column if not exists imaging_findings text;
alter table public.reports add column if not exists vitals jsonb;
alter table public.reports add column if not exists pain_scale text;
alter table public.reports add column if not exists mental_status text;
alter table public.reports add column if not exists mobility_level text;
alter table public.reports add column if not exists wound_status text;
alter table public.reports add column if not exists devices text;
alter table public.reports add column if not exists follow_up_date date;
alter table public.reports add column if not exists care_goals text;
alter table public.reports add column if not exists consent_obtained boolean;
alter table public.reports add column if not exists emergency_contact_name text;
alter table public.reports add column if not exists emergency_contact_phone text;
alter table public.reports add column if not exists safety_risks text;
alter table public.reports add column if not exists nutrition_status text;
alter table public.reports add column if not exists hydration_status text;
alter table public.reports add column if not exists elimination text;
alter table public.reports add column if not exists sleep_pattern text;
alter table public.reports add column if not exists education_provided text;

-- Create indexes that depend on newly added columns (safe to re-run)
create index if not exists idx_reports_created_by on public.reports(created_by);
create index if not exists idx_reports_created_by_role on public.reports(created_by_role);

alter table public.reports alter column status set default 'pending';
update public.reports set status = 'pending' where status is null;
