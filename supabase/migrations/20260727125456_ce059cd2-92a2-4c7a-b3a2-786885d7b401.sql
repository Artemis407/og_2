
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('homeowner','designer','sales','admin');
CREATE TYPE public.project_status AS ENUM (
  'draft','waiting_for_designer','in_progress','design_complete',
  'proposal_sent','accepted','rejected','closed','archived','info_requested'
);
CREATE TYPE public.design_request_status AS ENUM ('draft','submitted','info_requested','converted');
CREATE TYPE public.proposal_status AS ENUM ('draft','sent','accepted','rejected');
CREATE TYPE public.file_kind AS ENUM (
  'survey','house_photo','backyard_photo','sketch','inspiration',
  'attachment','final_design','engineering'
);

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_self_read" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());
CREATE POLICY "profiles_self_insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

-- Autocreate profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email), NEW.email);
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_roles_self_read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.current_user_has_any_role(_roles public.app_role[])
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = ANY(_roles));
$$;

-- Admin can read all roles
CREATE POLICY "user_roles_admin_read" ON public.user_roles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

-- ============ HOMEOWNERS ============
CREATE TABLE public.homeowners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.homeowners TO authenticated;
GRANT ALL ON public.homeowners TO service_role;
GRANT SELECT, INSERT ON public.homeowners TO anon; -- intake form works pre-signup
ALTER TABLE public.homeowners ENABLE ROW LEVEL SECURITY;
CREATE POLICY "homeowners_insert_anon" ON public.homeowners FOR INSERT TO anon WITH CHECK (user_id IS NULL);
CREATE POLICY "homeowners_insert_auth" ON public.homeowners FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "homeowners_read_self" ON public.homeowners FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.current_user_has_any_role(ARRAY['designer','sales','admin']::public.app_role[]));
CREATE POLICY "homeowners_update_self" ON public.homeowners FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- ============ DESIGN REQUESTS ============
CREATE TABLE public.design_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  homeowner_id UUID NOT NULL REFERENCES public.homeowners ON DELETE CASCADE,
  project_type TEXT,
  complexity TEXT,
  budget_range TEXT,
  desired_date DATE,
  description TEXT,
  readiness_score INT NOT NULL DEFAULT 0,
  status public.design_request_status NOT NULL DEFAULT 'draft',
  file_names TEXT[] NOT NULL DEFAULT '{}',
  info_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.design_requests TO authenticated;
GRANT SELECT, INSERT ON public.design_requests TO anon;
GRANT ALL ON public.design_requests TO service_role;
ALTER TABLE public.design_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dr_insert_anon" ON public.design_requests FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "dr_insert_auth" ON public.design_requests FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "dr_read" ON public.design_requests FOR SELECT TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer','sales','admin']::public.app_role[])
    OR EXISTS (SELECT 1 FROM public.homeowners h WHERE h.id = homeowner_id AND h.user_id = auth.uid()));
CREATE POLICY "dr_update_staff" ON public.design_requests FOR UPDATE TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer','sales','admin']::public.app_role[]));

-- ============ PROJECTS ============
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number TEXT NOT NULL UNIQUE,
  request_id UUID REFERENCES public.design_requests ON DELETE SET NULL,
  homeowner_id UUID NOT NULL REFERENCES public.homeowners ON DELETE RESTRICT,
  title TEXT NOT NULL,
  address TEXT,
  project_type TEXT,
  complexity TEXT,
  priority TEXT NOT NULL DEFAULT 'standard',
  status public.project_status NOT NULL DEFAULT 'waiting_for_designer',
  due_date DATE,
  readiness_score INT NOT NULL DEFAULT 0,
  claimed_by UUID REFERENCES auth.users ON DELETE SET NULL,
  assigned_designer UUID REFERENCES auth.users ON DELETE SET NULL,
  assigned_sales UUID REFERENCES auth.users ON DELETE SET NULL,
  files_count INT NOT NULL DEFAULT 0,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "projects_read" ON public.projects FOR SELECT TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer','sales','admin']::public.app_role[])
    OR EXISTS (SELECT 1 FROM public.homeowners h WHERE h.id = homeowner_id AND h.user_id = auth.uid()));
CREATE POLICY "projects_write_staff" ON public.projects FOR UPDATE TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer','sales','admin']::public.app_role[]));
CREATE POLICY "projects_insert_staff" ON public.projects FOR INSERT TO authenticated
  WITH CHECK (public.current_user_has_any_role(ARRAY['designer','sales','admin']::public.app_role[]));

