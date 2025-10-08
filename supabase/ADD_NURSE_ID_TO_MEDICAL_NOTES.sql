-- Add nurse_id column to medical_notes table
ALTER TABLE public.medical_notes 
ADD COLUMN nurse_id uuid null;

-- Add foreign key constraint for nurse_id
ALTER TABLE public.medical_notes 
ADD CONSTRAINT medical_notes_nurse_id_fkey 
FOREIGN KEY (nurse_id) REFERENCES profiles(id) ON DELETE CASCADE;

-- Updated complete schema for reference:
/*
CREATE TABLE public.medical_notes (
  id uuid not null default extensions.uuid_generate_v4 (),
  patient_id uuid null,
  doctor_id uuid null,
  nurse_id uuid null,
  appointment_id uuid null,
  content text not null,
  is_private boolean null default false,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint medical_notes_pkey primary key (id),
  constraint medical_notes_appointment_id_fkey foreign KEY (appointment_id) references appointments (id) on delete set null,
  constraint medical_notes_doctor_id_fkey foreign KEY (doctor_id) references profiles (id) on delete CASCADE,
  constraint medical_notes_nurse_id_fkey foreign KEY (nurse_id) references profiles (id) on delete CASCADE,
  constraint medical_notes_patient_id_fkey foreign KEY (patient_id) references profiles (id) on delete CASCADE
) TABLESPACE pg_default;
*/
