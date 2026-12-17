-- ProofDesk Tenant Integrity & AI Grounding Guardrails
-- Ensures cross-tenant FK consistency regardless of browser payloads,
-- and prevents AI-generated drafts from automatically becoming approved.

CREATE OR REPLACE FUNCTION public.enforce_question_org_match()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_parent_org_id uuid;
BEGIN
  SELECT q.organization_id
  INTO v_parent_org_id
  FROM public.questionnaires q
  WHERE q.id = NEW.questionnaire_id;

  IF v_parent_org_id IS NULL THEN
    RAISE EXCEPTION 'Parent questionnaire does not exist';
  END IF;

  -- Never trust mismatched client-supplied organization_id
  NEW.organization_id := v_parent_org_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_questions_enforce_org
  BEFORE INSERT OR UPDATE OF questionnaire_id, organization_id
  ON public.questionnaire_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_question_org_match();

CREATE OR REPLACE FUNCTION public.enforce_answer_org_and_ai_review()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_question_org_id uuid;
  v_valid_evidence_count integer;
BEGIN
  SELECT qq.organization_id
  INTO v_question_org_id
  FROM public.questionnaire_questions qq
  WHERE qq.id = NEW.question_id;

  IF v_question_org_id IS NULL THEN
    RAISE EXCEPTION 'Parent question does not exist';
  END IF;

  -- Enforce tenant ownership from authoritative parent record
  NEW.organization_id := v_question_org_id;

  -- Verify all referenced evidence_document_ids belong to the same organization
  IF cardinality(NEW.evidence_document_ids) > 0 THEN
    SELECT count(*)
    INTO v_valid_evidence_count
    FROM public.evidence_documents ed
    WHERE ed.organization_id = NEW.organization_id
      AND ed.id = ANY(NEW.evidence_document_ids);

    IF v_valid_evidence_count <> (
      SELECT count(DISTINCT doc_id)
      FROM unnest(NEW.evidence_document_ids) AS doc_id
    ) THEN
      RAISE EXCEPTION 'Referenced evidence documents must belong to the same organization';
    END IF;
  END IF;

  -- AI-generated output must never automatically enter approved state
  IF TG_OP = 'INSERT' AND NEW.source = 'ai_grounded' AND NEW.approval_status = 'approved' THEN
    RAISE EXCEPTION 'AI-generated answers require explicit human review before approval';
  END IF;

  IF NEW.source = 'ai_grounded'
     AND NEW.approval_status = 'approved'
     AND (NEW.approved_by IS NULL OR NEW.approved_at IS NULL) THEN
    RAISE EXCEPTION 'Approved answers require explicit human reviewer attribution';
  END IF;

  -- If an AI-grounded draft has no referenced evidence, force missing_evidence status
  IF NEW.source = 'ai_grounded'
     AND cardinality(NEW.evidence_document_ids) = 0
     AND NEW.approval_status <> 'missing_evidence' THEN
    NEW.approval_status := 'missing_evidence';
    NEW.approved_by := NULL;
    NEW.approved_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_answers_enforce_integrity
  BEFORE INSERT OR UPDATE
  ON public.questionnaire_answers
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_answer_org_and_ai_review();

-- Prevent sensitive raw document content keys in audit_logs metadata
CREATE OR REPLACE FUNCTION public.guard_audit_log_metadata()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.metadata ?| ARRAY['raw_content', 'document_text', 'file_bytes', 'secret', 'api_key'] THEN
    RAISE EXCEPTION 'Audit log metadata must not contain sensitive document content or secrets';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_audit_logs_guard_metadata
  BEFORE INSERT
  ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_audit_log_metadata();
