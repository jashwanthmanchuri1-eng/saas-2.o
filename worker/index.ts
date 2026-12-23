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
  created_at?: number
  payload?: {
    subscription?: {
      entity?: {
        id?: string
        plan_id?: string
        status?: string
        current_start?: number
        current_end?: number
        ended_at?: number
        notes?: Record<string, string>
      }
    }
    payment?: {
      entity?: {
        id?: string
        amount?: number
        currency?: string
        status?: string
        description?: string
        created_at?: number
      }
    }
    invoice?: {
      entity?: {
        id?: string
        subscription_id?: string
        payment_id?: string
        amount_paid?: number
        amount?: number
        currency?: string
        status?: string
        short_url?: string
        paid_at?: number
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
  organization_id?: unknown
  razorpay_payment_id?: unknown
  razorpay_subscription_id?: unknown
  razorpay_signature?: unknown
}

interface SubscriptionActionBody {
  organization_id?: unknown
  plan_id?: unknown
  cancel_at_cycle_end?: unknown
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

type PaidPlanId = 'starter' | 'pro' | 'business'
type PlanId = 'free' | PaidPlanId

interface SubscriptionPlanConfig {
  id: PaidPlanId
  name: string
  description: string
  introAmountPaise: number
  recurringAmountPaise: number
  aiMonthlyLimit: number | null
  currency: 'INR'
  period: 'monthly'
  interval: 1
}

const AI_MONTHLY_LIMITS: Record<PlanId, number | null> = {
  free: 15,
  starter: 250,
  pro: 250,
  business: null,
}

const SUBSCRIPTION_PLANS: Record<PaidPlanId, SubscriptionPlanConfig> = {
  starter: {
    id: 'starter',
    name: 'ProofDesk Pro',
    description:
      'ProofDesk Pro monthly autopay (₹99 first month, then ₹999/month).',
    introAmountPaise: 9900,
    recurringAmountPaise: 99900,
    aiMonthlyLimit: 250,
    currency: 'INR',
    period: 'monthly',
    interval: 1,
  },
  pro: {
    id: 'pro',
    name: 'ProofDesk Pro',
    description:
      'ProofDesk Pro monthly autopay (₹99 first month, then ₹999/month).',
    introAmountPaise: 9900,
    recurringAmountPaise: 99900,
    aiMonthlyLimit: 250,
    currency: 'INR',
    period: 'monthly',
    interval: 1,
  },
  business: {
    id: 'business',
    name: 'ProofDesk Business',
    description:
      'ProofDesk Business monthly autopay (₹99 first month, then ₹2,999/month).',
    introAmountPaise: 9900,
    recurringAmountPaise: 299900,
    aiMonthlyLimit: null,
    currency: 'INR',
    period: 'monthly',
    interval: 1,
  },
}

const ENTITLED_SUBSCRIPTION_STATUSES = new Set(['active', 'authenticated'])

function normalizePlanId(raw: unknown): PlanId {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
  if (value === 'business') return 'business'
  if (value === 'pro') return 'pro'
  if (value === 'starter') return 'starter'
  return 'free'
}

function getSupabaseServerConfig(
  env: WorkerEnv,
): { supabaseUrl: string; serviceKey: string } | null {
  const supabaseUrl = env.SUPABASE_URL?.trim().replace(/\/+$/, '')
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!supabaseUrl || !serviceKey) return null
  return { supabaseUrl, serviceKey }
}

async function authenticateUser(
  request: Request,
  env: WorkerEnv,
): Promise<{ userId: string; email?: string } | { error: string; status: number }> {
  const cfg = getSupabaseServerConfig(env)
  if (!cfg) {
    return {
      error: 'Supabase server credentials are not configured on this Worker.',
      status: 500,
    }
  }

  const authHeader = request.headers.get('Authorization')?.trim() ?? ''
  const token = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : ''
  if (!token) {
    return { error: 'Authentication token is required.', status: 401 }
  }

  const userRes = await fetch(`${cfg.supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${token}`,
    },
  })
  if (!userRes.ok) {
    return { error: 'Invalid or expired user session.', status: 401 }
  }

  const authUser = (await userRes.json()) as { id?: string; email?: string }
  if (!authUser?.id) {
    return { error: 'Unable to verify authenticated user.', status: 401 }
  }

  return { userId: authUser.id, email: authUser.email }
}

