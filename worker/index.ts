import { createHmac, timingSafeEqual } from 'node:crypto'

interface WorkerEnv {
  RAZORPAY_KEY_ID?: string
  RAZORPAY_KEY_SECRET?: string
  RAZORPAY_WEBHOOK_SECRET?: string
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  GEMINI_API_KEY?: string
  OPENAI_API_KEY?: string
  GROQ_API_KEY?: string
}

interface AiDraftAnswerBody {
  organization_id?: unknown
  question_text?: unknown
  section_name?: unknown
}

interface SupabaseEvidenceRow {
  id: string
  title: string
  file_name: string
  mime_type: string
  storage_path: string
  description: string | null
}

interface SupabaseApprovedAnswerRow {
  answer_text: string | null
  question_id: string
}

interface AiDraftResultPayload {
  status: 'needs_review' | 'missing_evidence'
  draft_answer: string
  cited_document_ids: string[]
  confidence_score: number
  confidence_label: 'high' | 'medium' | 'low'
  reason: string
}

interface RazorpayWebhookPayload {
  event?: string
  payload?: {
    subscription?: {
      entity?: {
        id?: string
        status?: string
        current_start?: number
        current_end?: number
        notes?: Record<string, string>
      }
    }
    payment?: {
      entity?: {
        id?: string
      }
    }
  }
}

interface CreateOrderBody {
  amount?: unknown
  currency?: unknown
  receipt?: unknown
}

interface VerifyPaymentBody {
  razorpay_order_id?: unknown
  razorpay_payment_id?: unknown
  razorpay_signature?: unknown
}

interface CreateSubscriptionBody {
  plan_id?: unknown
  organization_id?: unknown
  organization_name?: unknown
  customer_email?: unknown
}

interface VerifySubscriptionBody {
  razorpay_payment_id?: unknown
  razorpay_subscription_id?: unknown
  razorpay_signature?: unknown
}

interface RazorpayOrderResponse {
  id: string
  amount: number
  currency: string
}

interface RazorpayPlanItem {
  name: string
  amount: number
  currency: string
  description?: string
}

interface RazorpayPlanEntity {
  id: string
  period: string
  interval: number
  item: RazorpayPlanItem
}

interface RazorpayPlanListResponse {
  items?: RazorpayPlanEntity[]
}

interface RazorpaySubscriptionResponse {
  id: string
  plan_id: string
  status: string
  start_at?: number
}

interface RazorpayErrorResponse {
  error?: {
    code?: string
    description?: string
  }
}

interface SubscriptionPlanConfig {
  id: 'starter' | 'pro'
  name: string
  description: string
  introAmountPaise: number
  recurringAmountPaise: number
  currency: 'INR'
  period: 'monthly'
  interval: 1
}

const SUBSCRIPTION_PLANS: Record<SubscriptionPlanConfig['id'], SubscriptionPlanConfig> = {
  starter: {
    id: 'starter',
    name: 'ProofDesk Starter',
    description:
      'ProofDesk Starter monthly autopay (₹99 first month, then ₹999/month).',
    introAmountPaise: 9900,
    recurringAmountPaise: 99900,
    currency: 'INR',
    period: 'monthly',
    interval: 1,
  },
  pro: {
    id: 'pro',
    name: 'ProofDesk Pro',
    description:
      'ProofDesk Pro monthly autopay (₹99 first month, then ₹2,999/month).',
    introAmountPaise: 9900,
    recurringAmountPaise: 299900,
    currency: 'INR',
    period: 'monthly',
    interval: 1,
  },
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  })
}

async function parseJsonBody<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T
  } catch {
    return null
  }
}

function getRazorpayAuthHeader(env: WorkerEnv): string | null {
  const keyId = env.RAZORPAY_KEY_ID?.trim()
  const keySecret = env.RAZORPAY_KEY_SECRET?.trim()
  if (!keyId || !keySecret) return null
  return `Basic ${btoa(`${keyId}:${keySecret}`)}`
}

function constantTimeMatch(expected: string, received: string): boolean {
  const expectedBytes = Buffer.from(expected, 'utf8')
  const receivedBytes = Buffer.from(received, 'utf8')
  return (
    expectedBytes.length === receivedBytes.length &&
    timingSafeEqual(expectedBytes, receivedBytes)
  )
}

