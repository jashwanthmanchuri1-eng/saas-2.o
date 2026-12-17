-- ProofDesk Row Level Security (RLS) & Private Storage Bucket Policies

-- Membership helper functions (SECURITY DEFINER to avoid recursive RLS lookups)
CREATE OR REPLACE FUNCTION public.is_org_member(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members m
    WHERE m.organization_id = p_org_id
      AND m.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_org_owner(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members m
    WHERE m.organization_id = p_org_id
      AND m.user_id = auth.uid()
      AND m.role = 'owner'
  );
$$;

REVOKE ALL ON FUNCTION public.is_org_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_org_owner(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_org_owner(uuid) TO authenticated;

-- Enable RLS on every tenant-owned table
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaires ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Organizations policies (creation goes through create_organization RPC)
CREATE POLICY organizations_select_member
  ON public.organizations
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(id));

CREATE POLICY organizations_update_owner
  ON public.organizations
  FOR UPDATE
  TO authenticated
  USING (public.is_org_owner(id))
  WITH CHECK (public.is_org_owner(id));

CREATE POLICY organizations_delete_owner
  ON public.organizations
  FOR DELETE
  TO authenticated
  USING (public.is_org_owner(id));

-- Organization members policies
CREATE POLICY org_members_select_member
  ON public.organization_members
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY org_members_insert_owner
  ON public.organization_members
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_org_owner(organization_id));

CREATE POLICY org_members_update_owner
  ON public.organization_members
  FOR UPDATE
  TO authenticated
  USING (public.is_org_owner(organization_id))
  WITH CHECK (public.is_org_owner(organization_id));

CREATE POLICY org_members_delete_owner_or_self
  ON public.organization_members
  FOR DELETE
  TO authenticated
  USING (public.is_org_owner(organization_id) OR user_id = auth.uid());

-- Evidence documents policies
CREATE POLICY evidence_select_member
  ON public.evidence_documents
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY evidence_insert_member
  ON public.evidence_documents
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_org_member(organization_id)
    AND uploaded_by = auth.uid()
    AND storage_path LIKE (organization_id::text || '/%')
  );

CREATE POLICY evidence_update_member
  ON public.evidence_documents
  FOR UPDATE
  TO authenticated
  USING (public.is_org_member(organization_id))
  WITH CHECK (public.is_org_member(organization_id));

CREATE POLICY evidence_delete_member
  ON public.evidence_documents
  FOR DELETE
  TO authenticated
  USING (public.is_org_member(organization_id));

-- Questionnaires policies
CREATE POLICY questionnaires_select_member
  ON public.questionnaires
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY questionnaires_insert_member
  ON public.questionnaires
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_org_member(organization_id)
    AND created_by = auth.uid()
  );

CREATE POLICY questionnaires_update_member
  ON public.questionnaires
  FOR UPDATE
  TO authenticated
  USING (public.is_org_member(organization_id))
  WITH CHECK (public.is_org_member(organization_id));

CREATE POLICY questionnaires_delete_owner_or_creator
  ON public.questionnaires
  FOR DELETE
  TO authenticated
  USING (public.is_org_owner(organization_id) OR (public.is_org_member(organization_id) AND created_by = auth.uid()));

-- Questionnaire questions policies
CREATE POLICY questions_select_member
  ON public.questionnaire_questions
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY questions_insert_member
  ON public.questionnaire_questions
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_org_member(organization_id));

CREATE POLICY questions_update_member
  ON public.questionnaire_questions
  FOR UPDATE
  TO authenticated
  USING (public.is_org_member(organization_id))
  WITH CHECK (public.is_org_member(organization_id));

CREATE POLICY questions_delete_member
  ON public.questionnaire_questions
  FOR DELETE
  TO authenticated
  USING (public.is_org_member(organization_id));

-- Questionnaire answers policies
CREATE POLICY answers_select_member
  ON public.questionnaire_answers
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY answers_insert_member
  ON public.questionnaire_answers
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_org_member(organization_id)
    AND (drafted_by IS NULL OR drafted_by = auth.uid())
    AND (approved_by IS NULL OR approved_by = auth.uid())
  );

CREATE POLICY answers_update_member
  ON public.questionnaire_answers
  FOR UPDATE
  TO authenticated
  USING (public.is_org_member(organization_id))
  WITH CHECK (
    public.is_org_member(organization_id)
    AND (approved_by IS NULL OR approved_by = auth.uid())
  );

CREATE POLICY answers_delete_member
  ON public.questionnaire_answers
  FOR DELETE
  TO authenticated
  USING (public.is_org_member(organization_id));

-- Audit logs policies (append-only for org members; never mutable or deletable)
CREATE POLICY audit_logs_select_member
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY audit_logs_insert_member
  ON public.audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_org_member(organization_id)
    AND actor_user_id = auth.uid()
  );

-- Private Storage Bucket: evidence-documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'evidence-documents',
  'evidence-documents',
  false,
  10485760,
  ARRAY[
    'application/pdf',
    'text/plain',
    'text/markdown',
    'text/csv',
    'application/json',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS: object paths must start with '<organization_id>/' where the user is an org member
-- Use CASE WHEN to guarantee Postgres never casts a non-UUID folder segment to uuid.
CREATE POLICY evidence_storage_select_member
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'evidence-documents'
    AND CASE
      WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.is_org_member(((storage.foldername(name))[1])::uuid)
      ELSE false
    END
  );

CREATE POLICY evidence_storage_insert_member
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'evidence-documents'
    AND CASE
      WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.is_org_member(((storage.foldername(name))[1])::uuid)
      ELSE false
    END
  );

CREATE POLICY evidence_storage_delete_member
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'evidence-documents'
    AND CASE
      WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.is_org_member(((storage.foldername(name))[1])::uuid)
      ELSE false
    END
  );
