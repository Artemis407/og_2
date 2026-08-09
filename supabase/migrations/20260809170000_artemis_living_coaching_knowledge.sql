-- Additive lifecycle layer for continuously evolving Artemis coaching knowledge.
CREATE TYPE public.artemis_knowledge_status AS ENUM ('DRAFT', 'APPROVED', 'RETIRED');

CREATE TABLE public.artemis_knowledge_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  category_key text NOT NULL,
  display_name text NOT NULL,
  parent_category_key text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE NULLS NOT DISTINCT (organization_id, category_key)
);

CREATE TABLE public.artemis_coaching_knowledge (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  knowledge_key text NOT NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  knowledge_scope text NOT NULL CHECK (knowledge_scope IN ('GLOBAL_ARTEMIS','ORGANIZATION','VERTICAL','CAMPAIGN','TEAM','AGENT','PRODUCT','PROCESS')),
  scope_key text,
  category_key text NOT NULL,
  title text NOT NULL,
  content_markdown text NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  status public.artemis_knowledge_status NOT NULL DEFAULT 'DRAFT',
  source text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  effective_date date,
  created_by uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  approved_by uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  retired_at timestamptz,
  CHECK ((status <> 'APPROVED') OR (approved_at IS NOT NULL AND approved_by IS NOT NULL)),
  CHECK ((knowledge_scope = 'GLOBAL_ARTEMIS' AND organization_id IS NULL) OR (knowledge_scope <> 'GLOBAL_ARTEMIS' AND organization_id IS NOT NULL)),
  UNIQUE NULLS NOT DISTINCT (organization_id, knowledge_key, version)
);

CREATE UNIQUE INDEX artemis_one_current_approved_knowledge
  ON public.artemis_coaching_knowledge (COALESCE(organization_id, '00000000-0000-0000-0000-000000000000'::uuid), knowledge_key)
  WHERE status = 'APPROVED';
CREATE INDEX artemis_coaching_knowledge_retrieval
  ON public.artemis_coaching_knowledge (organization_id, knowledge_scope, scope_key, category_key)
  WHERE status = 'APPROVED';
CREATE INDEX artemis_coaching_knowledge_tags ON public.artemis_coaching_knowledge USING gin(tags);

ALTER TABLE public.artemis_knowledge_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artemis_coaching_knowledge ENABLE ROW LEVEL SECURITY;

CREATE POLICY coaching_categories_read ON public.artemis_knowledge_categories FOR SELECT TO authenticated
  USING (organization_id IS NULL OR public.is_organization_member(organization_id));
CREATE POLICY coaching_categories_admin_write ON public.artemis_knowledge_categories FOR ALL TO authenticated
  USING (organization_id IS NOT NULL AND public.is_organization_knowledge_admin(organization_id))
  WITH CHECK (organization_id IS NOT NULL AND public.is_organization_knowledge_admin(organization_id));
CREATE POLICY coaching_knowledge_approved_read ON public.artemis_coaching_knowledge FOR SELECT TO authenticated
  USING (status = 'APPROVED' AND (organization_id IS NULL OR public.is_organization_member(organization_id)));
CREATE POLICY coaching_knowledge_admin_write ON public.artemis_coaching_knowledge FOR ALL TO authenticated
  USING (organization_id IS NOT NULL AND public.is_organization_knowledge_admin(organization_id))
  WITH CHECK (organization_id IS NOT NULL AND public.is_organization_knowledge_admin(organization_id));

GRANT SELECT ON public.artemis_knowledge_categories, public.artemis_coaching_knowledge TO authenticated;
GRANT INSERT, UPDATE ON public.artemis_knowledge_categories, public.artemis_coaching_knowledge TO authenticated;
GRANT ALL ON public.artemis_knowledge_categories, public.artemis_coaching_knowledge TO service_role;

INSERT INTO public.artemis_knowledge_categories (organization_id, category_key, display_name) VALUES
  (NULL, 'ARTEMIS_CORE', 'Artemis Core'), (NULL, 'SALES_PHILOSOPHY', 'Sales Philosophy'),
  (NULL, 'CALL_FLOW', 'Call Flow'), (NULL, 'COACHING_PRINCIPLES', 'Coaching Principles'),
  (NULL, 'PRE_CALL_COACHING', 'Pre-call Coaching'), (NULL, 'OPENING', 'Opening'),
  (NULL, 'RAPPORT', 'Rapport'), (NULL, 'DISCOVERY', 'Discovery'),
  (NULL, 'QUALIFICATION', 'Qualification'), (NULL, 'PROPERTY_DISCOVERY', 'Property Discovery'),
  (NULL, 'BUDGET', 'Budget'), (NULL, 'TIMING', 'Timing'),
  (NULL, 'DECISION_MAKERS', 'Decision Makers'), (NULL, 'FINANCING', 'Financing'),
  (NULL, 'OBJECTIONS', 'Objections'), (NULL, 'REBUTTALS', 'Rebuttals'),
  (NULL, 'BUYING_SIGNALS', 'Buying Signals'), (NULL, 'APPOINTMENT_SETTING', 'Appointment Setting'),
  (NULL, 'TONALITY', 'Tonality'), (NULL, 'CALL_CONTROL', 'Call Control'),
  (NULL, 'FOLLOW_UP', 'Follow-up'), (NULL, 'CLOSING', 'Closing'),
  (NULL, 'POST_CALL_COACHING', 'Post-call Coaching'), (NULL, 'REPLAY_COACH', 'Replay Coach'),
  (NULL, 'VERTICAL_KNOWLEDGE', 'Vertical Knowledge'), (NULL, 'PRODUCT_KNOWLEDGE', 'Product Knowledge'),
  (NULL, 'PROCESS_KNOWLEDGE', 'Process Knowledge'), (NULL, 'POLICIES', 'Policies'),
  (NULL, 'FAQ', 'FAQ'), (NULL, 'TRAINING', 'Training');