async function getOrCreateRazorpayPlan(
  authHeader: string,
  plan: SubscriptionPlanConfig,
): Promise<{ planId: string } | { error: string; status: number }> {
  let listResponse: Response
  try {
    listResponse = await fetch('https://api.razorpay.com/v1/plans?count=100', {
      method: 'GET',
      headers: {
        Authorization: authHeader,
      },
    })
  } catch {
    return { error: 'Unable to reach Razorpay Plans API.', status: 500 }
  }

  if (listResponse.status === 401 || listResponse.status === 403) {
    return { error: 'Razorpay authentication failed.', status: 401 }
  }

  if (listResponse.ok) {
    const listData = (await listResponse.json()) as RazorpayPlanListResponse
    const existing = (listData.items ?? []).find(
      (item) =>
        item.period === plan.period &&
        item.interval === plan.interval &&
        item.item?.name === plan.name &&
        item.item?.amount === plan.recurringAmountPaise &&
        item.item?.currency === plan.currency,
    )
    if (existing?.id) {
      return { planId: existing.id }
    }
  }

  let createResponse: Response
  try {
    createResponse = await fetch('https://api.razorpay.com/v1/plans', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        period: plan.period,
        interval: plan.interval,
        item: {
          name: plan.name,
          amount: plan.recurringAmountPaise,
          currency: plan.currency,
          description: plan.description,
        },
      }),
    })
  } catch {
    return { error: 'Unable to reach Razorpay Plans API.', status: 500 }
  }

  if (createResponse.status === 401 || createResponse.status === 403) {
    return { error: 'Razorpay authentication failed.', status: 401 }
  }

  if (!createResponse.ok) {
    const errorPayload = (await createResponse
      .json()
      .catch(() => null)) as RazorpayErrorResponse | null
    return {
      error: errorPayload?.error?.description ?? 'Unable to create Razorpay billing plan.',
      status: 500,
    }
  }

  const created = (await createResponse.json()) as RazorpayPlanEntity
  if (!created?.id) {
    return { error: 'Razorpay returned an invalid plan response.', status: 500 }
  }

  return { planId: created.id }
}

async function handleCreateSubscription(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  const authHeader = getRazorpayAuthHeader(env)
  if (!authHeader) {
    return jsonResponse(
      { error: 'Billing credentials are not configured on the server.' },
      401,
    )
  }

  const body = await parseJsonBody<CreateSubscriptionBody>(request)
  if (!body || typeof body !== 'object') {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400)
  }

  const planIdKey =
    typeof body.plan_id === 'string' ? body.plan_id.trim().toLowerCase() : ''

  if (planIdKey !== 'starter' && planIdKey !== 'pro') {
    return jsonResponse(
      { error: 'Please select a valid subscription plan (starter or pro).' },
      400,
    )
  }

  const plan = SUBSCRIPTION_PLANS[planIdKey]
  const resolvedPlan = await getOrCreateRazorpayPlan(authHeader, plan)
  if ('error' in resolvedPlan) {
    return jsonResponse({ error: resolvedPlan.error }, resolvedPlan.status)
  }

  const firstRecurringChargeAt = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60
  const notes: Record<string, string> = {
    plan_id: plan.id,
    intro_amount_paise: String(plan.introAmountPaise),
  }

  if (typeof body.organization_id === 'string' && body.organization_id.trim()) {
    notes.organization_id = body.organization_id.trim().slice(0, 128)
  }
  if (typeof body.organization_name === 'string' && body.organization_name.trim()) {
    notes.organization_name = body.organization_name.trim().slice(0, 128)
  }
  if (typeof body.customer_email === 'string' && body.customer_email.trim()) {
    notes.customer_email = body.customer_email.trim().slice(0, 128)
  }

  let subResponse: Response
  try {
    subResponse = await fetch('https://api.razorpay.com/v1/subscriptions', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        plan_id: resolvedPlan.planId,
        total_count: 120,
        quantity: 1,
        customer_notify: 1,
        start_at: firstRecurringChargeAt,
        addons: [
          {
            item: {
              name: `${plan.name} — First month access (₹99 intro)`,
              amount: plan.introAmountPaise,
              currency: plan.currency,
            },
          },
        ],
        notes,
      }),
    })
  } catch {
    return jsonResponse(
      { error: 'Unable to reach Razorpay Subscriptions API.' },
      500,
    )
  }

  if (subResponse.status === 401 || subResponse.status === 403) {
    return jsonResponse({ error: 'Razorpay authentication failed.' }, 401)
  }

  if (!subResponse.ok) {
    const errorPayload = (await subResponse
      .json()
      .catch(() => null)) as RazorpayErrorResponse | null
    return jsonResponse(
      {
        error:
          errorPayload?.error?.description ??
          'Razorpay subscription creation failed.',
      },
      500,
    )
  }

  const subscription = (await subResponse.json()) as RazorpaySubscriptionResponse
  if (!subscription?.id) {
    return jsonResponse(
      { error: 'Razorpay returned an invalid subscription response.' },
      500,
    )
  }

  return jsonResponse(
    {
      subscription_id: subscription.id,
      plan_id: plan.id,
      plan_name: plan.name,
      intro_amount: plan.introAmountPaise,
      recurring_amount: plan.recurringAmountPaise,
      currency: plan.currency,
      next_charge_at: subscription.start_at ?? firstRecurringChargeAt,
    },
    200,
  )
}

