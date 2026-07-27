
-- ================= ENUMS =================
CREATE TYPE public.permit_stage AS ENUM (
  'jurisdiction_not_assigned',
  'contractor_registration_required',
  'contractor_registration_in_progress',
  'jurisdiction_registration_complete',
  'engineering_not_ordered',
  'engineering_pending',
  'engineering_corrections_required',
  'engineering_complete',
  'application_being_prepared',
  'ready_for_submission',
  'application_submitted',
  'submission_received',
  'submission_accepted',
  'under_plan_review',
  'corrections_requested',
  'corrections_being_prepared',
  'corrections_resubmitted',
  'application_or_review_fees_due',
  'approved',
  'issuance_fees_due',
  'ready_to_issue',
  'permit_issued',
  'construction_and_inspection_phase',
  'final_inspection_pending',
  'ready_for_close_out',
  'closed_out',
  'on_hold',
  'denied',
  'cancelled',
  'expired',
  'renewal_required',
  'completed_by_another_contractor'
);

CREATE TYPE public.permit_status_bucket AS ENUM ('red','orange','yellow','blue','green','gray');

CREATE TYPE public.permit_type AS ENUM (
  'pool','screen_enclosure','electrical','plumbing','gas','deck','retaining_wall','demolition','other'
);

CREATE TYPE public.permit_fee_type AS ENUM (
  'registration','engineering','application','plan_review','resubmittal','impact','issuance','renewal','inspection','other'
);

CREATE TYPE public.permit_fee_phase AS ENUM (
  'pre_submission','during_review','pre_issuance','renewal_reinspection'
);

CREATE TYPE public.permit_inspection_result AS ENUM ('pending','passed','failed','cancelled','waived');

CREATE TYPE public.permit_update_source AS ENUM (
  'manual','jurisdiction_api','webhook','email_parse','browser_automation'
);

-- ================= STAGE -> BUCKET =================
CREATE OR REPLACE FUNCTION public.permit_stage_bucket(_stage public.permit_stage)
RETURNS public.permit_status_bucket
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE _stage
    WHEN 'jurisdiction_not_assigned'          THEN 'red'
    WHEN 'contractor_registration_required'   THEN 'red'
    WHEN 'engineering_not_ordered'            THEN 'red'
    WHEN 'engineering_corrections_required'   THEN 'red'
    WHEN 'corrections_requested'              THEN 'red'
    WHEN 'application_or_review_fees_due'     THEN 'red'
    WHEN 'issuance_fees_due'                  THEN 'red'
    WHEN 'renewal_required'                   THEN 'red'
    WHEN 'expired'                            THEN 'orange'
    WHEN 'denied'                             THEN 'orange'
    WHEN 'on_hold'                            THEN 'orange'
    WHEN 'contractor_registration_in_progress' THEN 'yellow'
    WHEN 'engineering_pending'                THEN 'yellow'
    WHEN 'application_being_prepared'         THEN 'yellow'
    WHEN 'ready_for_submission'               THEN 'yellow'
    WHEN 'corrections_being_prepared'         THEN 'yellow'
    WHEN 'application_submitted'              THEN 'blue'
    WHEN 'submission_received'                THEN 'blue'
    WHEN 'submission_accepted'                THEN 'blue'
    WHEN 'under_plan_review'                  THEN 'blue'
    WHEN 'corrections_resubmitted'            THEN 'blue'
    WHEN 'final_inspection_pending'           THEN 'blue'
    WHEN 'jurisdiction_registration_complete' THEN 'green'
    WHEN 'engineering_complete'               THEN 'green'
    WHEN 'approved'                           THEN 'green'
    WHEN 'ready_to_issue'                     THEN 'green'
    WHEN 'permit_issued'                      THEN 'green'
    WHEN 'construction_and_inspection_phase'  THEN 'green'
    WHEN 'ready_for_close_out'                THEN 'green'
    WHEN 'closed_out'                         THEN 'gray'
    WHEN 'cancelled'                          THEN 'gray'
    WHEN 'completed_by_another_contractor'    THEN 'gray'
    ELSE 'gray'
  END::public.permit_status_bucket;
$$;

-- ================= JURISDICTIONS =================
CREATE TABLE public.jurisdictions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  region text,
  address text,
  portal_url text,
  contact_name text,
  contact_email text,
  contact_phone text,
  automation_available boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.jurisdictions TO authenticated;
