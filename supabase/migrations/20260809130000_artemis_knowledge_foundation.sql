-- Artemis knowledge is tenant-scoped approved material. Lead memory is stored separately.
CREATE TYPE public.artemis_knowledge_scope AS ENUM (
  'ORGANIZATION','VERTICAL','CAMPAIGN','TEAM','AGENT','PRODUCT','PROCESS'
);

CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.organization_memberships (
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('member','manager','admin')),
  PRIMARY KEY (organization_id, user_id)
);

CREATE OR REPLACE FUNCTION public.is_organization_member(_organization_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_memberships
    WHERE organization_id = _organization_id AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_organization_knowledge_admin(_organization_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_memberships
    WHERE organization_id = _organization_id AND user_id = auth.uid() AND role IN ('manager','admin')
  );
$$;

CREATE TABLE public.artemis_knowledge_vector_stores (
  organization_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  openai_vector_store_id text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.artemis_knowledge_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  knowledge_scope public.artemis_knowledge_scope NOT NULL,
  scope_key text,
  title text NOT NULL,
  source text NOT NULL,
  source_key text NOT NULL,
  storage_path text NOT NULL,
  mime_type text NOT NULL CHECK (mime_type IN (
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain','text/markdown','application/json','text/csv'
  )),
  content_sha256 text NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  version integer NOT NULL CHECK (version > 0),
  active boolean NOT NULL DEFAULT true,
  uploaded_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  openai_file_id text,
  ingestion_status text NOT NULL DEFAULT 'PENDING'
    CHECK (ingestion_status IN ('PENDING','PROCESSING','READY','FAILED','INACTIVE')),
  ingestion_error_code text,
  UNIQUE (organization_id, source_key, version),
  UNIQUE (organization_id, content_sha256)
);

-- A replacement cannot silently coexist as a conflicting active source.
CREATE UNIQUE INDEX artemis_knowledge_one_active_source
  ON public.artemis_knowledge_documents (organization_id, source_key)
  WHERE active;
CREATE INDEX artemis_knowledge_retrieval_scope
  ON public.artemis_knowledge_documents (organization_id, knowledge_scope, scope_key)
  WHERE active AND ingestion_status = 'READY';

CREATE TABLE public.artemis_lead_memory_facts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  lead_id text NOT NULL,
  fact_key text NOT NULL,
  fact_value text NOT NULL,
  evidence_utterance_id text,
  confidence text NOT NULL CHECK (confidence IN ('OBSERVED','INFERRED','CONFIRMED')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, lead_id, fact_key)
);

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artemis_knowledge_vector_stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artemis_knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artemis_lead_memory_facts ENABLE ROW LEVEL SECURITY;

CREATE POLICY organizations_member_read ON public.organizations FOR SELECT TO authenticated
  USING (public.is_organization_member(id));
CREATE POLICY memberships_self_read ON public.organization_memberships FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY knowledge_stores_member_read ON public.artemis_knowledge_vector_stores FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));
CREATE POLICY knowledge_documents_member_read ON public.artemis_knowledge_documents FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));
CREATE POLICY knowledge_documents_admin_write ON public.artemis_knowledge_documents FOR ALL TO authenticated
  USING (public.is_organization_knowledge_admin(organization_id))
  WITH CHECK (public.is_organization_knowledge_admin(organization_id));
CREATE POLICY lead_memory_member_read ON public.artemis_lead_memory_facts FOR SELECT TO authenticated
  USING (public.is_organization_member(organization_id));
CREATE POLICY lead_memory_member_write ON public.artemis_lead_memory_facts FOR ALL TO authenticated
  USING (public.is_organization_member(organization_id))
  WITH CHECK (public.is_organization_member(organization_id));

GRANT SELECT ON public.organizations, public.organization_memberships,
  public.artemis_knowledge_vector_stores, public.artemis_knowledge_documents,
  public.artemis_lead_memory_facts TO authenticated;
GRANT INSERT, UPDATE ON public.artemis_knowledge_documents, public.artemis_lead_memory_facts TO authenticated;
GRANT ALL ON public.organizations, public.organization_memberships,
  public.artemis_knowledge_vector_stores, public.artemis_knowledge_documents,
  public.artemis_lead_memory_facts TO service_role;

INSERT INTO storage.buckets (id, name, public)
VALUES ('artemis-knowledge', 'artemis-knowledge', false)
ON CONFLICT (id) DO NOTHING;

-- Object names must begin with the organization UUID. Membership checks prevent cross-org paths.
CREATE POLICY artemis_knowledge_storage_read ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'artemis-knowledge'
  AND public.is_organization_member(((storage.foldername(name))[1])::uuid)
);
CREATE POLICY artemis_knowledge_storage_write ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'artemis-knowledge'
  AND public.is_organization_knowledge_admin(((storage.foldername(name))[1])::uuid)
);