async function handleVerifySubscription(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  const keySecret = env.RAZORPAY_KEY_SECRET?.trim()
  if (!keySecret) {
    return jsonResponse(
      { verified: false, error: 'Billing secret is not configured on the server.' },
      401,
    )
  }

  const body = await parseJsonBody<VerifySubscriptionBody>(request)
  if (!body || typeof body !== 'object') {
    return jsonResponse(
      { verified: false, error: 'Invalid JSON request body.' },
      400,
    )
  }

  const paymentId =
    typeof body.razorpay_payment_id === 'string'
      ? body.razorpay_payment_id.trim()
      : ''
  const subscriptionId =
    typeof body.razorpay_subscription_id === 'string'
      ? body.razorpay_subscription_id.trim()
      : ''
  const signature =
    typeof body.razorpay_signature === 'string'
      ? body.razorpay_signature.trim()
      : ''

  if (!paymentId || !subscriptionId || !signature) {
    return jsonResponse(
      {
        verified: false,
        error:
          'razorpay_payment_id, razorpay_subscription_id, and razorpay_signature are required.',
      },
      400,
    )
  }

  const expectedSignature = createHmac('sha256', keySecret)
    .update(`${paymentId}|${subscriptionId}`)
    .digest('hex')

  if (!constantTimeMatch(expectedSignature, signature)) {
    return jsonResponse(
      { verified: false, error: 'Subscription signature verification failed.' },
      400,
    )
  }

  return jsonResponse(
    {
      verified: true,
      payment_id: paymentId,
      subscription_id: subscriptionId,
    },
    200,
  )
}

async function handleCreateOrder(request: Request, env: WorkerEnv): Promise<Response> {
  const authHeader = getRazorpayAuthHeader(env)
  if (!authHeader) {
    return jsonResponse(
      { error: 'Razorpay credentials are not configured on the server.' },
      401,
    )
  }

  const body = await parseJsonBody<CreateOrderBody>(request)
  if (!body || typeof body !== 'object') {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400)
  }

  const amount =
    typeof body.amount === 'number' && Number.isInteger(body.amount)
      ? body.amount
      : Number.NaN

  if (!Number.isFinite(amount) || amount < 100) {
    return jsonResponse(
      { error: 'Amount must be an integer of at least 100 paise.' },
      400,
    )
  }

  const rawCurrency =
    typeof body.currency === 'string' && body.currency.trim().length > 0
      ? body.currency.trim().toUpperCase()
      : 'INR'

  if (!/^[A-Z]{3}$/.test(rawCurrency)) {
    return jsonResponse({ error: 'Currency must be a valid 3-letter ISO code.' }, 400)
  }

  const rawReceipt =
    typeof body.receipt === 'string' && body.receipt.trim().length > 0
      ? body.receipt.trim().slice(0, 40)
      : `proofdesk_${Date.now()}`

  let razorpayResponse: Response
  try {
    razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount,
        currency: rawCurrency,
        receipt: rawReceipt,
      }),
    })
  } catch {
    return jsonResponse({ error: 'Unable to reach Razorpay order API.' }, 500)
  }

  if (razorpayResponse.status === 401 || razorpayResponse.status === 403) {
    return jsonResponse({ error: 'Razorpay authentication failed.' }, 401)
  }

  if (!razorpayResponse.ok) {
    const errorPayload = (await razorpayResponse
      .json()
      .catch(() => null)) as RazorpayErrorResponse | null
    const message =
      errorPayload?.error?.description ?? 'Razorpay order creation failed.'
    return jsonResponse({ error: message }, 500)
  }

  const order = (await razorpayResponse.json()) as RazorpayOrderResponse
  if (!order?.id) {
    return jsonResponse({ error: 'Razorpay returned an invalid order response.' }, 500)
  }

  return jsonResponse(
    {
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    },
    200,
  )
}

