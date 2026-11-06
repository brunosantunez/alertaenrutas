type OpportunityWebhookConfig = { url: string; recipientEmail: string }
type OpportunityCreatedPayload = {
  opportunityId: string
  nombreCliente: string
  emailCliente: string
  tituloOportunidad: string
}

export function readOpportunityWebhookConfig(): OpportunityWebhookConfig | null {
  const url = process.env.N8N_OPPORTUNITY_WEBHOOK_URL
  if (!url) return null
  const recipientEmail = process.env.N8N_TEST_RECIPIENT_EMAIL
  if (!recipientEmail) {
    throw new Error("N8N_TEST_RECIPIENT_EMAIL is required when N8N_OPPORTUNITY_WEBHOOK_URL is set")
  }
  const parsedUrl = new URL(url)
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error(`N8N_OPPORTUNITY_WEBHOOK_URL must use HTTP or HTTPS: ${url}`)
  }
  if (!/^[^\s@]+@[^\s@]+$/.test(recipientEmail)) {
    throw new Error(`N8N_TEST_RECIPIENT_EMAIL must be an email address: ${recipientEmail}`)
  }
  return { url: parsedUrl.toString(), recipientEmail }
}

async function postOpportunity(config: OpportunityWebhookConfig, payload: OpportunityCreatedPayload): Promise<void> {
  const response = await fetch(config.url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) {
    const body = await response.text()
    throw new Error(`n8n opportunity webhook failed: opportunityId=${payload.opportunityId}, url=${config.url}, status=${response.status}, body=${body}`)
  }
}

async function sendWithRetries(config: OpportunityWebhookConfig, payload: OpportunityCreatedPayload, attempt: number): Promise<void> {
  try {
    await postOpportunity(config, payload)
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error))
    console.warn("n8n opportunity webhook attempt failed", { opportunityId: payload.opportunityId, url: config.url, attempt, error: failure.message })
    if (attempt === 3) throw failure
    await new Promise<void>((resolve) => setTimeout(resolve, attempt * 500))
    await sendWithRetries(config, payload, attempt + 1)
  }
}

export async function notifyOpportunityCreated(config: OpportunityWebhookConfig, payload: OpportunityCreatedPayload): Promise<void> {
  await sendWithRetries(config, payload, 1)
}