GRANT ALL ON public.jurisdictions TO service_role;
ALTER TABLE public.jurisdictions ENABLE ROW LEVEL SECURITY;
CREATE POLICY jur_read ON public.jurisdictions FOR SELECT TO authenticated USING (true);
CREATE POLICY jur_write_admin ON public.jurisdictions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER jur_updated BEFORE UPDATE ON public.jurisdictions
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- ================= JURISDICTION TEMPLATES =================
CREATE TABLE public.jurisdiction_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  jurisdiction_id uuid NOT NULL REFERENCES public.jurisdictions(id) ON DELETE CASCADE,
  permit_type public.permit_type NOT NULL,
  name text NOT NULL,
  registration_requirements text,
  required_contractor_licenses text[] NOT NULL DEFAULT '{}',
  insurance_requirements text,
  business_tax_receipt_required boolean NOT NULL DEFAULT false,
  required_application_documents text[] NOT NULL DEFAULT '{}',
  required_engineering_documents text[] NOT NULL DEFAULT '{}',
  required_forms text[] NOT NULL DEFAULT '{}',
  typical_review_days integer,
  fee_checkpoints jsonb NOT NULL DEFAULT '[]',
  permit_expiration_days integer,
  inspection_sequence jsonb NOT NULL DEFAULT '[]',
  close_out_requirements text,
  automation_available boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (jurisdiction_id, permit_type, name)
);
GRANT SELECT, INSERT, UPDATE ON public.jurisdiction_templates TO authenticated;
GRANT ALL ON public.jurisdiction_templates TO service_role;
ALTER TABLE public.jurisdiction_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY jtpl_read ON public.jurisdiction_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY jtpl_write_admin ON public.jurisdiction_templates FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER jtpl_updated BEFORE UPDATE ON public.jurisdiction_templates
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- ================= PERMITS =================
CREATE TABLE public.permits (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  homeowner_id uuid NOT NULL REFERENCES public.homeowners(id) ON DELETE RESTRICT,
  jurisdiction_id uuid REFERENCES public.jurisdictions(id) ON DELETE SET NULL,
  template_id uuid REFERENCES public.jurisdiction_templates(id) ON DELETE SET NULL,
  permit_type public.permit_type NOT NULL,
  permit_number text,
  stage public.permit_stage NOT NULL DEFAULT 'jurisdiction_not_assigned',
  status_bucket public.permit_status_bucket NOT NULL DEFAULT 'red',
  action_owner uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  coordinator_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  contractor text,
  engineer text,
  property_address text,
  submission_date date,
  issue_date date,
  expiration_date date,
  stage_entered_at timestamptz NOT NULL DEFAULT now(),
  last_update_source public.permit_update_source NOT NULL DEFAULT 'manual',
  last_checked_at timestamptz,
  confidence numeric(4,3),
  raw_status_text text,
  needs_human_review boolean NOT NULL DEFAULT false,
  notes text,
  paused_at timestamptz,
  cancelled_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.permits TO authenticated;
GRANT ALL ON public.permits TO service_role;
ALTER TABLE public.permits ENABLE ROW LEVEL SECURITY;
CREATE POLICY permits_read ON public.permits FOR SELECT TO authenticated USING (
  public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role])
  OR EXISTS (SELECT 1 FROM public.homeowners h WHERE h.id = permits.homeowner_id AND h.user_id = auth.uid())
);
CREATE POLICY permits_write_staff ON public.permits FOR INSERT TO authenticated
  WITH CHECK (public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role]));
CREATE POLICY permits_update_staff ON public.permits FOR UPDATE TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role]));

CREATE INDEX permits_project_idx ON public.permits(project_id);
CREATE INDEX permits_stage_idx ON public.permits(stage);
CREATE INDEX permits_bucket_idx ON public.permits(status_bucket);
CREATE INDEX permits_coord_idx ON public.permits(coordinator_id);

CREATE TRIGGER permits_updated BEFORE UPDATE ON public.permits
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE OR REPLACE FUNCTION public.tg_permits_sync_stage()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.stage IS DISTINCT FROM OLD.stage THEN
    NEW.status_bucket := public.permit_stage_bucket(NEW.stage);
    NEW.stage_entered_at := now();
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER permits_stage_sync BEFORE INSERT OR UPDATE OF stage ON public.permits
  FOR EACH ROW EXECUTE FUNCTION public.tg_permits_sync_stage();