async function handleVerifyPayment(request: Request, env: WorkerEnv): Promise<Response> {
  const keySecret = env.RAZORPAY_KEY_SECRET?.trim()
  if (!keySecret) {
    return jsonResponse(
      { verified: false, error: 'Razorpay secret is not configured on the server.' },
      401,
    )
  }

  const body = await parseJsonBody<VerifyPaymentBody>(request)
  if (!body || typeof body !== 'object') {
    return jsonResponse(
      { verified: false, error: 'Invalid JSON request body.' },
      400,
    )
  }

  const orderId =
    typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : ''
  const paymentId =
    typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : ''
  const signature =
    typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : ''

  if (!orderId || !paymentId || !signature) {
    return jsonResponse(
      {
        verified: false,
        error:
          'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.',
      },
      400,
    )
  }

  const expectedSignature = createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')

  if (!constantTimeMatch(expectedSignature, signature)) {
    return jsonResponse(
      { verified: false, error: 'Payment signature verification failed.' },
      400,
    )
  }

  return jsonResponse(
    {
      verified: true,
      order_id: orderId,
      payment_id: paymentId,
    },
    200,
  )
}

async function syncSubscriptionToSupabase(
  env: WorkerEnv,
  params: {
    organizationId: string
    planId: 'starter' | 'pro'
    status: string
    razorpaySubscriptionId: string
    razorpayPaymentId?: string
    currentPeriodStart?: number
    currentPeriodEnd?: number
    eventType: string
  },
): Promise<boolean> {
  const supabaseUrl = env.SUPABASE_URL?.trim().replace(/\/+$/, '')
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!supabaseUrl || !serviceKey) {
    return false
  }

  const plan = SUBSCRIPTION_PLANS[params.planId]
  const row = {
    organization_id: params.organizationId,
    plan_id: params.planId,
    status: params.status,
    razorpay_subscription_id: params.razorpaySubscriptionId,
    razorpay_payment_id: params.razorpayPaymentId ?? null,
    intro_amount_paise: plan.introAmountPaise,
    recurring_amount_paise: plan.recurringAmountPaise,
    currency: plan.currency,
    current_period_start: params.currentPeriodStart
      ? new Date(params.currentPeriodStart * 1000).toISOString()
      : null,
    current_period_end: params.currentPeriodEnd
      ? new Date(params.currentPeriodEnd * 1000).toISOString()
      : null,
    last_event_type: params.eventType,
    updated_at: new Date().toISOString(),
  }

  const response = await fetch(
    `${supabaseUrl}/rest/v1/organization_subscriptions?on_conflict=razorpay_subscription_id`,
    {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(row),
    },
  )

  return response.ok
}

async function handleRazorpayWebhook(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  const webhookSecret = env.RAZORPAY_WEBHOOK_SECRET?.trim()
  if (!webhookSecret) {
    return jsonResponse(
      { error: 'Webhook secret is not configured on the server.' },
      501,
    )
  }

  const receivedSignature = request.headers.get('x-razorpay-signature')?.trim() ?? ''
  if (!receivedSignature) {
    return jsonResponse({ error: 'Missing x-razorpay-signature header.' }, 400)
  }

  const rawBody = await request.text()
  const expectedSignature = createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex')

  if (!constantTimeMatch(expectedSignature, receivedSignature)) {
    return jsonResponse({ error: 'Invalid webhook signature.' }, 400)
  }

  let eventBody: RazorpayWebhookPayload
  try {
    eventBody = JSON.parse(rawBody) as RazorpayWebhookPayload
  } catch {
    return jsonResponse({ error: 'Invalid webhook JSON payload.' }, 400)
  }

  const eventType = eventBody.event ?? ''
  const subscription = eventBody.payload?.subscription?.entity
  const paymentId = eventBody.payload?.payment?.entity?.id

  const allowedStatuses = new Set([
    'created',
    'authenticated',
    'active',
    'pending',
    'halted',
    'cancelled',
    'completed',
    'expired',
  ])

  let synced = false
  if (
    eventType.startsWith('subscription.') &&
    subscription?.id &&
    subscription.notes?.organization_id
  ) {
    const rawPlan = subscription.notes.plan_id?.toLowerCase()
    const planId: 'starter' | 'pro' = rawPlan === 'pro' ? 'pro' : 'starter'
    const normalizedStatus =
      subscription.status && allowedStatuses.has(subscription.status)
        ? subscription.status
        : 'pending'

    synced = await syncSubscriptionToSupabase(env, {
      organizationId: subscription.notes.organization_id,
      planId,
      status: normalizedStatus,
      razorpaySubscriptionId: subscription.id,
      razorpayPaymentId: paymentId,
      currentPeriodStart: subscription.current_start,
      currentPeriodEnd: subscription.current_end,
      eventType,
    })
  }

  return jsonResponse({ received: true, event: eventType, synced }, 200)
}

