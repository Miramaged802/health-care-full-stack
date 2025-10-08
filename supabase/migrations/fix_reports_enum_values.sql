-- Fix Reports Enum Values
-- This script adds missing enum values and ensures compatibility

-- Check and add missing enum values for report_type
do $$
begin
  -- Add 'general' if it doesn't exist in report_type enum
  if not exists (
    select 1 from pg_enum 
    where enumtypid = (select oid from pg_type where typname = 'report_type')
    and enumlabel = 'general'
  ) then
    alter type report_type add value 'general';
  end if;
  
  -- Add 'nurse_to_doctor' if it doesn't exist in report_type enum
  if not exists (
    select 1 from pg_enum 
    where enumtypid = (select oid from pg_type where typname = 'report_type')
    and enumlabel = 'nurse_to_doctor'
  ) then
    alter type report_type add value 'nurse_to_doctor';
  end if;
  
  -- Add 'doctor_to_patient' if it doesn't exist in report_type enum
  if not exists (
    select 1 from pg_enum 
    where enumtypid = (select oid from pg_type where typname = 'report_type')
    and enumlabel = 'doctor_to_patient'
  ) then
    alter type report_type add value 'doctor_to_patient';
  end if;
end$$;

-- Check and add missing enum values for report_status
do $$
begin
  -- Add 'pending' if it doesn't exist in report_status enum
  if not exists (
    select 1 from pg_enum 
    where enumtypid = (select oid from pg_type where typname = 'report_status')
    and enumlabel = 'pending'
  ) then
    alter type report_status add value 'pending';
  end if;
  
  -- Add 'draft' if it doesn't exist in report_status enum
  if not exists (
    select 1 from pg_enum 
    where enumtypid = (select oid from pg_type where typname = 'report_status')
    and enumlabel = 'draft'
  ) then
    alter type report_status add value 'draft';
  end if;
  
  -- Add 'completed' if it doesn't exist in report_status enum
  if not exists (
    select 1 from pg_enum 
    where enumtypid = (select oid from pg_type where typname = 'report_status')
    and enumlabel = 'completed'
  ) then
    alter type report_status add value 'completed';
  end if;
  
  -- Add 'reviewed' if it doesn't exist in report_status enum
  if not exists (
    select 1 from pg_enum 
    where enumtypid = (select oid from pg_type where typname = 'report_status')
    and enumlabel = 'reviewed'
  ) then
    alter type report_status add value 'reviewed';
  end if;
end$$;

-- Show current enum values for reference
select 'report_type values:' as info;
select enumlabel from pg_enum 
where enumtypid = (select oid from pg_type where typname = 'report_type')
order by enumsortorder;

select 'report_status values:' as info;
select enumlabel from pg_enum 
where enumtypid = (select oid from pg_type where typname = 'report_status')
order by enumsortorder;
