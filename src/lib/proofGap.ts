import type { OrganizationSecurityQuestion } from '../services/questionnaireService'

export interface SecurityDomainDef {
  id: string
  label: string
  suggestedEvidence: string
  keywords: string[]
}

const SECURITY_DOMAINS: SecurityDomainDef[] = [
  {
    id: 'access-control',
    label: 'Access Control & Identity',
    suggestedEvidence: 'MFA / SSO Policy or RBAC Matrix',
    keywords: [
      'mfa',
      '2fa',
      'sso',
      'saml',
      'oidc',
      'rbac',
      'access',
      'password',
      'authentication',
      'authorization',
      'identity',
      'least privilege',
      'offboarding',
    ],
  },
  {
    id: 'encryption',
    label: 'Encryption & Cryptography',
    suggestedEvidence: 'Data Encryption & Key Management Standard',
    keywords: [
      'encrypt',
      'tls',
      'ssl',
      'aes',
      'kms',
      'hash',
      'at rest',
      'in transit',
      'cryptograph',
      'certificate',
      'key rotation',
    ],
  },
  {
    id: 'incident-response',
    label: 'Incident Response & Logging',
    suggestedEvidence: 'Incident Response Plan & Audit Logging Spec',
    keywords: [
      'incident',
      'breach',
      'siem',
      'audit log',
      'logging',
      'monitoring',
      'alert',
      'notification',
      'forensic',
      'response plan',
    ],
  },
  {
    id: 'backups-dr',
    label: 'Backups & Disaster Recovery',
    suggestedEvidence: 'BCP / Disaster Recovery Test Report',
    keywords: [
      'backup',
      'disaster',
      'recovery',
      'rto',
      'rpo',
      'failover',
      'redundan',
      'availability',
      'uptime',
      'continuity',
      'bcp',
    ],
  },
  {
    id: 'privacy-retention',
    label: 'Data Privacy & Retention',
    suggestedEvidence: 'Data Retention & Deletion Policy (GDPR/DPA)',
    keywords: [
      'gdpr',
      'ccpa',
      'privacy',
      'pii',
      'personal data',
      'retention',
      'delet',
      'residency',
      'dpa',
      'consent',
      'erasure',
    ],
  },
  {
    id: 'app-network',
    label: 'App & Network Security',
    suggestedEvidence: 'Penetration Test Summary or SDLC Policy',
    keywords: [
      'firewall',
      'waf',
      'ddos',
      'penetration',
      'pentest',
      'vulnerab',
      'sast',
      'dast',
      'patch',
      'network',
      'vpn',
      'owasp',
      'code review',
    ],
  },
  {
    id: 'governance',
    label: 'Vendor & Governance',
    suggestedEvidence: 'Subprocessor List or Security Governance Policy',
    keywords: [
      'vendor',
      'subprocessor',
      'third-party',
      'soc',
      'iso',
      'hipaa',
      'policy',
      'training',
      'background check',
      'risk assessment',
      'audit',
    ],
  },
]

export interface DomainReadinessStat {
  id: string
  label: string
  suggestedEvidence: string
  total: number
  approved: number
  drafted: number
  missingEvidence: number
  coveragePercent: number
}

export interface ProofGapAnalysis {
  totalQuestions: number
  approvedCount: number
  pendingCount: number
  missingEvidenceCount: number
  readinessScore: number
  domains: DomainReadinessStat[]
}

function classifyQuestionDomain(questionText: string): SecurityDomainDef {
  const normalized = questionText.toLowerCase()
  for (const domain of SECURITY_DOMAINS) {
    if (domain.keywords.some((kw) => normalized.includes(kw))) {
      return domain
    }
  }
  return {
    id: 'general',
    label: 'General Security',
    suggestedEvidence: 'Security Overview Whitepaper',
    keywords: [],
  }
}

export function analyzeProofGaps(
  questions: OrganizationSecurityQuestion[],
): ProofGapAnalysis {
  if (questions.length === 0) {
    return {
      totalQuestions: 0,
      approvedCount: 0,
      pendingCount: 0,
      missingEvidenceCount: 0,
      readinessScore: 0,
      domains: [],
    }
  }

  let approvedCount = 0
  let pendingCount = 0
  let missingEvidenceCount = 0

  const buckets = new Map<string, DomainReadinessStat>()

  for (const q of questions) {
    const domain = classifyQuestionDomain(q.question_text)
    const current = buckets.get(domain.id) ?? {
      id: domain.id,
      label: domain.label,
      suggestedEvidence: domain.suggestedEvidence,
      total: 0,
      approved: 0,
      drafted: 0,
      missingEvidence: 0,
      coveragePercent: 0,
    }

    current.total += 1
    if (q.approval_status === 'approved') {
      approvedCount += 1
      current.approved += 1
    } else if (q.approval_status === 'missing_evidence') {
      missingEvidenceCount += 1
      current.missingEvidence += 1
    } else {
      pendingCount += 1
      current.drafted += 1
    }

    buckets.set(domain.id, current)
  }

  const domains = Array.from(buckets.values())
    .map((stat) => ({
      ...stat,
      coveragePercent: Math.round((stat.approved / stat.total) * 100),
    }))
    .sort((a, b) => {
      if (b.missingEvidence !== a.missingEvidence) {
        return b.missingEvidence - a.missingEvidence
      }
      return b.total - a.total
    })

  const weightedScore =
    ((approvedCount + pendingCount * 0.4) / questions.length) * 100

  return {
    totalQuestions: questions.length,
    approvedCount,
    pendingCount,
    missingEvidenceCount,
    readinessScore: Math.round(weightedScore),
    domains,
  }
}

export function buildTrustSnapshotMarkdown(params: {
  organizationName: string
  evidenceCount: number
  questionnaireCount: number
  analysis: ProofGapAnalysis
}): string {
  const { organizationName, evidenceCount, questionnaireCount, analysis } = params
  const generatedAt = new Date().toISOString().split('T')[0]

  const domainLines =
    analysis.domains.length === 0
      ? '_No security questions imported yet._'
      : [
          '| Security Domain | Approved | Pending Review | Missing Evidence | Coverage |',
          '| --- | ---: | ---: | ---: | ---: |',
          ...analysis.domains.map(
            (d) =>
              `| ${d.label} | ${d.approved} | ${d.drafted} | ${d.missingEvidence} | ${d.coveragePercent}% |`,
          ),
        ].join('\n')

  return [
    `# ${organizationName} — Security Trust Snapshot`,
    '',
    `Generated by **ProofDesk** on ${generatedAt}.`,
    '',
    '## Readiness Summary',
    `- **ProofGap Readiness Score:** ${analysis.readinessScore}%`,
    `- **Evidence Documents Indexed:** ${evidenceCount}`,
    `- **Security Questionnaires Tracked:** ${questionnaireCount}`,
    `- **Questions Reviewed:** ${analysis.totalQuestions} (${analysis.approvedCount} approved, ${analysis.pendingCount} pending review, ${analysis.missingEvidenceCount} missing evidence)`,
    '',
    '## Domain Evidence Coverage',
    domainLines,
    '',
    '---',
    '_All answers in ProofDesk are strictly grounded in organization-uploaded evidence and require human approval before being marked approved._',
  ].join('\n')
}
