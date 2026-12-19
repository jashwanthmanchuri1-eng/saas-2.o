import type { ParsedQuestionInput } from '../lib/spreadsheet'

export const SAMPLE_QUESTIONNAIRE_TITLE = 'Enterprise Security Review (Sample)'
export const SAMPLE_CUSTOMER_NAME = 'Acme Enterprise Corp'

export const SAMPLE_SECURITY_QUESTIONS: ParsedQuestionInput[] = [
  {
    sectionName: 'Access Control & Identity',
    questionText:
      'Do you enforce multi-factor authentication (MFA) and SSO for all administrative and production system access?',
  },
  {
    sectionName: 'Access Control & Identity',
    questionText:
      'How do you manage role-based access control (RBAC) and employee offboarding within 24 hours?',
  },
  {
    sectionName: 'Encryption & Cryptography',
    questionText:
      'Is customer data encrypted in transit using TLS 1.2+ and at rest using AES-256 encryption?',
  },
  {
    sectionName: 'Encryption & Cryptography',
    questionText:
      'How are cryptographic keys and production API secrets stored, managed, and rotated?',
  },
  {
    sectionName: 'Incident Response & Logging',
    questionText:
      'Do you maintain a documented Incident Response Plan and commit to notifying affected customers within 72 hours of a breach?',
  },
  {
    sectionName: 'Incident Response & Logging',
    questionText:
      'Are audit logs maintained for security-sensitive actions and retained for monitoring and forensic investigation?',
  },
  {
    sectionName: 'Backups & Disaster Recovery',
    questionText:
      'How frequently are database backups performed, and what are your documented RTO and RPO targets for disaster recovery?',
  },
  {
    sectionName: 'Data Privacy & Retention',
    questionText:
      'Can customers request complete deletion of personal data (PII) in compliance with GDPR/DPA retention policies?',
  },
  {
    sectionName: 'Data Privacy & Retention',
    questionText:
      'Where is customer data hosted and processed (data residency regions)?',
  },
  {
    sectionName: 'App & Network Security',
    questionText:
      'Do you conduct regular vulnerability scanning, code reviews, or annual third-party penetration testing?',
  },
  {
    sectionName: 'App & Network Security',
    questionText:
      'Are web application firewalls (WAF) and DDoS protections deployed in front of production endpoints?',
  },
  {
    sectionName: 'Vendor & Governance',
    questionText:
      'Do you maintain an up-to-date list of third-party subprocessors and perform vendor security assessments?',
  },
]