-- ================= PERMIT DOCUMENTS =================
CREATE TABLE public.permit_documents (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  permit_id uuid NOT NULL REFERENCES public.permits(id) ON DELETE CASCADE,
  kind text NOT NULL,
  storage_path text NOT NULL,
  original_name text,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.permit_documents TO authenticated;
GRANT ALL ON public.permit_documents TO service_role;
ALTER TABLE public.permit_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY pdoc_read ON public.permit_documents FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.permits p WHERE p.id = permit_documents.permit_id AND (
    public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role])
    OR EXISTS (SELECT 1 FROM public.homeowners h WHERE h.id = p.homeowner_id AND h.user_id = auth.uid())
  ))
);
CREATE POLICY pdoc_insert ON public.permit_documents FOR INSERT TO authenticated WITH CHECK (true);

-- ================= PERMIT FEES =================
CREATE TABLE public.permit_fees (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  permit_id uuid NOT NULL REFERENCES public.permits(id) ON DELETE CASCADE,
  fee_type public.permit_fee_type NOT NULL,
  phase public.permit_fee_phase NOT NULL,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  due_date date,
  paid boolean NOT NULL DEFAULT false,
  paid_date date,
  receipt_path text,
  responsible_party text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.permit_fees TO authenticated;
GRANT ALL ON public.permit_fees TO service_role;
ALTER TABLE public.permit_fees ENABLE ROW LEVEL SECURITY;
CREATE POLICY pfee_read ON public.permit_fees FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.permits p WHERE p.id = permit_fees.permit_id AND (
    public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role])
    OR EXISTS (SELECT 1 FROM public.homeowners h WHERE h.id = p.homeowner_id AND h.user_id = auth.uid())
  ))
);
CREATE POLICY pfee_write_staff ON public.permit_fees FOR INSERT TO authenticated
  WITH CHECK (public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role]));
CREATE POLICY pfee_update_staff ON public.permit_fees FOR UPDATE TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role]));
CREATE TRIGGER pfee_updated BEFORE UPDATE ON public.permit_fees
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- ================= PERMIT INSPECTIONS =================
CREATE TABLE public.permit_inspections (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  permit_id uuid NOT NULL REFERENCES public.permits(id) ON DELETE CASCADE,
  inspection_type text NOT NULL,
  sequence integer NOT NULL DEFAULT 0,
  required boolean NOT NULL DEFAULT true,
  inspection_number text,
  scheduled_date date,
  result public.permit_inspection_result NOT NULL DEFAULT 'pending',
  passed_date date,
  failed_date date,
  failure_notes text,
  correction_required boolean NOT NULL DEFAULT false,
  reinspection_of uuid REFERENCES public.permit_inspections(id) ON DELETE SET NULL,
  report_path text,
  inspector_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.permit_inspections TO authenticated;
GRANT ALL ON public.permit_inspections TO service_role;
ALTER TABLE public.permit_inspections ENABLE ROW LEVEL SECURITY;
CREATE POLICY pins_read ON public.permit_inspections FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.permits p WHERE p.id = permit_inspections.permit_id AND (
    public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role])
    OR EXISTS (SELECT 1 FROM public.homeowners h WHERE h.id = p.homeowner_id AND h.user_id = auth.uid())
  ))
);
CREATE POLICY pins_write_staff ON public.permit_inspections FOR INSERT TO authenticated
  WITH CHECK (public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role]));
CREATE POLICY pins_update_staff ON public.permit_inspections FOR UPDATE TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role]));
CREATE TRIGGER pins_updated BEFORE UPDATE ON public.permit_inspections
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- ================= PERMIT CORRECTIONS =================
CREATE TABLE public.permit_corrections (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  permit_id uuid NOT NULL REFERENCES public.permits(id) ON DELETE CASCADE,
  requested_at timestamptz NOT NULL DEFAULT now(),
  description text NOT NULL,
  resubmitted_at timestamptz,
  resolved_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.permit_corrections TO authenticated;
GRANT ALL ON public.permit_corrections TO service_role;
ALTER TABLE public.permit_corrections ENABLE ROW LEVEL SECURITY;
CREATE POLICY pcor_read ON public.permit_corrections FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.permits p WHERE p.id = permit_corrections.permit_id AND (
    public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role])
    OR EXISTS (SELECT 1 FROM public.homeowners h WHERE h.id = p.homeowner_id AND h.user_id = auth.uid())
  ))
);
CREATE POLICY pcor_write_staff ON public.permit_corrections FOR INSERT TO authenticated
  WITH CHECK (public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role]));
CREATE POLICY pcor_update_staff ON public.permit_corrections FOR UPDATE TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer'::app_role,'sales'::app_role,'admin'::app_role]));
CREATE TRIGGER pcor_updated BEFORE UPDATE ON public.permit_corrections
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
