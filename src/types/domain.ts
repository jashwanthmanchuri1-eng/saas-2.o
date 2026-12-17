import type {
  AnswerApprovalStatus,
  AnswerSource,
  Database,
  EvidenceExcerpt,
  EvidenceStatus,
  OrganizationRole,
  QuestionnaireStatus,
} from './database'

export type Organization = Database['public']['Tables']['organizations']['Row']
export type OrganizationMember =
  Database['public']['Tables']['organization_members']['Row']
export type EvidenceDocument =
  Database['public']['Tables']['evidence_documents']['Row']
export type Questionnaire =
  Database['public']['Tables']['questionnaires']['Row']
export type QuestionnaireQuestion =
  Database['public']['Tables']['questionnaire_questions']['Row']
export type QuestionnaireAnswer =
  Database['public']['Tables']['questionnaire_answers']['Row']
export type AuditLogEntry = Database['public']['Tables']['audit_logs']['Row']

export interface OrganizationWithRole {
  organization: Organization
  role: OrganizationRole
}

export interface QuestionWithAnswer {
  question: QuestionnaireQuestion
  answer: QuestionnaireAnswer | null
}

export interface QuestionnaireSummary extends Questionnaire {
  question_count: number
  approved_count: number
  missing_evidence_count: number
}

export type {
  AnswerApprovalStatus,
  AnswerSource,
  EvidenceExcerpt,
  EvidenceStatus,
  OrganizationRole,
  QuestionnaireStatus,
}
