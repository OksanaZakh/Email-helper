export type CategoryId = 'urgent' | 'leads' | 'active' | 'suppliers' | 'finance' | 'spam';

export type SidebarFilter = 'important' | CategoryId;

export type ThreadStatus = 'new' | 'in_progress' | 'waiting' | 'completed';

export type UserRole = 'admin' | 'manager';

export type OwnershipFilter = 'all' | 'mine' | 'unassigned';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  initials: string;
  avatarColor: string;
}

export interface Attachment {
  id: string;
  filename: string;
  mimeType: string;
  size: string;
  previewSummary?: string;
}

export type MessageDirection = 'inbound' | 'outbound' | 'forwarded';

export interface ThreadMessage {
  id: string;
  direction: MessageDirection;
  fromName: string;
  fromEmail: string;
  toEmail: string;
  body: string;
  timestamp: string;
  channel?: 'web' | 'gmail_app' | 'email';
  attachments?: Attachment[];
}

export interface InternalNote {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  text: string;
  timestamp: string;
}

export interface EmailThread {
  threadId: string;
  subject: string;
  clientName: string;
  clientEmail: string;
  category: CategoryId;
  priority: number; // 1-10
  status: ThreadStatus;
  assigneeId: string | null;
  aiSummary: string;
  aiDraft: string;
  requiresFileReview: boolean;
  isUnread: boolean;
  createdAt: string;
  updatedAt: string;
  viewingByUserId?: string | null;
  lastRuleBadge?: string | null;
  messages: ThreadMessage[];
  attachments: Attachment[];
  notes: InternalNote[];
}

export interface KnowledgeBase {
  companyDescription: string;
  workingHoursAndVisit: string;
  estimationRequirements: string;
  strictRulesAndTone: string;
}

export interface GmailIntegrationState {
  mailbox: string;
  connected: boolean;
  oauthStatus: 'active' | 'paused';
  pubsubTopic: string;
  lastSyncAt: string;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  dotColor: string;
  textColor: string;
  surfaceTint: string;
  borderTint: string;
}

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  urgent: {
    id: 'urgent',
    label: 'Термінові / Проблемні',
    shortLabel: 'Термінові',
    dotColor: 'bg-red-600',
    textColor: 'text-red-700',
    surfaceTint: 'bg-red-50/70',
    borderTint: 'border-red-200',
  },
  leads: {
    id: 'leads',
    label: 'Нові потенційні замовлення',
    shortLabel: 'Нові замовлення',
    dotColor: 'bg-emerald-600',
    textColor: 'text-emerald-700',
    surfaceTint: 'bg-emerald-50/70',
    borderTint: 'border-emerald-200',
  },
  active: {
    id: 'active',
    label: "Уточнення по поточних об'єктах",
    shortLabel: "Поточні об'єкти",
    dotColor: 'bg-blue-600',
    textColor: 'text-blue-700',
    surfaceTint: 'bg-blue-50/70',
    borderTint: 'border-blue-200',
  },
  suppliers: {
    id: 'suppliers',
    label: 'Постачальники та логістика',
    shortLabel: 'Постачальники',
    dotColor: 'bg-amber-500',
    textColor: 'text-amber-700',
    surfaceTint: 'bg-amber-50/70',
    borderTint: 'border-amber-200',
  },
  finance: {
    id: 'finance',
    label: 'Фінанси та документи',
    shortLabel: 'Фінанси',
    dotColor: 'bg-violet-600',
    textColor: 'text-violet-700',
    surfaceTint: 'bg-violet-50/70',
    borderTint: 'border-violet-200',
  },
  spam: {
    id: 'spam',
    label: 'Спам, реклама, неважливе',
    shortLabel: 'Спам',
    dotColor: 'bg-slate-400',
    textColor: 'text-slate-600',
    surfaceTint: 'bg-slate-100',
    borderTint: 'border-slate-200',
  },
};

export const CATEGORY_ORDER: CategoryId[] = [
  'urgent',
  'leads',
  'active',
  'suppliers',
  'finance',
  'spam',
];

export const STATUS_LABELS: Record<ThreadStatus, string> = {
  new: 'Новий',
  in_progress: 'В роботі',
  waiting: 'Очікуємо відповідь',
  completed: 'Завершено',
};

export const STATUS_STYLES: Record<ThreadStatus, string> = {
  new: 'text-blue-700 bg-blue-50 border-blue-200',
  in_progress: 'text-amber-800 bg-amber-50 border-amber-200',
  waiting: 'text-violet-700 bg-violet-50 border-violet-200',
  completed: 'text-slate-600 bg-slate-100 border-slate-200',
};