async function authenticateOrganizationMember(
  request: Request,
  env: WorkerEnv,
  organizationId: string,
  requireOwner = false,
): Promise<
  { userId: string; email?: string; role: string } | { error: string; status: number }
> {
  const cfg = getSupabaseServerConfig(env)
  if (!cfg) {
    return {
      error: 'Supabase server credentials are not configured on this Worker.',
      status: 500,
    }
  }

  const userResult = await authenticateUser(request, env)
  if ('error' in userResult) {
    return userResult
  }

  if (!organizationId) {
    return { error: 'organization_id is required.', status: 400 }
  }

  const memberRes = await fetch(
    `${cfg.supabaseUrl}/rest/v1/organization_members?select=role&organization_id=eq.${encodeURIComponent(organizationId)}&user_id=eq.${encodeURIComponent(userResult.userId)}&limit=1`,
    {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
    },
  )
  if (!memberRes.ok) {
    return { error: 'Unable to verify organization membership.', status: 500 }
  }

  const memberships = (await memberRes.json()) as Array<{ role: string }>
  if (!memberships || memberships.length === 0) {
    return { error: 'You do not have access to this organization.', status: 403 }
  }

  const role = memberships[0].role
  if (requireOwner && role !== 'owner') {
    return {
      error: 'Only organization owners can manage billing and subscriptions.',
      status: 403,
    }
  }

  return { userId: userResult.userId, email: userResult.email, role }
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

  const organizationId =
    typeof body.organization_id === 'string' ? body.organization_id.trim() : ''
  const authCheck = await authenticateOrganizationMember(
    request,
    env,
    organizationId,
    true,
  )
  if ('error' in authCheck) {
    return jsonResponse({ error: authCheck.error }, authCheck.status)
  }

  const planIdKey =
    typeof body.plan_id === 'string' ? body.plan_id.trim().toLowerCase() : ''

  if (
    planIdKey !== 'starter' &&
    planIdKey !== 'pro' &&
    planIdKey !== 'business'
  ) {
    return jsonResponse(
      { error: 'Please select a valid paid plan (pro or business).' },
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
    organization_id: organizationId.slice(0, 128),
    user_id: authCheck.userId.slice(0, 128),
  }

  if (typeof body.organization_name === 'string' && body.organization_name.trim()) {
    notes.organization_name = body.organization_name.trim().slice(0, 128)
  }
  if (authCheck.email) {
    notes.customer_email = authCheck.email.slice(0, 128)
  } else if (
    typeof body.customer_email === 'string' &&
    body.customer_email.trim()
  ) {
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
  const authHeader = getRazorpayAuthHeader(env)
  if (!keySecret || !authHeader) {
    return jsonResponse(
      { verified: false, error: 'Billing credentials are not configured on the server.' },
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

  const organizationId =
    typeof body.organization_id === 'string' ? body.organization_id.trim() : ''
  const authCheck = await authenticateOrganizationMember(
    request,
    env,
    organizationId,
    true,
  )
  if ('error' in authCheck) {
    return jsonResponse({ verified: false, error: authCheck.error }, authCheck.status)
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

  // Verify subscription ownership directly with Razorpay API before persisting.
  const subRes = await fetch(
    `https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
    {
      headers: { Authorization: authHeader },
    },
  )
  if (!subRes.ok) {
    return jsonResponse(
      { verified: false, error: 'Unable to verify subscription record with Razorpay.' },
      502,
    )
  }
  const rzpSub = (await subRes.json()) as {
    id?: string
    status?: string
    current_start?: number
    current_end?: number
    notes?: Record<string, string>
  }
  if (rzpSub.notes?.organization_id !== organizationId) {
    return jsonResponse(
      { verified: false, error: 'Subscription ownership mismatch.' },
      403,
    )
  }

  const rawPlan = rzpSub.notes?.plan_id?.toLowerCase()
  const planId: PaidPlanId =
    rawPlan === 'business' ? 'business' : rawPlan === 'starter' ? 'starter' : 'pro'
  const normalizedStatus =
    rzpSub.status &&
    new Set([
      'created',
      'authenticated',
      'active',
      'pending',
      'paused',
      'halted',
      'cancelled',
      'completed',
      'expired',
    ]).has(rzpSub.status)
      ? rzpSub.status
      : 'authenticated'

  await syncSubscriptionToSupabase(env, {
    organizationId,
    planId,
    status: normalizedStatus,
    razorpaySubscriptionId: subscriptionId,
    razorpayPaymentId: paymentId,
    currentPeriodStart: rzpSub.current_start,
    currentPeriodEnd: rzpSub.current_end,
    eventType: 'checkout.verified',
  })

  await recordBillingInvoice(env, {
    organizationId,
    razorpaySubscriptionId: subscriptionId,
    razorpayPaymentId: paymentId,
    planId,
    amountPaise: SUBSCRIPTION_PLANS[planId].introAmountPaise,
    currency: SUBSCRIPTION_PLANS[planId].currency,
    status: 'paid',
    description: `${SUBSCRIPTION_PLANS[planId].name} — Intro subscription authorization`,
    paidAt: new Date().toISOString(),
  })

  return jsonResponse(
    {
      verified: true,
      payment_id: paymentId,
      subscription_id: subscriptionId,
      plan_id: planId,
      status: normalizedStatus,
    },
    200,
  )
}

async function handleCreateOrder(request: Request, env: WorkerEnv): Promise<Response> {
  const userCheck = await authenticateUser(request, env)
  if ('error' in userCheck) {
    return jsonResponse({ error: userCheck.error }, userCheck.status)
  }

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
  const userCheck = await authenticateUser(request, env)
  if ('error' in userCheck) {
    return jsonResponse({ verified: false, error: userCheck.error }, userCheck.status)
  }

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
    planId: PaidPlanId
    status: string
    razorpaySubscriptionId: string
    razorpayPaymentId?: string
    currentPeriodStart?: number
    currentPeriodEnd?: number
    cancelAtCycleEnd?: boolean
    eventType: string
    eventCreatedAt?: number
  },
): Promise<boolean> {
  const cfg = getSupabaseServerConfig(env)
  if (!cfg) {
    return false
  }

  if (typeof params.eventCreatedAt === 'number') {
    const existingRes = await fetch(
      `${cfg.supabaseUrl}/rest/v1/organization_subscriptions?select=last_event_created_at&razorpay_subscription_id=eq.${encodeURIComponent(params.razorpaySubscriptionId)}&limit=1`,
      {
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
        },
      },
    )
    if (existingRes.ok) {
      const rows = (await existingRes.json()) as Array<{
        last_event_created_at?: number | null
      }>
      const prevTs = rows[0]?.last_event_created_at
      if (typeof prevTs === 'number' && params.eventCreatedAt < prevTs) {
        return true
      }
    }
  }

  const plan = SUBSCRIPTION_PLANS[params.planId]
  const nowIso = new Date().toISOString()
  const row: Record<string, unknown> = {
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
    updated_at: nowIso,
  }

  if (typeof params.cancelAtCycleEnd === 'boolean') {
    row.cancel_at_cycle_end = params.cancelAtCycleEnd
  }
  if (params.status === 'cancelled') {
    row.cancelled_at = nowIso
  }
  if (params.status === 'paused') {
    row.paused_at = nowIso
  } else if (params.status === 'active') {
    row.paused_at = null
  }
  if (typeof params.eventCreatedAt === 'number') {
    row.last_event_created_at = params.eventCreatedAt
  }

  const response = await fetch(
    `${cfg.supabaseUrl}/rest/v1/organization_subscriptions?on_conflict=razorpay_subscription_id`,
    {
      method: 'POST',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(row),
    },
  )

  return response.ok
}

async function recordBillingInvoice(
  env: WorkerEnv,
  params: {
    organizationId: string
    razorpaySubscriptionId?: string
    razorpayPaymentId?: string
    razorpayInvoiceId?: string
    planId: PlanId
    amountPaise: number
    currency: string
    status: 'paid' | 'failed' | 'issued' | 'refunded'
    description: string
    invoiceUrl?: string
    paidAt?: string
  },
): Promise<void> {
  const cfg = getSupabaseServerConfig(env)
  if (!cfg) return

  const conflictCol = params.razorpayInvoiceId
    ? 'razorpay_invoice_id'
    : params.razorpayPaymentId
      ? 'razorpay_payment_id'
      : ''

  const url = conflictCol
    ? `${cfg.supabaseUrl}/rest/v1/billing_invoices?on_conflict=${conflictCol}`
    : `${cfg.supabaseUrl}/rest/v1/billing_invoices`

  await fetch(url, {
    method: 'POST',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: conflictCol
        ? 'resolution=merge-duplicates,return=minimal'
        : 'return=minimal',
    },
    body: JSON.stringify({
      organization_id: params.organizationId,
      razorpay_subscription_id: params.razorpaySubscriptionId ?? null,
      razorpay_payment_id: params.razorpayPaymentId ?? null,
      razorpay_invoice_id: params.razorpayInvoiceId ?? null,
      plan_id: params.planId,
      amount_paise: params.amountPaise,
      currency: params.currency || 'INR',
      status: params.status,
      description: params.description,
      invoice_url: params.invoiceUrl ?? null,
      paid_at: params.paidAt ?? null,
    }),
  }).catch(() => undefined)
}

async function claimWebhookEventId(
  env: WorkerEnv,
  eventId: string,
  eventType: string,
  subscriptionId?: string,
): Promise<'claimed' | 'duplicate'> {
  const cfg = getSupabaseServerConfig(env)
  if (!cfg || !eventId) return 'claimed'

  const existingRes = await fetch(
    `${cfg.supabaseUrl}/rest/v1/razorpay_webhook_events?select=event_id&event_id=eq.${encodeURIComponent(eventId)}&limit=1`,
    {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
    },
  )
  if (existingRes.ok) {
    const rows = (await existingRes.json()) as Array<{ event_id: string }>
    if (rows.length > 0) return 'duplicate'
  }

  const insertRes = await fetch(
    `${cfg.supabaseUrl}/rest/v1/razorpay_webhook_events`,
    {
      method: 'POST',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        event_id: eventId,
        event_type: eventType,
        razorpay_subscription_id: subscriptionId ?? null,
      }),
    },
  )

  if (insertRes.status === 409) {
    return 'duplicate'
  }

  return 'claimed'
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
  const payment = eventBody.payload?.payment?.entity
  const invoice = eventBody.payload?.invoice?.entity
  const eventId =
    request.headers.get('x-razorpay-event-id')?.trim() ||
    `${eventType}:${subscription?.id ?? invoice?.id ?? payment?.id ?? 'none'}:${eventBody.created_at ?? 0}`

  const claimState = await claimWebhookEventId(
    env,
    eventId,
    eventType,
    subscription?.id ?? invoice?.subscription_id,
  )
  if (claimState === 'duplicate') {
    return jsonResponse(
      { received: true, duplicate: true, event: eventType, synced: false },
      200,
    )
  }

  const allowedStatuses = new Set([
    'created',
    'authenticated',
    'active',
    'pending',
    'paused',
    'halted',
    'cancelled',
    'completed',
    'expired',
  ])

  const eventToStatus: Record<string, string> = {
    'subscription.authenticated': 'authenticated',
    'subscription.activated': 'active',
    'subscription.charged': 'active',
    'subscription.resumed': 'active',
    'subscription.paused': 'paused',
    'subscription.pending': 'pending',
    'subscription.halted': 'halted',
    'subscription.cancelled': 'cancelled',
    'subscription.completed': 'completed',
    'subscription.expired': 'expired',
  }

  let synced = false
  if (
    eventType.startsWith('subscription.') &&
    subscription?.id &&
    subscription.notes?.organization_id
  ) {
    const rawPlan = subscription.notes.plan_id?.toLowerCase()
    const planId: PaidPlanId =
      rawPlan === 'business'
        ? 'business'
        : rawPlan === 'starter'
          ? 'starter'
          : 'pro'
    const mappedStatus = eventToStatus[eventType] ?? subscription.status
    const normalizedStatus =
      mappedStatus && allowedStatuses.has(mappedStatus)
        ? mappedStatus
        : 'pending'

    synced = await syncSubscriptionToSupabase(env, {
      organizationId: subscription.notes.organization_id,
      planId,
      status: normalizedStatus,
      razorpaySubscriptionId: subscription.id,
      razorpayPaymentId: payment?.id,
      currentPeriodStart: subscription.current_start,
      currentPeriodEnd: subscription.current_end,
      eventType,
      eventCreatedAt: eventBody.created_at,
    })

    if (eventType === 'subscription.charged' && payment?.id) {
      await recordBillingInvoice(env, {
        organizationId: subscription.notes.organization_id,
        razorpaySubscriptionId: subscription.id,
        razorpayPaymentId: payment.id,
        planId,
        amountPaise:
          payment.amount ?? SUBSCRIPTION_PLANS[planId].recurringAmountPaise,
        currency: payment.currency ?? 'INR',
        status: 'paid',
        description: `${SUBSCRIPTION_PLANS[planId].name} — Recurring renewal charge`,
        paidAt: new Date(
          (payment.created_at ?? Math.floor(Date.now() / 1000)) * 1000,
        ).toISOString(),
      })
    }
  } else if (
    (eventType === 'invoice.paid' || eventType === 'payment.failed') &&
    (subscription?.notes?.organization_id || invoice?.subscription_id)
  ) {
    const orgId = subscription?.notes?.organization_id
    if (orgId) {
      const rawPlan = subscription?.notes?.plan_id?.toLowerCase()
      const planId: PaidPlanId =
        rawPlan === 'business'
          ? 'business'
          : rawPlan === 'starter'
            ? 'starter'
            : 'pro'
      await recordBillingInvoice(env, {
        organizationId: orgId,
        razorpaySubscriptionId: invoice?.subscription_id ?? subscription?.id,
        razorpayPaymentId: invoice?.payment_id ?? payment?.id,
        razorpayInvoiceId: invoice?.id,
        planId,
        amountPaise:
          invoice?.amount_paid ??
          invoice?.amount ??
          payment?.amount ??
          SUBSCRIPTION_PLANS[planId].recurringAmountPaise,
        currency: invoice?.currency ?? payment?.currency ?? 'INR',
        status: eventType === 'invoice.paid' ? 'paid' : 'failed',
        description:
          eventType === 'invoice.paid'
            ? `${SUBSCRIPTION_PLANS[planId].name} — Paid invoice`
            : `${SUBSCRIPTION_PLANS[planId].name} — Failed charge attempt`,
        invoiceUrl: invoice?.short_url,
        paidAt: invoice?.paid_at
          ? new Date(invoice.paid_at * 1000).toISOString()
          : undefined,
      })
      synced = true
    }
  }

  return jsonResponse({ received: true, event: eventType, synced }, 200)
}

async function getOrganizationEntitlement(
  supabaseUrl: string,
  serviceKey: string,
  organizationId: string,
): Promise<{
  effectivePlan: PlanId
  subscription: {
    plan_id: PlanId
    status: string
    razorpay_subscription_id: string
    intro_amount_paise: number
    recurring_amount_paise: number
    currency: string
    current_period_start: string | null
    current_period_end: string | null
    cancel_at_cycle_end?: boolean
    updated_at: string
  } | null
  aiUsedThisMonth: number
  aiMonthlyLimit: number | null
  periodMonth: string
}> {
  const periodMonth = new Date().toISOString().slice(0, 7)

  const [subRes, usageRes] = await Promise.all([
    fetch(
      `${supabaseUrl}/rest/v1/organization_subscriptions?select=plan_id,status,razorpay_subscription_id,intro_amount_paise,recurring_amount_paise,currency,current_period_start,current_period_end,cancel_at_cycle_end,updated_at&organization_id=eq.${encodeURIComponent(organizationId)}&order=updated_at.desc&limit=1`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      },
    ),
    fetch(
      `${supabaseUrl}/rest/v1/ai_usage_logs?select=id&organization_id=eq.${encodeURIComponent(organizationId)}&period_month=eq.${encodeURIComponent(periodMonth)}`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Prefer: 'count=exact',
          Range: '0-0',
        },
      },
    ),
  ])

  let subscription: {
    plan_id: PlanId
    status: string
    razorpay_subscription_id: string
    intro_amount_paise: number
    recurring_amount_paise: number
    currency: string
    current_period_start: string | null
    current_period_end: string | null
    cancel_at_cycle_end?: boolean
    updated_at: string
  } | null = null

  if (subRes.ok) {
    const rows = (await subRes.json()) as Array<{
      plan_id: string
      status: string
      razorpay_subscription_id: string
      intro_amount_paise: number
      recurring_amount_paise: number
      currency: string
      current_period_start: string | null
      current_period_end: string | null
      cancel_at_cycle_end?: boolean
      updated_at: string
    }>
    if (rows[0]) {
      subscription = {
        ...rows[0],
        plan_id: normalizePlanId(rows[0].plan_id),
      }
    }
  }

  let aiUsedThisMonth = 0
  if (usageRes.ok) {
    const contentRange = usageRes.headers.get('content-range') ?? ''
    const totalPart = contentRange.split('/')[1]
    const parsed = totalPart ? Number.parseInt(totalPart, 10) : 0
    if (Number.isFinite(parsed)) {
      aiUsedThisMonth = parsed
    }
  }

  const effectivePlan: PlanId =
    subscription && ENTITLED_SUBSCRIPTION_STATUSES.has(subscription.status)
      ? subscription.plan_id
      : 'free'

  return {
    effectivePlan,
    subscription,
    aiUsedThisMonth,
    aiMonthlyLimit: AI_MONTHLY_LIMITS[effectivePlan],
    periodMonth,
  }
}

async function handleBillingStatus(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  const cfg = getSupabaseServerConfig(env)
  if (!cfg) {
    return jsonResponse(
      { error: 'Supabase server credentials are not configured on this Worker.' },
      500,
    )
  }

  const url = new URL(request.url)
  const organizationId = url.searchParams.get('organization_id')?.trim() ?? ''
  const authCheck = await authenticateOrganizationMember(
    request,
    env,
    organizationId,
    false,
  )
  if ('error' in authCheck) {
    return jsonResponse({ error: authCheck.error }, authCheck.status)
  }

  const entitlement = await getOrganizationEntitlement(
    cfg.supabaseUrl,
    cfg.serviceKey,
    organizationId,
  )

  const invoicesRes = await fetch(
    `${cfg.supabaseUrl}/rest/v1/billing_invoices?select=id,razorpay_subscription_id,razorpay_payment_id,razorpay_invoice_id,plan_id,amount_paise,currency,status,description,invoice_url,paid_at,created_at&organization_id=eq.${encodeURIComponent(organizationId)}&order=created_at.desc&limit=20`,
    {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
    },
  )

  const invoices = invoicesRes.ok ? await invoicesRes.json() : []

  return jsonResponse(
    {
      ...entitlement,
      invoices,
    },
    200,
  )
}

async function handleCancelSubscription(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  const authHeader = getRazorpayAuthHeader(env)
  const cfg = getSupabaseServerConfig(env)
  if (!authHeader || !cfg) {
    return jsonResponse({ error: 'Billing credentials not configured.' }, 401)
  }

  const body = await parseJsonBody<SubscriptionActionBody>(request)
  const organizationId =
    typeof body?.organization_id === 'string' ? body.organization_id.trim() : ''
  const authCheck = await authenticateOrganizationMember(
    request,
    env,
    organizationId,
    true,
  )
  if ('error' in authCheck) {
    return jsonResponse({ error: authCheck.error }, authCheck.status)
  }

  const entitlement = await getOrganizationEntitlement(
    cfg.supabaseUrl,
    cfg.serviceKey,
    organizationId,
  )
  if (!entitlement.subscription?.razorpay_subscription_id) {
    return jsonResponse(
      { error: 'No active Razorpay subscription found for this workspace.' },
      404,
    )
  }

  const cancelAtCycleEnd = body?.cancel_at_cycle_end !== false
  const subId = entitlement.subscription.razorpay_subscription_id
  const rzpRes = await fetch(
    `https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(subId)}/cancel`,
    {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        cancel_at_cycle_end: cancelAtCycleEnd ? 1 : 0,
      }),
    },
  )

  if (!rzpRes.ok) {
    const errPayload = (await rzpRes.json().catch(() => null)) as RazorpayErrorResponse | null
    return jsonResponse(
      { error: errPayload?.error?.description ?? 'Unable to cancel subscription.' },
      502,
    )
  }

  const nextStatus = cancelAtCycleEnd ? entitlement.subscription.status : 'cancelled'
  const paidPlanId: PaidPlanId =
    entitlement.subscription.plan_id === 'business'
      ? 'business'
      : entitlement.subscription.plan_id === 'starter'
        ? 'starter'
        : 'pro'

  await syncSubscriptionToSupabase(env, {
    organizationId,
    planId: paidPlanId,
    status: nextStatus,
    razorpaySubscriptionId: subId,
    cancelAtCycleEnd,
    eventType: cancelAtCycleEnd
      ? 'subscription.cancel_scheduled'
      : 'subscription.cancelled',
  })

  return jsonResponse(
    {
      cancelled: true,
      cancel_at_cycle_end: cancelAtCycleEnd,
      status: nextStatus,
    },
    200,
  )
}

async function handlePauseResumeSubscription(
  request: Request,
  env: WorkerEnv,
  action: 'pause' | 'resume',
): Promise<Response> {
  const authHeader = getRazorpayAuthHeader(env)
  const cfg = getSupabaseServerConfig(env)
  if (!authHeader || !cfg) {
    return jsonResponse({ error: 'Billing credentials not configured.' }, 401)
  }

  const body = await parseJsonBody<SubscriptionActionBody>(request)
  const organizationId =
    typeof body?.organization_id === 'string' ? body.organization_id.trim() : ''
  const authCheck = await authenticateOrganizationMember(
    request,
    env,
    organizationId,
    true,
  )
  if ('error' in authCheck) {
    return jsonResponse({ error: authCheck.error }, authCheck.status)
  }

  const entitlement = await getOrganizationEntitlement(
    cfg.supabaseUrl,
    cfg.serviceKey,
    organizationId,
  )
  if (!entitlement.subscription?.razorpay_subscription_id) {
    return jsonResponse(
      { error: 'No Razorpay subscription found for this workspace.' },
      404,
    )
  }

  const subId = entitlement.subscription.razorpay_subscription_id
  const rzpRes = await fetch(
    `https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(subId)}/${action}`,
    {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(
        action === 'pause' ? { pause_at: 'now' } : { resume_at: 'now' },
      ),
    },
  )

  if (!rzpRes.ok) {
    const errPayload = (await rzpRes.json().catch(() => null)) as RazorpayErrorResponse | null
    return jsonResponse(
      { error: errPayload?.error?.description ?? `Unable to ${action} subscription.` },
      502,
    )
  }

  const nextStatus = action === 'pause' ? 'paused' : 'active'
  const paidPlanId: PaidPlanId =
    entitlement.subscription.plan_id === 'business'
      ? 'business'
      : entitlement.subscription.plan_id === 'starter'
        ? 'starter'
        : 'pro'

  await syncSubscriptionToSupabase(env, {
    organizationId,
    planId: paidPlanId,
    status: nextStatus,
    razorpaySubscriptionId: subId,
    eventType: action === 'pause' ? 'subscription.paused' : 'subscription.resumed',
  })

  return jsonResponse({ status: nextStatus }, 200)
}

async function handleChangePlan(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  const authHeader = getRazorpayAuthHeader(env)
  const cfg = getSupabaseServerConfig(env)
  if (!authHeader || !cfg) {
    return jsonResponse({ error: 'Billing credentials not configured.' }, 401)
  }

  const body = await parseJsonBody<SubscriptionActionBody>(request)
  const organizationId =
    typeof body?.organization_id === 'string' ? body.organization_id.trim() : ''
  const targetPlan = normalizePlanId(body?.plan_id)

  const authCheck = await authenticateOrganizationMember(
    request,
    env,
    organizationId,
    true,
  )
  if ('error' in authCheck) {
    return jsonResponse({ error: authCheck.error }, authCheck.status)
  }

  const entitlement = await getOrganizationEntitlement(
    cfg.supabaseUrl,
    cfg.serviceKey,
    organizationId,
  )

  if (targetPlan === 'free') {
    if (
      entitlement.subscription?.razorpay_subscription_id &&
      ENTITLED_SUBSCRIPTION_STATUSES.has(entitlement.subscription.status)
    ) {
      return handleCancelSubscription(
        new Request(request.url, {
          method: 'POST',
          headers: request.headers,
          body: JSON.stringify({
            organization_id: organizationId,
            cancel_at_cycle_end: true,
          }),
        }),
        env,
      )
    }
    return jsonResponse({ plan_id: 'free', status: 'active' }, 200)
  }

  const sub = entitlement.subscription
  if (
    !sub?.razorpay_subscription_id ||
    !ENTITLED_SUBSCRIPTION_STATUSES.has(sub.status)
  ) {
    return jsonResponse({ requires_checkout: true, plan_id: targetPlan }, 200)
  }

  const resolvedPlan = await getOrCreateRazorpayPlan(
    authHeader,
    SUBSCRIPTION_PLANS[targetPlan],
  )
  if ('error' in resolvedPlan) {
    return jsonResponse({ error: resolvedPlan.error }, resolvedPlan.status)
  }

  const rzpRes = await fetch(
    `https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(sub.razorpay_subscription_id)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        plan_id: resolvedPlan.planId,
        schedule_change_at: 'now',
        customer_notify: 1,
      }),
    },
  )

  if (!rzpRes.ok) {
    const errPayload = (await rzpRes.json().catch(() => null)) as RazorpayErrorResponse | null
    return jsonResponse(
      { error: errPayload?.error?.description ?? 'Unable to switch plan.' },
      502,
    )
  }

  await syncSubscriptionToSupabase(env, {
    organizationId,
    planId: targetPlan,
    status: sub.status,
    razorpaySubscriptionId: sub.razorpay_subscription_id,
    cancelAtCycleEnd: false,
    eventType: 'subscription.plan_changed',
  })

  return jsonResponse({ plan_id: targetPlan, status: sub.status }, 200)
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

  const entitlement = await getOrganizationEntitlement(
    supabaseUrl,
    serviceKey,
    organizationId,
  )
  if (
    entitlement.aiMonthlyLimit !== null &&
    entitlement.aiUsedThisMonth >= entitlement.aiMonthlyLimit
  ) {
    return jsonResponse(
      {
        error: `Monthly AI answer limit reached (${entitlement.aiUsedThisMonth}/${entitlement.aiMonthlyLimit} on ${entitlement.effectivePlan.toUpperCase()} plan). Upgrade in Settings & Billing to continue.`,
        code: 'AI_QUOTA_EXCEEDED',
        usage: {
          used: entitlement.aiUsedThisMonth,
          limit: entitlement.aiMonthlyLimit,
          plan_id: entitlement.effectivePlan,
          period_month: entitlement.periodMonth,
        },
      },
      402,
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
    await fetch(`${supabaseUrl}/rest/v1/ai_usage_logs`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        organization_id: organizationId,
        user_id: authUser.id,
        period_month: entitlement.periodMonth,
        status: result.status,
      }),
    }).catch(() => undefined)

    return jsonResponse(
      {
        ...result,
        usage: {
          used: entitlement.aiUsedThisMonth + 1,
          limit: entitlement.aiMonthlyLimit,
          plan_id: entitlement.effectivePlan,
          period_month: entitlement.periodMonth,
        },
      },
      200,
    )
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

    if (url.pathname === '/api/billing/status') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handleBillingStatus(request, env)
    }

    if (url.pathname === '/api/subscription/cancel') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handleCancelSubscription(request, env)
    }

    if (url.pathname === '/api/subscription/pause') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handlePauseResumeSubscription(request, env, 'pause')
    }

    if (url.pathname === '/api/subscription/resume') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handlePauseResumeSubscription(request, env, 'resume')
    }

    if (url.pathname === '/api/subscription/change-plan') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed.' }, 405)
      }
      return handleChangePlan(request, env)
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
