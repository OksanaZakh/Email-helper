import {
  createInitialThreads,
  INITIAL_GMAIL_STATE,
  INITIAL_KNOWLEDGE_BASE,
  INITIAL_TEAM,
} from '../data/seedData';
import {
  EmailThread,
  GmailIntegrationState,
  KnowledgeBase,
  TeamMember,
} from '../types/inbox';

const STORAGE_KEYS = {
  THREADS: 'budmontazh_inbox_threads_v1',
  KNOWLEDGE_BASE: 'budmontazh_inbox_kb_v1',
  TEAM: 'budmontazh_inbox_team_v1',
  CURRENT_USER_ID: 'budmontazh_inbox_current_user_v1',
  GMAIL_STATE: 'budmontazh_inbox_gmail_v1',
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadThreads(): EmailThread[] {
  const stored = safeParse<EmailThread[] | null>(
    localStorage.getItem(STORAGE_KEYS.THREADS),
    null
  );
  if (stored && Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  const initial = createInitialThreads();
  localStorage.setItem(STORAGE_KEYS.THREADS, JSON.stringify(initial));
  return initial;
}

export function saveThreads(threads: EmailThread[]): void {
  localStorage.setItem(STORAGE_KEYS.THREADS, JSON.stringify(threads));
}

export function loadKnowledgeBase(): KnowledgeBase {
  return safeParse<KnowledgeBase>(
    localStorage.getItem(STORAGE_KEYS.KNOWLEDGE_BASE),
    INITIAL_KNOWLEDGE_BASE
  );
}

export function saveKnowledgeBase(kb: KnowledgeBase): void {
  localStorage.setItem(STORAGE_KEYS.KNOWLEDGE_BASE, JSON.stringify(kb));
}

export function loadTeam(): TeamMember[] {
  const stored = safeParse<TeamMember[] | null>(
    localStorage.getItem(STORAGE_KEYS.TEAM),
    null
  );
  if (stored && Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  return INITIAL_TEAM;
}

export function saveTeam(team: TeamMember[]): void {
  localStorage.setItem(STORAGE_KEYS.TEAM, JSON.stringify(team));
}

export function loadCurrentUserId(team: TeamMember[]): string {
  const stored = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
  if (stored && team.some((m) => m.id === stored)) {
    return stored;
  }
  return team[0]?.id || 'oleksandr';
}

export function saveCurrentUserId(userId: string): void {
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, userId);
}

export function loadGmailState(): GmailIntegrationState {
  return safeParse<GmailIntegrationState>(
    localStorage.getItem(STORAGE_KEYS.GMAIL_STATE),
    INITIAL_GMAIL_STATE
  );
}

export function saveGmailState(state: GmailIntegrationState): void {
  localStorage.setItem(STORAGE_KEYS.GMAIL_STATE, JSON.stringify(state));
}

export function resetAllDemoData(): {
  threads: EmailThread[];
  kb: KnowledgeBase;
  team: TeamMember[];
  gmail: GmailIntegrationState;
} {
  const threads = createInitialThreads();
  const kb = INITIAL_KNOWLEDGE_BASE;
  const team = INITIAL_TEAM;
  const gmail = INITIAL_GMAIL_STATE;
  saveThreads(threads);
  saveKnowledgeBase(kb);
  saveTeam(team);
  saveGmailState(gmail);
  saveCurrentUserId(team[0].id);
  return { threads, kb, team, gmail };
}
