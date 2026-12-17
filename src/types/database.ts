export type OrganizationRole = 'owner' | 'member'

export type EvidenceStatus = 'uploaded' | 'processing' | 'ready' | 'failed'

export type QuestionnaireStatus = 'draft' | 'in_review' | 'completed' | 'archived'

export type AnswerApprovalStatus =
  | 'missing_evidence'
  | 'draft'
  | 'needs_review'
  | 'approved'

export type AnswerSource = 'manual' | 'ai_grounded'

export interface EvidenceExcerpt {
  document_id: string
  document_title: string
  excerpt: string
  section?: string
}

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string
          name: string
          slug: string
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          created_by?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      organization_members: {
        Row: {
          id: string
          organization_id: string
          user_id: string
          role: OrganizationRole
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          user_id: string
          role?: OrganizationRole
          created_at?: string
          updated_at?: string
        }
        Update: {
          role?: OrganizationRole
          updated_at?: string
        }
        Relationships: []
      }
      evidence_documents: {
        Row: {
          id: string
          organization_id: string
          uploaded_by: string
          title: string
          file_name: string
          storage_path: string
          mime_type: string
          file_size_bytes: number
          status: EvidenceStatus
          checksum_sha256: string | null
          error_message: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          uploaded_by?: string
          title: string
          file_name: string
          storage_path: string
          mime_type: string
          file_size_bytes: number
          status?: EvidenceStatus
          checksum_sha256?: string | null
          error_message?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          status?: EvidenceStatus
          error_message?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      questionnaires: {
        Row: {
          id: string
          organization_id: string
          created_by: string
          title: string
          customer_name: string | null
          status: QuestionnaireStatus
          due_date: string | null
          source_file_name: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          created_by?: string
          title: string
          customer_name?: string | null
          status?: QuestionnaireStatus
          due_date?: string | null
          source_file_name?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          customer_name?: string | null
          status?: QuestionnaireStatus
          due_date?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      questionnaire_questions: {
        Row: {
          id: string
          organization_id: string
          questionnaire_id: string
          question_index: number
          section_name: string | null
          question_text: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          questionnaire_id: string
          question_index: number
          section_name?: string | null
          question_text: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          question_index?: number
          section_name?: string | null
          question_text?: string
          updated_at?: string
        }
        Relationships: []
      }
      questionnaire_answers: {
        Row: {
          id: string
          organization_id: string
          question_id: string
          answer_text: string | null
          approval_status: AnswerApprovalStatus
          source: AnswerSource
          evidence_document_ids: string[]
          evidence_excerpts: EvidenceExcerpt[]
          confidence_note: string | null
          drafted_by: string | null
          approved_by: string | null
          approved_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          question_id: string
          answer_text?: string | null
          approval_status?: AnswerApprovalStatus
          source?: AnswerSource
          evidence_document_ids?: string[]
          evidence_excerpts?: EvidenceExcerpt[]
          confidence_note?: string | null
          drafted_by?: string | null
          approved_by?: string | null
          approved_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          answer_text?: string | null
          approval_status?: AnswerApprovalStatus
          source?: AnswerSource
          evidence_document_ids?: string[]
          evidence_excerpts?: EvidenceExcerpt[]
          confidence_note?: string | null
          drafted_by?: string | null
          approved_by?: string | null
          approved_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          id: string
          organization_id: string
          actor_user_id: string | null
          action: string
          entity_type: string
          entity_id: string | null
          metadata: Record<string, string | number | boolean | null>
          created_at: string
        }
        Insert: {
          id?: string
          organization_id: string
          actor_user_id?: string | null
          action: string
          entity_type: string
          entity_id?: string | null
          metadata?: Record<string, string | number | boolean | null>
          created_at?: string
        }
        Update: never
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      create_organization: {
        Args: {
          org_name: string
          org_slug: string
        }
        Returns: Database['public']['Tables']['organizations']['Row']
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
