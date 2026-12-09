import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { AttachmentPreviewModal } from './components/AttachmentPreviewModal';
import { GmailSimulatorModal } from './components/GmailSimulatorModal';
import { Sidebar } from './components/Sidebar';
import { ThreadDetail } from './components/ThreadDetail';
import { ThreadQueue } from './components/ThreadQueue';
import { ToastContainer } from './components/ToastContainer';
import {
  analyzeIncomingEmail,
  checkOutboundIntent,
  regenerateDraftWithGemini,
} from './services/geminiService';
import {
  loadCurrentUserId,
  loadGmailState,
  loadKnowledgeBase,
  loadTeam,
  loadThreads,
  resetAllDemoData,
  saveCurrentUserId,
  saveGmailState,
  saveKnowledgeBase,
  saveTeam,
  saveThreads,
} from './services/storageService';
import {
  Attachment,
  CATEGORIES,
  EmailThread,
  GmailIntegrationState,
  KnowledgeBase,
  OwnershipFilter,
  SidebarFilter,
  STATUS_LABELS,
  TeamMember,
  ThreadStatus,
  ToastItem,
  UserRole,
} from './types/inbox';
import { isOlderThanDays, sortThreadsForQueue } from './utils/formatters';

export default function App() {
  const [team, setTeam] = useState<TeamMember[]>(() => loadTeam());
  const [currentUserId, setCurrentUserId] = useState<string>(() =>
    loadCurrentUserId(loadTeam())
  );
  const [threads, setThreads] = useState<EmailThread[]>(() => loadThreads());
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeBase>(() =>
    loadKnowledgeBase()
  );
  const [gmailState, setGmailState] = useState<GmailIntegrationState>(() =>
    loadGmailState()
  );

  const [activeFilter, setActiveFilter] = useState<SidebarFilter>('important');
  const [activeView, setActiveView] = useState<'inbox' | 'admin'>('inbox');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const [statusFilter, setStatusFilter] = useState<ThreadStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(
    () => loadThreads()[0]?.threadId || null
  );

  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [isSimulatorSubmitting, setIsSimulatorSubmitting] = useState(false);
  const [isRegeneratingDraft, setIsRegeneratingDraft] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<Attachment | null>(
    null
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const currentUser = useMemo(
    () => team.find((m) => m.id === currentUserId) || team[0],
    [team, currentUserId]
  );

  // Persist changes to localStorage
  useEffect(() => {
    saveThreads(threads);
  }, [threads]);

  useEffect(() => {
    saveKnowledgeBase(knowledgeBase);
  }, [knowledgeBase]);

  useEffect(() => {
    saveTeam(team);
  }, [team]);

  useEffect(() => {
    saveCurrentUserId(currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    saveGmailState(gmailState);
  }, [gmailState]);

  const addToast = useCallback(
    (
      title: string,
      description?: string,
      variant: ToastItem['variant'] = 'info'
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 6500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Category-filtered & sorted threads
  const categoryThreads = useMemo(() => {
    return threads.filter((t) =>
      activeFilter === 'important'
        ? t.category !== 'spam'
        : t.category === activeFilter
    );
  }, [threads, activeFilter]);

  const visibleThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = categoryThreads.filter((t) => {
      if (ownershipFilter === 'mine' && t.assigneeId !== currentUser.id) {
        return false;
      }
      if (ownershipFilter === 'unassigned' && t.assigneeId !== null) {
        return false;
      }
      if (statusFilter !== 'all' && t.status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = [
          t.threadId,
          t.subject,
          t.clientName,
          t.clientEmail,
          t.aiSummary,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortThreadsForQueue(filtered);
  }, [
    categoryThreads,
    ownershipFilter,
    statusFilter,
    searchQuery,
    currentUser.id,
  ]);

  const selectedThread = useMemo(
    () => threads.find((t) => t.threadId === selectedThreadId) || null,
    [threads, selectedThreadId]
  );

  // Handlers
  const handleSelectFilter = (filter: SidebarFilter) => {
    setActiveFilter(filter);
    setActiveView('inbox');
  };

  const handleSelectThread = (threadId: string) => {
    setSelectedThreadId(threadId);
    setThreads((prev) =>
      prev.map((t) =>
        t.threadId === threadId && t.isUnread ? { ...t, isUnread: false } : t
      )
    );
  };

  const handleSwitchUser = (userId: string) => {
    setCurrentUserId(userId);
    const nextUser = team.find((m) => m.id === userId);
    if (nextUser) {
      addToast(
        `Поточний користувач: ${nextUser.name}`,
        nextUser.role === 'admin'
          ? 'Увімкнено права Адміністратора.'
          : 'Увімкнено роль Менеджера.',
        'info'
      );
    }
  };

  const handleTakeInWork = (threadId: string) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.threadId === threadId
          ? {
              ...t,
              assigneeId: currentUser.id,
              status: 'in_progress',
              isUnread: false,
            }
          : t
      )
    );
    addToast(
      'Картку взято в роботу',
      `Призначено на ${currentUser.name}, статус змінено на «В роботі».`,
      'success'
    );
  };

  const handleReassign = (threadId: string, userId: string | null) => {
    setThreads((prev) =>
      prev.map((t) => (t.threadId === threadId ? { ...t, assigneeId: userId } : t))
    );
    const target = userId ? team.find((m) => m.id === userId)?.name : null;
    addToast(
      target ? `Перепризначено на ${target}` : 'Призначення знято',
      target ? undefined : 'Ланцюжок переведено у список «Нічиї».',
      'info'
    );
  };

  const handleChangeStatus = (threadId: string, status: ThreadStatus) => {
    setThreads((prev) =>
      prev.map((t) => (t.threadId === threadId ? { ...t, status } : t))
    );
    addToast(`Статус змінено: ${STATUS_LABELS[status]}`, undefined, 'info');
  };

  const handleAddNote = (threadId: string, text: string) => {
    const newNote = {
      id: `note-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorInitials: currentUser.initials,
      text,
      timestamp: new Date().toISOString(),
    };
    setThreads((prev) =>
      prev.map((t) =>
        t.threadId === threadId ? { ...t, notes: [...t.notes, newNote] } : t
      )
    );
  };

  const handleUpdateDraft = (threadId: string, draft: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.threadId === threadId ? { ...t, aiDraft: draft } : t))
    );
  };

  const handleRegenerateDraft = async (
    threadId: string,
    mode: 'shorter' | 'formal' | 'regenerate'
  ) => {
    const target = threads.find((t) => t.threadId === threadId);
    if (!target) return;
    setIsRegeneratingDraft(true);
    try {
      const newDraft = await regenerateDraftWithGemini({
        threadSubject: target.subject,
        category: target.category,
        messages: target.messages,
        attachments: target.attachments,
        currentDraft: target.aiDraft,
        mode,
        knowledgeBase,
      });
      setThreads((prev) =>
        prev.map((t) =>
          t.threadId === threadId ? { ...t, aiDraft: newDraft } : t
        )
      );
      addToast('ШІ-чернетку оновлено через Gemini API', undefined, 'success');
    } catch (err) {
      addToast(
        'Не вдалося оновити чернетку',
        err instanceof Error ? err.message : 'Помилка запиту до Gemini API',
        'error'
      );
    } finally {
      setIsRegeneratingDraft(false);
    }
  };

  const handleSendDraft = (threadId: string) => {
    const target = threads.find((t) => t.threadId === threadId);
    if (!target || !target.aiDraft.trim()) return;

    const text = target.aiDraft.trim();
    const hasQuestion = text.includes('?');
    const nextStatus: ThreadStatus = hasQuestion
      ? 'waiting'
      : target.status === 'new'
        ? 'in_progress'
        : target.status;

    const nowIso = new Date().toISOString();
    const outboundMsg = {
      id: `msg-${Date.now()}`,
      direction: 'outbound' as const,
      fromName: currentUser.name,
      fromEmail: gmailState.mailbox,
      toEmail: target.clientEmail,
      body: text,
      timestamp: nowIso,
      channel: 'web' as const,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.threadId === threadId
          ? {
              ...t,
              messages: [...t.messages, outboundMsg],
              aiDraft: '',
              status: nextStatus,
              assigneeId: t.assigneeId || currentUser.id,
              updatedAt: nowIso,
              isUnread: false,
            }
          : t
      )
    );

    addToast(
      'Відповідь надіслано клієнту',
      hasQuestion
        ? 'У тексті знайдено запитання — статус переведено в «Очікуємо відповідь».'
        : `Статус ланцюжка: «${STATUS_LABELS[nextStatus]}».`,
      'success'
    );
  };

  // Simulator handlers (real Gemini API)
  const handleSimulateIncoming = async (payload: {
    senderName: string;
    senderEmail: string;
    subject: string;
    body: string;
    attachments: Attachment[];
  }) => {
    setIsSimulatorSubmitting(true);
    try {
      const analysis = await analyzeIncomingEmail({
        subject: payload.subject,
        body: payload.body,
        senderName: payload.senderName,
        senderEmail: payload.senderEmail,
        attachments: payload.attachments,
        knowledgeBase,
      });

      const nowIso = new Date().toISOString();
      const newThreadId = `THR-${Math.floor(2045 + Math.random() * 7000)}`;
      const newThread: EmailThread = {
        threadId: newThreadId,
        subject: payload.subject,
        clientName: payload.senderName,
        clientEmail: payload.senderEmail,
        category: analysis.category,
        priority: analysis.priority,
        status: 'new',
        assigneeId: null,
        aiSummary: analysis.aiSummary,
        aiDraft: analysis.draftReply,
        requiresFileReview: analysis.requiresFileReview,
        isUnread: true,
        createdAt: nowIso,
        updatedAt: nowIso,
        viewingByUserId: null,
        lastRuleBadge: analysis.rule1Applied
          ? `Правило 1: Вкладення (${payload.attachments.map((a) => a.filename).join(', ')})`
          : null,
        attachments: payload.attachments,
        messages: [
          {
            id: `msg-${Date.now()}`,
            direction: 'inbound',
            fromName: payload.senderName,
            fromEmail: payload.senderEmail,
            toEmail: gmailState.mailbox,
            body: payload.body,
            timestamp: nowIso,
            channel: 'email',
            attachments: payload.attachments,
          },
        ],
        notes: [],
      };

      setThreads((prev) => [newThread, ...prev]);
      setActiveView('inbox');
      setActiveFilter(analysis.category === 'spam' ? 'spam' : 'important');
      setSelectedThreadId(newThreadId);
      setIsSimulatorOpen(false);
      setGmailState((prev) => ({ ...prev, lastSyncAt: nowIso }));

      addToast(
        `Новий лист класифіковано: ${CATEGORIES[analysis.category].label} (${analysis.priority}/10)`,
        analysis.rule1Applied
          ? `Спрацювало Правило 1: виставлено «Потрібен перегляд файлів», чернетка підтвердила отримання вкладень.`
          : analysis.reasoning,
        'success'
      );
    } catch (err) {
      addToast(
        'Помилка аналізу листа через Gemini API',
        err instanceof Error ? err.message : 'Спробуйте ще раз',
        'error'
      );
    } finally {
      setIsSimulatorSubmitting(false);
    }
  };

  const handleSimulatePhoneReply = async (payload: {
    threadId: string;
    toEmail: string;
    body: string;
  }) => {
    const target = threads.find((t) => t.threadId === payload.threadId);
    if (!target) return;

    setIsSimulatorSubmitting(true);
    try {
      const result = await checkOutboundIntent({
        threadSubject: target.subject,
        clientEmail: target.clientEmail,
        toEmail: payload.toEmail,
        messageBody: payload.body,
        currentStatus: target.status,
        knowledgeBase,
      });

      const nowIso = new Date().toISOString();
      const newMsg = {
        id: `msg-${Date.now()}`,
        direction: result.direction,
        fromName: currentUser.name,
        fromEmail: gmailState.mailbox,
        toEmail: payload.toEmail,
        body: payload.body,
        timestamp: nowIso,
        channel: 'gmail_app' as const,
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.threadId === target.threadId
            ? {
                ...t,
                messages: [...t.messages, newMsg],
                status: result.nextStatus,
                updatedAt: nowIso,
                lastRuleBadge: `Правило 2: ${result.intent === 'third_party_forward' ? 'Пересилання третій особі' : STATUS_LABELS[result.nextStatus]}`,
              }
            : t
        )
      );

      setActiveView('inbox');
      setActiveFilter(target.category === 'spam' ? 'spam' : 'important');
      setSelectedThreadId(target.threadId);
      setIsSimulatorOpen(false);
      setGmailState((prev) => ({ ...prev, lastSyncAt: nowIso }));

      addToast(
        `Правило 2: ${result.direction === 'forwarded' ? 'Переслано третій особі' : `Статус → «${STATUS_LABELS[result.nextStatus]}»`}`,
        result.explanation,
        'info'
      );
    } catch (err) {
      addToast(
        'Помилка перевірки наміру через Gemini API',
        err instanceof Error ? err.message : 'Спробуйте ще раз',
        'error'
      );
    } finally {
      setIsSimulatorSubmitting(false);
    }
  };

  const handleSimulateReviveThread = async (payload: {
    threadId: string;
    senderName: string;
    senderEmail: string;
    body: string;
    attachments: Attachment[];
  }) => {
    const target = threads.find((t) => t.threadId === payload.threadId);
    if (!target) return;

    setIsSimulatorSubmitting(true);
    try {
      const wasCompletedOrOld =
        target.status === 'completed' || isOlderThanDays(target.updatedAt, 7);

      const analysis = await analyzeIncomingEmail({
        subject: target.subject,
        body: payload.body,
        senderName: payload.senderName,
        senderEmail: payload.senderEmail,
        attachments: payload.attachments,
        knowledgeBase,
        isRevivedThread: wasCompletedOrOld,
        previousCategory: target.category,
      });

      const nowIso = new Date().toISOString();
      const categoryChanged = analysis.category !== target.category;
      const nextAssigneeId = categoryChanged ? null : target.assigneeId;

      const newMsg = {
        id: `msg-${Date.now()}`,
        direction: 'inbound' as const,
        fromName: payload.senderName,
        fromEmail: payload.senderEmail,
        toEmail: gmailState.mailbox,
        body: payload.body,
        timestamp: nowIso,
        channel: 'email' as const,
        attachments: payload.attachments,
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.threadId === target.threadId
            ? {
                ...t,
                category: analysis.category,
                priority: analysis.priority,
                status: 'new',
                assigneeId: nextAssigneeId,
                aiSummary: analysis.aiSummary,
                aiDraft: analysis.draftReply,
                requiresFileReview: analysis.requiresFileReview,
                isUnread: true,
                updatedAt: nowIso,
                attachments: [...t.attachments, ...payload.attachments],
                messages: [...t.messages, newMsg],
                lastRuleBadge: categoryChanged
                  ? `Правило 3: Зміна категорії (${CATEGORIES[target.category].shortLabel} → ${CATEGORIES[analysis.category].shortLabel}), відповідального скинуто`
                  : 'Правило 3: Ланцюжок оновлено та піднято в черзі',
              }
            : t
        )
      );

      setActiveView('inbox');
      setActiveFilter(analysis.category === 'spam' ? 'spam' : 'important');
      setSelectedThreadId(target.threadId);
      setIsSimulatorOpen(false);
      setGmailState((prev) => ({ ...prev, lastSyncAt: nowIso }));

      addToast(
        `Правило 3: Ланцюжок «ожив» → ${CATEGORIES[analysis.category].shortLabel}`,
        categoryChanged
          ? `Категорія змінилася з «${CATEGORIES[target.category].shortLabel}» на «${CATEGORIES[analysis.category].shortLabel}». Статус скинуто на «Новий», відповідального скинуто.`
          : 'Статус скинуто на «Новий», картка піднята вгору черги.',
        'success'
      );
    } catch (err) {
      addToast(
        'Помилка переоцінки ланцюжка через Gemini API',
        err instanceof Error ? err.message : 'Спробуйте ще раз',
        'error'
      );
    } finally {
      setIsSimulatorSubmitting(false);
    }
  };

  // Admin handlers
  const handleSaveKnowledgeBase = (kb: KnowledgeBase) => {
    setKnowledgeBase(kb);
    addToast(
      'Базу знань ШІ збережено',
      'Усі наступні запити до Gemini API використовуватимуть оновлені інструкції.',
      'success'
    );
  };

  const handleAddTeamMember = (member: {
    name: string;
    email: string;
    role: UserRole;
  }) => {
    const words = member.name.trim().split(/\s+/);
    const initials =
      words.length >= 2
        ? `${words[0][0]}${words[1][0]}`.toUpperCase()
        : member.name.slice(0, 2).toUpperCase();

    const newMember: TeamMember = {
      id: `user-${Date.now()}`,
      name: member.name,
      email: member.email,
      role: member.role,
      initials,
      avatarColor:
        member.role === 'admin'
          ? 'bg-slate-900 text-white'
          : 'bg-violet-700 text-white',
    };
    setTeam((prev) => [...prev, newMember]);
    addToast(`Додано учасника: ${newMember.name}`, undefined, 'success');
  };

  const handleResetDemo = () => {
    const fresh = resetAllDemoData();
    setThreads(fresh.threads);
    setKnowledgeBase(fresh.kb);
    setTeam(fresh.team);
    setGmailState(fresh.gmail);
    setCurrentUserId(fresh.team[0].id);
    setSelectedThreadId(fresh.threads[0].threadId);
    setActiveFilter('important');
    setActiveView('inbox');
    addToast('Демо-дані скинуто до початкових 8 листів', undefined, 'info');
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-slate-50 text-slate-900">
      {/* Column 1: Left Sidebar */}
      <Sidebar
        threads={threads}
        activeFilter={activeFilter}
        activeView={activeView}
        currentUser={currentUser}
        team={team}
        mailbox={gmailState.mailbox}
        onSelectFilter={handleSelectFilter}
        onOpenAdmin={() => setActiveView('admin')}
        onOpenSimulator={() => setIsSimulatorOpen(true)}
        onSwitchUser={handleSwitchUser}
      />

      {/* Column 2 & 3 OR Admin View */}
      {activeView === 'admin' ? (
        <AdminPanel
          currentUser={currentUser}
          knowledgeBase={knowledgeBase}
          team={team}
          gmailState={gmailState}
          onSaveKnowledgeBase={handleSaveKnowledgeBase}
          onAddTeamMember={handleAddTeamMember}
          onSyncGmailNow={() => {
            setGmailState((prev) => ({
              ...prev,
              lastSyncAt: new Date().toISOString(),
            }));
            addToast(
              'Синхронізацію Gmail підтверджено',
              `Скринька ${gmailState.mailbox} активна, нових непрочитаних листів у черзі: 0.`,
              'success'
            );
          }}
          onToggleOAuth={() =>
            setGmailState((prev) => ({
              ...prev,
              connected: !prev.connected,
              oauthStatus: !prev.connected ? 'active' : 'paused',
            }))
          }
          onResetDemoData={handleResetDemo}
          onBackToInbox={() => setActiveView('inbox')}
        />
      ) : (
        <div className="flex-1 flex min-w-0 h-full overflow-hidden">
          <ThreadQueue
            threads={visibleThreads}
            totalInCategory={categoryThreads.length}
            selectedThreadId={selectedThreadId}
            activeFilter={activeFilter}
            ownershipFilter={ownershipFilter}
            statusFilter={statusFilter}
            searchQuery={searchQuery}
            team={team}
            onSelectThread={handleSelectThread}
            onChangeOwnership={setOwnershipFilter}
            onChangeStatusFilter={setStatusFilter}
            onChangeSearch={setSearchQuery}
            onOpenSimulator={() => setIsSimulatorOpen(true)}
          />

          <ThreadDetail
            thread={selectedThread}
            currentUser={currentUser}
            team={team}
            isRegeneratingDraft={isRegeneratingDraft}
            onTakeInWork={handleTakeInWork}
            onReassign={handleReassign}
            onChangeStatus={handleChangeStatus}
            onAddNote={handleAddNote}
            onUpdateDraft={handleUpdateDraft}
            onRegenerateDraft={handleRegenerateDraft}
            onSendDraft={handleSendDraft}
            onPreviewAttachment={setPreviewAttachment}
          />
        </div>
      )}

      {/* Modals & Toasts */}
      <GmailSimulatorModal
        isOpen={isSimulatorOpen}
        threads={threads}
        isSubmitting={isSimulatorSubmitting}
        onClose={() => setIsSimulatorOpen(false)}
        onSimulateIncoming={handleSimulateIncoming}
        onSimulatePhoneReply={handleSimulatePhoneReply}
        onSimulateReviveThread={handleSimulateReviveThread}
      />

      <AttachmentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
