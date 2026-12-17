-- ProofDesk Initial Schema Migration
-- Creates multi-tenant core tables, constraints, indexes, triggers, and atomic org creation RPC.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Keep updated_at timestamps accurate across mutable tables
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. Organizations
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 100),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 48),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_organizations_created_by ON public.organizations (created_by);

CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. Organization Members (multi-tenant membership & roles)
CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_organization_members_org_user UNIQUE (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_org_members_user_id ON public.organization_members (user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_org_id ON public.organization_members (organization_id);

CREATE TRIGGER trg_organization_members_updated_at
  BEFORE UPDATE ON public.organization_members
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Evidence Documents (metadata only; files live in private Supabase Storage bucket)
CREATE TABLE IF NOT EXISTS public.evidence_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  file_name text NOT NULL CHECK (char_length(trim(file_name)) BETWEEN 1 AND 255),
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL CHECK (
    mime_type IN (
      'application/pdf',
      'text/plain',
      'text/markdown',
      'text/csv',
      'application/json',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
  ),
  file_size_bytes integer NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760),
  status text NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'processing', 'ready', 'failed')),
  checksum_sha256 text,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_evidence_docs_org_created ON public.evidence_documents (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_evidence_docs_org_status ON public.evidence_documents (organization_id, status);

CREATE TRIGGER trg_evidence_documents_updated_at
  BEFORE UPDATE ON public.evidence_documents
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Questionnaires
CREATE TABLE IF NOT EXISTS public.questionnaires (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 200),
  customer_name text CHECK (customer_name IS NULL OR char_length(trim(customer_name)) <= 120),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'completed', 'archived')),
  due_date date,
  source_file_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_questionnaires_org_created ON public.questionnaires (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_questionnaires_org_status ON public.questionnaires (organization_id, status);

CREATE TRIGGER trg_questionnaires_updated_at
  BEFORE UPDATE ON public.questionnaires
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 5. Questionnaire Questions
CREATE TABLE IF NOT EXISTS public.questionnaire_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  questionnaire_id uuid NOT NULL REFERENCES public.questionnaires(id) ON DELETE CASCADE,
  question_index integer NOT NULL CHECK (question_index >= 1),
  section_name text,
  question_text text NOT NULL CHECK (char_length(trim(question_text)) >= 3),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_questionnaire_question_order UNIQUE (questionnaire_id, question_index)
);

CREATE INDEX IF NOT EXISTS idx_questions_questionnaire ON public.questionnaire_questions (questionnaire_id, question_index);
CREATE INDEX IF NOT EXISTS idx_questions_org ON public.questionnaire_questions (organization_id);

CREATE TRIGGER trg_questionnaire_questions_updated_at
  BEFORE UPDATE ON public.questionnaire_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6. Questionnaire Answers (grounded references, explicit human approval)
CREATE TABLE IF NOT EXISTS public.questionnaire_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  question_id uuid NOT NULL UNIQUE REFERENCES public.questionnaire_questions(id) ON DELETE CASCADE,
  answer_text text,
  approval_status text NOT NULL DEFAULT 'draft' CHECK (
    approval_status IN ('missing_evidence', 'draft', 'needs_review', 'approved')
  ),
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'ai_grounded')),
  evidence_document_ids uuid[] NOT NULL DEFAULT '{}',
  evidence_excerpts jsonb NOT NULL DEFAULT '[]'::jsonb,
  confidence_note text,
  drafted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_approved_requires_reviewer CHECK (
    approval_status <> 'approved' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_answers_org_status ON public.questionnaire_answers (organization_id, approval_status);
CREATE INDEX IF NOT EXISTS idx_answers_evidence_docs ON public.questionnaire_answers USING GIN (evidence_document_ids);

CREATE TRIGGER trg_questionnaire_answers_updated_at
  BEFORE UPDATE ON public.questionnaire_answers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 7. Audit Logs (append-only, metadata only—never store sensitive document contents)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (char_length(trim(action)) BETWEEN 2 AND 80),
  entity_type text NOT NULL CHECK (char_length(trim(entity_type)) BETWEEN 2 AND 60),
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_org_created ON public.audit_logs (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs (actor_user_id, created_at DESC);

-- Atomic organization creation RPC: derives caller identity from auth.uid()
CREATE OR REPLACE FUNCTION public.create_organization(org_name text, org_slug text)
RETURNS public.organizations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_clean_name text;
  v_clean_slug text;
  v_org public.organizations;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_clean_name := trim(org_name);
  v_clean_slug := lower(trim(org_slug));

  INSERT INTO public.organizations (name, slug, created_by)
  VALUES (v_clean_name, v_clean_slug, v_user_id)
  RETURNING * INTO v_org;

  INSERT INTO public.organization_members (organization_id, user_id, role)
  VALUES (v_org.id, v_user_id, 'owner');

  INSERT INTO public.audit_logs (organization_id, actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_org.id,
    v_user_id,
    'organization.created',
    'organization',
    v_org.id,
    jsonb_build_object('slug', v_org.slug)
  );

  RETURN v_org;
END;
$$;

REVOKE ALL ON FUNCTION public.create_organization(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_organization(text, text) TO authenticated;