-- Enforce: a designer can only have one active in_progress project claimed at a time
CREATE UNIQUE INDEX projects_one_active_claim
  ON public.projects (claimed_by)
  WHERE claimed_by IS NOT NULL AND status = 'in_progress';

-- Sequence for project numbers
CREATE SEQUENCE IF NOT EXISTS public.project_number_seq START 1042;

-- ============ PROJECT FILES ============
CREATE TABLE public.project_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects ON DELETE CASCADE,
  kind public.file_kind NOT NULL,
  storage_path TEXT NOT NULL,
  original_name TEXT,
  uploaded_by UUID REFERENCES auth.users ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.project_files TO authenticated;
GRANT ALL ON public.project_files TO service_role;
ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pf_read" ON public.project_files FOR SELECT TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer','sales','admin']::public.app_role[])
    OR EXISTS (SELECT 1 FROM public.projects p JOIN public.homeowners h ON h.id = p.homeowner_id
               WHERE p.id = project_id AND h.user_id = auth.uid()));
CREATE POLICY "pf_write" ON public.project_files FOR INSERT TO authenticated WITH CHECK (true);

-- ============ PROPOSALS ============
CREATE TABLE public.proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  status public.proposal_status NOT NULL DEFAULT 'draft',
  notes TEXT,
  sent_at TIMESTAMPTZ,
  decided_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.proposals TO authenticated;
GRANT ALL ON public.proposals TO service_role;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "proposals_read" ON public.proposals FOR SELECT TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer','sales','admin']::public.app_role[])
    OR EXISTS (SELECT 1 FROM public.projects p JOIN public.homeowners h ON h.id = p.homeowner_id
               WHERE p.id = project_id AND h.user_id = auth.uid()));
CREATE POLICY "proposals_write_sales" ON public.proposals FOR ALL TO authenticated
  USING (public.current_user_has_any_role(ARRAY['sales','admin']::public.app_role[]))
  WITH CHECK (public.current_user_has_any_role(ARRAY['sales','admin']::public.app_role[]));

-- ============ PROJECT EVENTS (immutable) ============
CREATE TABLE public.project_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects ON DELETE CASCADE,
  request_id UUID REFERENCES public.design_requests ON DELETE CASCADE,
  type TEXT NOT NULL,
  actor_id UUID REFERENCES auth.users ON DELETE SET NULL,
  actor_label TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.project_events TO authenticated;
GRANT ALL ON public.project_events TO service_role;
ALTER TABLE public.project_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "events_read" ON public.project_events FOR SELECT TO authenticated
  USING (public.current_user_has_any_role(ARRAY['designer','sales','admin']::public.app_role[])
    OR EXISTS (SELECT 1 FROM public.projects p JOIN public.homeowners h ON h.id = p.homeowner_id
               WHERE p.id = project_id AND h.user_id = auth.uid()));
CREATE POLICY "events_insert_staff" ON public.project_events FOR INSERT TO authenticated
  WITH CHECK (public.current_user_has_any_role(ARRAY['designer','sales','admin']::public.app_role[]));
-- No UPDATE/DELETE policies = immutable timeline for non-service_role callers.

-- ============ NOTIFICATIONS ============
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  type TEXT NOT NULL,
  project_id UUID REFERENCES public.projects ON DELETE CASCADE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notif_read_own" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "notif_update_own" ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- ============ WEBHOOKS ============
CREATE TABLE public.webhook_endpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url TEXT NOT NULL,
  secret TEXT NOT NULL,
  events TEXT[] NOT NULL DEFAULT '{}',
  active BOOLEAN NOT NULL DEFAULT true,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.webhook_endpoints TO authenticated;
GRANT ALL ON public.webhook_endpoints TO service_role;
ALTER TABLE public.webhook_endpoints ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wh_admin" ON public.webhook_endpoints FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint_id UUID NOT NULL REFERENCES public.webhook_endpoints ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_id UUID REFERENCES public.project_events ON DELETE SET NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INT NOT NULL DEFAULT 0,
  last_response TEXT,
  next_retry_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.webhook_deliveries TO authenticated;
GRANT ALL ON public.webhook_deliveries TO service_role;
ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wd_admin_read" ON public.webhook_deliveries FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

-- ============ updated_at trigger ============
CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER trg_profiles_upd BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER trg_homeowners_upd BEFORE UPDATE ON public.homeowners FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER trg_dr_upd BEFORE UPDATE ON public.design_requests FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER trg_projects_upd BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER trg_proposals_upd BEFORE UPDATE ON public.proposals FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
