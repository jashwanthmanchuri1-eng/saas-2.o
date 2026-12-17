import {
  Building2,
  Download,
  FileText,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { Alert } from '../../components/ui/Alert'
import { Badge, type BadgeTone } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { buttonVariants } from '../../components/ui/buttonVariants'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../../hooks/useAuth'
import { useOrganization } from '../../hooks/useOrganization'
import { ALLOWED_EVIDENCE_EXTENSIONS } from '../../lib/constants'
import { formatDate, formatFileSize } from '../../lib/utils'
import {
  deleteEvidenceDocument,
  getEvidenceSignedUrl,
  listEvidenceDocuments,
  uploadEvidenceDocument,
  validateEvidenceFile,
} from '../../services/evidenceService'
import type { EvidenceDocument, EvidenceStatus } from '../../types/domain'

const STATUS_TONE: Record<EvidenceStatus, BadgeTone> = {
  uploaded: 'info',
  processing: 'warning',
  ready: 'success',
  failed: 'danger',
}

export function EvidenceLibraryPage() {
  const { user } = useAuth()
  const { activeOrganization } = useOrganization()

  const [listState, setListState] = useState<{
    orgId: string
    documents: EvidenceDocument[]
    error: string | null
  }>({
    orgId: '',
    documents: [],
    error: null,
  })
  const [actionError, setActionError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [title, setTitle] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null)
  const [busyDocId, setBusyDocId] = useState<string | null>(null)

  const activeOrgId = activeOrganization?.id ?? ''

  const refreshDocuments = useCallback(async (orgId: string) => {
    try {
      const data = await listEvidenceDocuments(orgId)
      setListState({ orgId, documents: data, error: null })
    } catch (err) {
      setListState({
        orgId,
        documents: [],
        error:
          err instanceof Error
            ? err.message
            : 'Unable to load evidence documents.',
      })
    }
  }, [])

  useEffect(() => {
    if (!activeOrgId) return

    let cancelled = false
    listEvidenceDocuments(activeOrgId)
      .then((data) => {
        if (!cancelled) {
          setListState({ orgId: activeOrgId, documents: data, error: null })
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setListState({
            orgId: activeOrgId,
            documents: [],
            error:
              err instanceof Error
                ? err.message
                : 'Unable to load evidence documents.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeOrgId])

  const loading = Boolean(activeOrgId && listState.orgId !== activeOrgId)
  const documents = useMemo(
    () => (listState.orgId === activeOrgId ? listState.documents : []),
    [listState.orgId, listState.documents, activeOrgId],
  )
  const error = actionError ?? (listState.orgId === activeOrgId ? listState.error : null)

  const filteredDocuments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return documents
    return documents.filter(
      (doc) =>
        doc.title.toLowerCase().includes(query) ||
        doc.file_name.toLowerCase().includes(query),
    )
  }, [documents, searchQuery])

  const handleFileChange = (file: File | null) => {
    setUploadError(null)
    setUploadSuccess(null)
    if (!file) {
      setSelectedFile(null)
      return
    }
    const validation = validateEvidenceFile(file)
    if (!validation.valid) {
      setUploadError(validation.error)
      setSelectedFile(null)
      return
    }
    setSelectedFile(file)
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ''))
    }
  }

  const handleUpload = async (event: FormEvent) => {
    event.preventDefault()
    if (!activeOrganization || !user) return
    if (!selectedFile) {
      setUploadError('Choose a valid evidence document to upload.')
      return
    }
    if (!title.trim()) {
      setUploadError('Enter a descriptive document title.')
      return
    }

    setUploading(true)
    setUploadError(null)
    setUploadSuccess(null)

    try {
      await uploadEvidenceDocument({
        organizationId: activeOrganization.id,
        userId: user.id,
        title: title.trim(),
        file: selectedFile,
      })
      setTitle('')
      setSelectedFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      setUploadSuccess('Document uploaded to private tenant storage.')
      await refreshDocuments(activeOrganization.id)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const handleDownload = async (doc: EvidenceDocument) => {
    setBusyDocId(doc.id)
    setActionError(null)
    try {
      const signedUrl = await getEvidenceSignedUrl(doc.storage_path, 60)
      window.open(signedUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not open document.',
      )
    } finally {
      setBusyDocId(null)
    }
  }

  const handleDelete = async (doc: EvidenceDocument) => {
    if (!user) return
    setBusyDocId(doc.id)
    setActionError(null)
    try {
      await deleteEvidenceDocument(doc, user.id)
      setListState((prev) => ({
        ...prev,
        documents: prev.documents.filter((item) => item.id !== doc.id),
      }))
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not delete document.',
      )
    } finally {
      setBusyDocId(null)
    }
  }

  if (!activeOrganization) {
    return (
      <div>
        <PageHeader title="Evidence Library" />
        <EmptyState
          icon={Building2}
          title="Select or create an organization"
          description="Evidence documents are stored inside an organization’s private bucket."
          action={
            <Link to="/organizations" className={buttonVariants()}>
              Go to Organizations
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Evidence Library"
        description={`Private security policies, SOC reports, and architecture docs for ${activeOrganization.name}.`}
      />

      {error && (
        <Alert tone="error" className="mb-6">
          {error}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upload Card */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Upload document</CardTitle>
            <CardDescription>
              Max 10 MB · {ALLOWED_EVIDENCE_EXTENSIONS.join(', ')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
              {uploadError && <Alert tone="error">{uploadError}</Alert>}
              {uploadSuccess && <Alert tone="success">{uploadSuccess}</Alert>}

              <div>
                <Label htmlFor="evidence-title">Document title</Label>
                <Input
                  id="evidence-title"
                  placeholder="Information Security Policy 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="evidence-file">Select file</Label>
                <input
                  ref={fileInputRef}
                  id="evidence-file"
                  type="file"
                  accept={ALLOWED_EVIDENCE_EXTENSIONS.join(',')}
                  onChange={(e) =>
                    handleFileChange(e.target.files?.[0] ?? null)
                  }
                  className="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border file:border-slate-200 file:bg-slate-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-100"
                />
                {selectedFile && (
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {selectedFile.name} ({formatFileSize(selectedFile.size)})
                  </p>
                )}
              </div>

              <Button type="submit" loading={uploading} className="w-full">
                <Upload className="h-4 w-4" />
                <span>Upload to private vault</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Document List */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Stored evidence ({documents.length})</CardTitle>
              <CardDescription>
                Accessible only to verified members via short-lived signed URLs.
              </CardDescription>
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input
                type="search"
                placeholder="Search documents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 pl-8 text-xs"
              />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 py-8 text-xs text-slate-500">
                <Spinner />
                <span>Loading evidence library...</span>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <EmptyState
                icon={FileText}
                title={
                  documents.length === 0
                    ? 'No evidence documents uploaded'
                    : 'No matching documents'
                }
                description={
                  documents.length === 0
                    ? 'Upload security policies, architecture overviews, or control documentation so answers can cite real evidence.'
                    : 'Try clearing your search filter.'
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="pb-2 font-medium">Document</th>
                      <th className="pb-2 font-medium">Size</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 font-medium">Added</th>
                      <th className="pb-2 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDocuments.map((doc) => {
                      const isBusy = busyDocId === doc.id
                      return (
                        <tr key={doc.id}>
                          <td className="py-3 pr-3">
                            <p className="font-medium text-slate-900">
                              {doc.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {doc.file_name}
                            </p>
                          </td>
                          <td className="py-3 pr-3 whitespace-nowrap text-slate-600">
                            {formatFileSize(doc.file_size_bytes)}
                          </td>
                          <td className="py-3 pr-3">
                            <Badge tone={STATUS_TONE[doc.status]}>
                              {doc.status}
                            </Badge>
                          </td>
                          <td className="py-3 pr-3 whitespace-nowrap text-slate-500">
                            {formatDate(doc.created_at)}
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleDownload(doc)}
                                aria-label={`Download ${doc.title}`}
                              >
                                <Download className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleDelete(doc)}
                                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                aria-label={`Delete ${doc.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