function extractStorageTextSnippet(rawText: string, maxChars = 2500): string {
  const cleaned = rawText.replace(/\s+/g, ' ').trim()
  return cleaned.length > maxChars ? `${cleaned.slice(0, maxChars)}...` : cleaned
}

async function fetchOrganizationEvidenceContext(
  supabaseUrl: string,
  serviceKey: string,
  organizationId: string,
): Promise<{
  evidenceItems: Array<{
    id: string
    title: string
    file_name: string
    description: string | null
    excerpt: string | null
  }>
  approvedSnippets: string[]
}> {
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  }

  const [docsRes, answersRes] = await Promise.all([
    fetch(
      `${supabaseUrl}/rest/v1/evidence_documents?select=id,title,file_name,mime_type,storage_path,description&organization_id=eq.${encodeURIComponent(organizationId)}&order=created_at.desc&limit=12`,
      { headers },
    ),
    fetch(
      `${supabaseUrl}/rest/v1/questionnaire_answers?select=question_id,answer_text&organization_id=eq.${encodeURIComponent(organizationId)}&approval_status=eq.approved&limit=15`,
      { headers },
    ),
  ])

  const docs = docsRes.ok
    ? ((await docsRes.json()) as SupabaseEvidenceRow[])
    : []
  const answers = answersRes.ok
    ? ((await answersRes.json()) as SupabaseApprovedAnswerRow[])
    : []

  const textMimeTypes = new Set([
    'text/plain',
    'text/markdown',
    'text/csv',
    'application/json',
  ])

  const evidenceItems = await Promise.all(
    docs.map(async (doc, idx) => {
      let excerpt: string | null = null
      const isTextLike =
        textMimeTypes.has(doc.mime_type) ||
        /\.(txt|md|csv|json)$/i.test(doc.file_name)

      if (isTextLike && idx < 6 && doc.storage_path) {
        try {
          const encodedPath = doc.storage_path
            .split('/')
            .map((part) => encodeURIComponent(part))
            .join('/')
          const storageRes = await fetch(
            `${supabaseUrl}/storage/v1/object/evidence/${encodedPath}`,
            { headers },
          )
          if (storageRes.ok) {
            const text = await storageRes.text()
            excerpt = extractStorageTextSnippet(text)
          }
        } catch {
          // Ignore individual unreadable storage file; metadata still remains available.
        }
      }

      return {
        id: doc.id,
        title: doc.title,
        file_name: doc.file_name,
        description: doc.description,
        excerpt,
      }
    }),
  )

  const approvedSnippets = answers
    .map((a) => a.answer_text?.trim())
    .filter((text): text is string => Boolean(text && text.length > 0))
    .slice(0, 10)

  return { evidenceItems, approvedSnippets }
}

