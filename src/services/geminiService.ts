import { Attachment, CategoryId, KnowledgeBase, ThreadMessage, ThreadStatus } from '../types/inbox';

export interface AnalyzeEmailResponse {
  category: CategoryId;
  priority: number;
  aiSummary: string;
  requiresFileReview: boolean;
  draftReply: string;
  reasoning: string;
  rule1Applied: boolean;
}

export interface IntentCheckResponse {
  direction: 'outbound' | 'forwarded';
  nextStatus: ThreadStatus;
  intent: string;
  explanation: string;
}

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Помилка запиту (${response.status})`);
  }
  return data as T;
}

export async function analyzeIncomingEmail(params: {
  subject: string;
  body: string;
  senderName: string;
  senderEmail: string;
  attachments: Attachment[];
  knowledgeBase: KnowledgeBase;
  isRevivedThread?: boolean;
  previousCategory?: CategoryId | null;
  threadHistory?: ThreadMessage[];
}): Promise<AnalyzeEmailResponse> {
  return postJson<AnalyzeEmailResponse>('/api/gemini/analyze-email', {
    subject: params.subject,
    body: params.body,
    senderName: params.senderName,
    senderEmail: params.senderEmail,
    attachments: params.attachments.map((a) => ({
      filename: a.filename,
      mimeType: a.mimeType,
      size: a.size,
    })),
    knowledgeBase: params.knowledgeBase,
    isRevivedThread: Boolean(params.isRevivedThread),
    previousCategory: params.previousCategory ?? null,
    threadHistory: (params.threadHistory || []).map((m) => ({
      from: `${m.fromName} <${m.fromEmail}>`,
      body: m.body,
      direction: m.direction,
    })),
  });
}

export async function checkOutboundIntent(params: {
  threadSubject: string;
  clientEmail: string;
  toEmail: string;
  messageBody: string;
  currentStatus: ThreadStatus;
  knowledgeBase: KnowledgeBase;
}): Promise<IntentCheckResponse> {
  return postJson<IntentCheckResponse>('/api/gemini/intent-check', params);
}

export async function regenerateDraftWithGemini(params: {
  threadSubject: string;
  category: CategoryId;
  messages: ThreadMessage[];
  attachments: Attachment[];
  currentDraft: string;
  mode: 'shorter' | 'formal' | 'regenerate';
  knowledgeBase: KnowledgeBase;
}): Promise<string> {
  const result = await postJson<{ draft: string }>('/api/gemini/regenerate-draft', {
    threadSubject: params.threadSubject,
    category: params.category,
    messages: params.messages.map((m) => ({
      from: `${m.fromName} <${m.fromEmail}>`,
      body: m.body,
      direction: m.direction,
    })),
    attachments: params.attachments.map((a) => ({
      filename: a.filename,
      mimeType: a.mimeType,
      size: a.size,
    })),
    currentDraft: params.currentDraft,
    mode: params.mode,
    knowledgeBase: params.knowledgeBase,
  });
  return result.draft;
}