function parseAiJsonResult(
  rawText: string,
  validDocIds: Set<string>,
): AiDraftResultPayload {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()

  const parsed = JSON.parse(cleaned) as Partial<AiDraftResultPayload>
  const status: 'needs_review' | 'missing_evidence' =
    parsed.status === 'needs_review' &&
    typeof parsed.draft_answer === 'string' &&
    parsed.draft_answer.trim().length > 0
      ? 'needs_review'
      : 'missing_evidence'

  const cited = Array.isArray(parsed.cited_document_ids)
    ? parsed.cited_document_ids.filter(
        (id): id is string => typeof id === 'string' && validDocIds.has(id),
      )
    : []

  const rawConfidence =
    typeof parsed.confidence_score === 'number' &&
    Number.isFinite(parsed.confidence_score)
      ? Math.round(Math.max(0, Math.min(100, parsed.confidence_score)))
      : status === 'needs_review'
        ? cited.length >= 2
          ? 88
          : cited.length === 1
            ? 74
            : 58
        : 0

  const confidence_score =
    status === 'missing_evidence'
      ? Math.min(rawConfidence, 25)
      : cited.length === 0
        ? Math.min(rawConfidence, 65)
        : rawConfidence

  const confidence_label: 'high' | 'medium' | 'low' =
    confidence_score >= 80 ? 'high' : confidence_score >= 55 ? 'medium' : 'low'

  return {
    status,
    draft_answer:
      status === 'needs_review' ? (parsed.draft_answer ?? '').trim() : '',
    cited_document_ids: status === 'needs_review' ? cited : [],
    confidence_score,
    confidence_label,
    reason:
      typeof parsed.reason === 'string' && parsed.reason.trim().length > 0
        ? parsed.reason.trim()
        : status === 'needs_review'
          ? 'Draft generated from organization evidence and marked Pending Review.'
          : 'Available organization evidence does not verify this question.',
  }
}

async function handleAiDraftAnswer(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  const supabaseUrl = env.SUPABASE_URL?.trim().replace(/\/+$/, '')
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!supabaseUrl || !serviceKey) {
    return jsonResponse(
      { error: 'Supabase server credentials are not configured on this Worker.' },
      500,
    )
  }

  const groqKey = env.GROQ_API_KEY?.trim()
  const geminiKey = env.GEMINI_API_KEY?.trim()
  const openaiKey = env.OPENAI_API_KEY?.trim()
  if (!groqKey && !geminiKey && !openaiKey) {
    return jsonResponse(
      {
        error:
          'Server AI key is not configured yet. Add GROQ_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY in Worker secrets.',
      },
      503,
    )
  }

  const authHeader = request.headers.get('Authorization')?.trim() ?? ''
  const token = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : ''
  if (!token) {
    return jsonResponse({ error: 'Authentication token is required.' }, 401)
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${token}`,
    },
  })
  if (!userRes.ok) {
    return jsonResponse({ error: 'Invalid or expired user session.' }, 401)
  }
  const authUser = (await userRes.json()) as { id?: string }
  if (!authUser?.id) {
    return jsonResponse({ error: 'Unable to verify authenticated user.' }, 401)
  }

  const body = await parseJsonBody<AiDraftAnswerBody>(request)
  const organizationId =
    typeof body?.organization_id === 'string' ? body.organization_id.trim() : ''
  const questionText =
    typeof body?.question_text === 'string' ? body.question_text.trim() : ''
  const sectionName =
    typeof body?.section_name === 'string' ? body.section_name.trim() : ''

  if (!organizationId || !questionText) {
    return jsonResponse(
      { error: 'organization_id and question_text are required.' },
      400,
    )
  }

  // Enforce organization membership server-side; never trust client org claims.
  const memberRes = await fetch(
    `${supabaseUrl}/rest/v1/organization_members?select=role&organization_id=eq.${encodeURIComponent(organizationId)}&user_id=eq.${encodeURIComponent(authUser.id)}&limit=1`,
    {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    },
  )
  if (!memberRes.ok) {
    return jsonResponse(
      { error: 'Unable to verify organization membership.' },
      500,
    )
  }
  const memberships = (await memberRes.json()) as Array<{ role: string }>
  if (!memberships || memberships.length === 0) {
    return jsonResponse(
      { error: 'You do not have access to this organization.' },
      403,
    )
  }

  const { evidenceItems, approvedSnippets } =
    await fetchOrganizationEvidenceContext(supabaseUrl, serviceKey, organizationId)

  if (evidenceItems.length === 0 && approvedSnippets.length === 0) {
    return jsonResponse(
      {
        status: 'missing_evidence',
        draft_answer: '',
        cited_document_ids: [],
        confidence_score: 0,
        confidence_label: 'low',
        reason:
          'No evidence documents or approved answers exist for this organization yet. Upload supporting security evidence first.',
      } satisfies AiDraftResultPayload,
      200,
    )
  }

  const validDocIds = new Set(evidenceItems.map((d) => d.id))
  const systemPrompt = [
    'You are ProofDesk, a strict B2B security questionnaire assistant.',
    'RULES:',
    '1. Answer ONLY using facts explicitly supported by the organization evidence items and approved prior answers provided below.',
    '2. NEVER invent technical controls, compliance certifications (SOC 2, ISO 27001, HIPAA, GDPR), SLAs, or policies not explicitly present in the provided context.',
    '3. If the provided context does not clearly support an answer, return status="missing_evidence", draft_answer="", cited_document_ids=[], confidence_score=0, and explain in reason what document or proof is missing.',
    '4. If supported, return status="needs_review" (never approved), a concise professional draft_answer, cited_document_ids containing ONLY exact matching document IDs used, confidence_score (integer 0-100 reflecting how directly the evidence supports the answer), and a brief reason.',
    '5. Respond ONLY with valid JSON matching {"status":"needs_review"|"missing_evidence","draft_answer":string,"cited_document_ids":string[],"confidence_score":number,"reason":string}.',
  ].join('\n')

  const userPrompt = JSON.stringify({
    question: questionText,
    section: sectionName || null,
    evidence_documents: evidenceItems,
    approved_prior_answers: approvedSnippets,
  })

  let rawModelText = ''
  let lastProviderError: string | null = null

  const callGemini = async (apiKey: string): Promise<string | null> => {
    try {
      const geminiRes = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
        },
      )
      if (!geminiRes.ok) {
        lastProviderError = `Gemini AI request failed (${geminiRes.status}).`
        return null
      }
      const geminiData = (await geminiRes.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> }
        }>
      }
      const text = geminiData.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
      if (!text.trim()) {
        lastProviderError = 'Gemini AI returned an empty response.'
        return null
      }
      return text
    } catch {
      lastProviderError = 'Unable to reach Gemini AI.'
      return null
    }
  }

  const callOpenAiCompatible = async (
    endpoint: string,
    apiKey: string,
    model: string,
    providerLabel: string,
  ): Promise<string | null> => {
    try {
      const chatRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      })
      if (!chatRes.ok) {
        lastProviderError = `${providerLabel} AI request failed (${chatRes.status}).`
        return null
      }
      const chatData = (await chatRes.json()) as {
        choices?: Array<{ message?: { content?: string } }>
      }
      const text = chatData.choices?.[0]?.message?.content ?? ''
      if (!text.trim()) {
        lastProviderError = `${providerLabel} AI returned an empty response.`
        return null
      }
      return text
    } catch {
      lastProviderError = `Unable to reach ${providerLabel} AI.`
      return null
    }
  }

  if (geminiKey) {
    rawModelText = (await callGemini(geminiKey)) ?? ''
  }
  if (!rawModelText && groqKey) {
    rawModelText =
      (await callOpenAiCompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        groqKey,
        'llama-3.3-70b-versatile',
        'Groq',
      )) ?? ''
  }
  if (!rawModelText && openaiKey) {
    rawModelText =
      (await callOpenAiCompatible(
        'https://api.openai.com/v1/chat/completions',
        openaiKey,
        'gpt-4o-mini',
        'OpenAI',
      )) ?? ''
  }

  if (!rawModelText) {
    return jsonResponse(
      { error: lastProviderError ?? 'Unable to reach server AI provider.' },
      502,
    )
  }

  try {
    const result = parseAiJsonResult(rawModelText, validDocIds)
    return jsonResponse(result, 200)
  } catch {
    return jsonResponse(
      { error: 'Server AI returned an invalid response format.' },
      502,
    )
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url)

    if (
      url.hostname === 'www.khronax.online' &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      !url.pathname.startsWith('/api/')
    ) {
      url.hostname = 'khronax.online'
      return Response.redirect(url.toString(), 301)
    }

    if (url.pathname === '/api/ai/draft-answer') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handleAiDraftAnswer(request, env)
    }

    if (url.pathname === '/api/webhooks/razorpay') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handleRazorpayWebhook(request, env)
    }

    if (url.pathname === '/api/create-subscription') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handleCreateSubscription(request, env)
    }

    if (url.pathname === '/api/verify-subscription') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handleVerifySubscription(request, env)
    }

    if (url.pathname === '/api/create-order') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handleCreateOrder(request, env)
    }

    if (url.pathname === '/api/verify-payment') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handleVerifyPayment(request, env)
    }

    return jsonResponse({ error: 'Not found.' }, 404)
  },
}
