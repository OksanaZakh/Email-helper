import { useMemo, useState } from 'react';
import {
  History,
  Loader2,
  MailPlus,
  Paperclip,
  Plus,
  Smartphone,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { Attachment, CATEGORIES, EmailThread } from '../types/inbox';
import { formatRelativeTimeUk, isOlderThanDays } from '../utils/formatters';

export type SimulatorTab = 'incoming' | 'phone_reply' | 'revive';

interface GmailSimulatorModalProps {
  isOpen: boolean;
  threads: EmailThread[];
  isSubmitting: boolean;
  onClose: () => void;
  onSimulateIncoming: (payload: {
    senderName: string;
    senderEmail: string;
    subject: string;
    body: string;
    attachments: Attachment[];
  }) => Promise<void>;
  onSimulatePhoneReply: (payload: {
    threadId: string;
    toEmail: string;
    body: string;
  }) => Promise<void>;
  onSimulateReviveThread: (payload: {
    threadId: string;
    senderName: string;
    senderEmail: string;
    body: string;
    attachments: Attachment[];
  }) => Promise<void>;
}

const PRESET_ATTACHMENTS: Attachment[] = [
  {
    id: 'sim-att-xlsx',
    filename: 'koshtorys_zhk.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    size: '640 КБ',
    previewSummary: 'Кошторисна специфікація робіт та матеріалів по обʼєкту.',
  },
  {
    id: 'sim-att-dwg',
    filename: 'kreslennya_vent.dwg',
    mimeType: 'application/acad',
    size: '3.2 МБ',
    previewSummary: 'Поверхові плани інженерних мереж у форматі AutoCAD.',
  },
  {
    id: 'sim-att-pdf',
    filename: 'tehzavdannya_objekt.pdf',
    mimeType: 'application/pdf',
    size: '1.5 МБ',
    previewSummary: 'Технічне завдання замовника на монтаж інженерних систем.',
  },
  {
    id: 'sim-att-jpg',
    filename: 'foto_budmaidanchyk.jpg',
    mimeType: 'image/jpeg',
    size: '2.1 МБ',
    previewSummary: 'Фотографія поточного стану обʼєкта перед монтажем.',
  },
];

export function GmailSimulatorModal({
  isOpen,
  threads,
  isSubmitting,
  onClose,
  onSimulateIncoming,
  onSimulatePhoneReply,
  onSimulateReviveThread,
}: GmailSimulatorModalProps) {
  const [activeTab, setActiveTab] = useState<SimulatorTab>('incoming');

  // Tab 1 state
  const [inSenderName, setInSenderName] = useState('Олексій Гнатюк (ЖК Верховина)');
  const [inSenderEmail, setInSenderEmail] = useState('o.gnatyuk@verkhovyna-bud.ua');
  const [inSubject, setInSubject] = useState('Прорахунок інженерних мереж ЖК Верховина');
  const [inBody, setInBody] = useState('Добрий день, порахуйте будь ласка');
  const [inAttachments, setInAttachments] = useState<Attachment[]>([
    PRESET_ATTACHMENTS[0],
  ]);

  // Tab 2 state
  const defaultReplyThread = useMemo(
    () =>
      threads.find((t) => t.status === 'in_progress') ||
      threads.find((t) => t.category !== 'spam') ||
      threads[0],
    [threads]
  );
  const [replyThreadId, setReplyThreadId] = useState<string>(
    defaultReplyThread?.threadId || ''
  );
  const selectedReplyThread =
    threads.find((t) => t.threadId === replyThreadId) || defaultReplyThread;

  const [replyToEmail, setReplyToEmail] = useState<string>(
    selectedReplyThread?.clientEmail || ''
  );
  const [replyBody, setReplyBody] = useState<string>(
    'Добрий день! Я зараз на обʼєкті, перевірю заміри й відпишу вам о 16:00.'
  );

  // Tab 3 state
  const oldOrCompletedThreads = useMemo(() => {
    const candidates = threads.filter(
      (t) => t.status === 'completed' || isOlderThanDays(t.updatedAt, 7)
    );
    return candidates.length > 0 ? candidates : threads;
  }, [threads]);

  const [reviveThreadId, setReviveThreadId] = useState<string>(
    oldOrCompletedThreads[0]?.threadId || ''
  );
  const selectedReviveThread =
    threads.find((t) => t.threadId === reviveThreadId) || oldOrCompletedThreads[0];
  const [reviveBody, setReviveBody] = useState<string>(
    'Вітаємо! Дякуємо за закриття попереднього акту. Нам тепер потрібен монтаж систем вентиляції та кондиціонування в нашому новому офісі 450 м² на Подолі. Чи можемо запросити вашого інженера на замір цього тижня?'
  );

  if (!isOpen) return null;

  const togglePresetAttachment = (preset: Attachment) => {
    setInAttachments((prev) => {
      const exists = prev.some((a) => a.filename === preset.filename);
      if (exists) {
        return prev.filter((a) => a.filename !== preset.filename);
      }
      return [...prev, { ...preset, id: `att-${Date.now()}-${preset.filename}` }];
    });
  };

  const applyIncomingPreset = (type: 'rule1' | 'urgent' | 'leads') => {
    if (type === 'rule1') {
      setInSenderName('Олексій Гнатюк (ЖК Верховина)');
      setInSenderEmail('o.gnatyuk@verkhovyna-bud.ua');
      setInSubject('Прорахунок інженерних мереж ЖК Верховина');
      setInBody('Добрий день, порахуйте будь ласка');
      setInAttachments([PRESET_ATTACHMENTS[0]]);
    } else if (type === 'urgent') {
      setInSenderName('Вадим Ткаченко (БЦ Парус-2)');
      setInSenderEmail('v.tkachenko@parus-bc.ua');
      setInSubject('ТЕРМІНОВО: Протікання стояка опалення на 4 поверсі!');
      setInBody(
        'Доброго дня! У нашому крилі, де ваша бригада минулого тижня монтувала гребінку опалення, зараз почало підтікати зʼєднання на 4 поверсі! Просимо негайно направити майстра, бо може затопити серверну кімнату!'
      );
      setInAttachments([PRESET_ATTACHMENTS[3]]);
    } else {
      setInSenderName('Андрій Мельничук (ТОВ АгроПром)');
      setInSenderEmail('a.melnichuk@agroprom.ua');
      setInSubject('Потрібен електромонтаж виробничого цеху 650 м² у м. Бровари');
      setInBody(
        'Вітаємо! Плануємо запуск нового цеху площею 650 м² у Броварах. Потрібен комплексний електромонтаж: введення 150 кВт, збирання ВРЩ, прокладка силових ліній до верстатів та промислове освітлення. Хотіли б стартувати роботи через 3 тижні. Підкажіть умови виїзду інженера на обʼєкт?'
      );
      setInAttachments([]);
    }
  };

  const applyPhoneReplyPreset = (type: 'forward' | 'promise' | 'question') => {
    const clientEmail = selectedReplyThread?.clientEmail || '';
    if (type === 'forward') {
      setReplyToEmail('zakaz@kabel-postach.ua');
      setReplyBody(
        'Колеги, пересилаю запит клієнта. Перевірте, будь ласка, наявність кабелю ВВГнг 3х2.5 та автоматики Schneider на завтра і скиньте актуальний рахунок.'
      );
    } else if (type === 'promise') {
      setReplyToEmail(clientEmail);
      setReplyBody(
        'Добрий день! Я зараз на обʼєкті, перевірю заміри й відпишу вам о 16:00.'
      );
    } else {
      setReplyToEmail(clientEmail);
      setReplyBody(
        'Добрий день! Підкажіть, будь ласка, чи є у вас готовий проєкт у форматі DWG або PDF та яка точна адреса обʼєкта?'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Симулятор Gmail (Тестування Gemini API та 3 правил)
              </h2>
              <p className="text-xs text-slate-500">
                Імітація вхідних листів, відповідей із телефону та пожвавлення старих ланцюжків.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити симулятор"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 bg-slate-50 border-b border-slate-200 flex gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('incoming')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'incoming'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <MailPlus className="w-3.5 h-3.5" />
            <span>1. Новий вхідний лист</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('phone_reply');
              if (selectedReplyThread && !replyToEmail) {
                setReplyToEmail(selectedReplyThread.clientEmail);
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'phone_reply'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>2. Відповідь із телефону (Правило 2)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('revive')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'revive'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>3. Старий ланцюжок (Правило 3)</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'incoming' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSimulateIncoming({
                  senderName: inSenderName,
                  senderEmail: inSenderEmail,
                  subject: inSubject,
                  body: inBody,
                  attachments: inAttachments,
                });
              }}
              className="space-y-4"
            >
              {/* Presets */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500">
                  Швидкі пресети для перевірки:
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyIncomingPreset('rule1')}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium hover:bg-amber-100/70 transition-colors cursor-pointer"
                  >
                    Тест Правила 1: «Добрий день, порахуйте будь ласка» + koshtorys_zhk.xlsx
                  </button>
                  <button
                    type="button"
                    onClick={() => applyIncomingPreset('urgent')}
                    className="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-medium hover:bg-red-100/70 transition-colors cursor-pointer"
                  >
                    Термінова аварія на обʼєкті
                  </button>
                  <button
                    type="button"
                    onClick={() => applyIncomingPreset('leads')}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium hover:bg-emerald-100/70 transition-colors cursor-pointer"
                  >
                    Новий запит на електромонтаж
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Імʼя відправника
                  </label>
                  <input
                    type="text"
                    required
                    value={inSenderName}
                    onChange={(e) => setInSenderName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email відправника
                  </label>
                  <input
                    type="email"
                    required
                    value={inSenderEmail}
                    onChange={(e) => setInSenderEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Тема листа
                </label>
                <input
                  type="text"
                  required
                  value={inSubject}
                  onChange={(e) => setInSubject(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Текст листа
                </label>
                <textarea
                  rows={4}
                  required
                  value={inBody}
                  onChange={(e) => setInBody(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                />
              </div>

              {/* Attachments selector */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>Імітовані вкладення (передаються в Gemini API):</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {PRESET_ATTACHMENTS.map((preset) => {
                    const active = inAttachments.some(
                      (a) => a.filename === preset.filename
                    );
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => togglePresetAttachment(preset)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-50 border-blue-400 text-blue-900 font-medium'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {active ? (
                          <Trash2 className="w-3 h-3 text-blue-700" />
                        ) : (
                          <Plus className="w-3 h-3" />
                        )}
                        <span className="font-mono text-[11px]">
                          {preset.filename}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Gemini аналізує лист...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      <span>Надіслати вхідний лист</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'phone_reply' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!selectedReplyThread) return;
                onSimulatePhoneReply({
                  threadId: selectedReplyThread.threadId,
                  toEmail: replyToEmail,
                  body: replyBody,
                });
              }}
              className="space-y-4"
            >
              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 text-xs text-blue-900">
                <strong>Правило 2 (Розумна вихідна синхронізація):</strong> Якщо <em>Кому</em> відрізняється від email клієнта — це пересилання (статус не змінюється). Якщо <em>Кому</em> збігається з клієнтом — Gemini перевіряє намір (питання → «Очікуємо відповідь», обіцянка відписати → «В роботі»).
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Оберіть існуючий ланцюжок
                </label>
                <select
                  value={selectedReplyThread?.threadId || ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setReplyThreadId(nextId);
                    const found = threads.find((t) => t.threadId === nextId);
                    if (found) setReplyToEmail(found.clientEmail);
                  }}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                >
                  {threads.map((t) => (
                    <option key={t.threadId} value={t.threadId}>
                      {t.threadId} · {t.subject} ({t.clientEmail})
                    </option>
                  ))}
                </select>
              </div>

              {/* Presets */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500">
                  Швидкі пресети Правила 2:
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyPhoneReplyPreset('forward')}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium hover:bg-amber-100/70 transition-colors cursor-pointer"
                  >
                    Переслати постачальнику
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPhoneReplyPreset('promise')}
                    className="px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium hover:bg-blue-100/70 transition-colors cursor-pointer"
                  >
                    Обіцянка клієнту: «Я на обʼєкті, відпишу о 16:00»
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPhoneReplyPreset('question')}
                    className="px-2.5 py-1.5 rounded-lg bg-violet-50 border border-violet-200 text-violet-900 text-xs font-medium hover:bg-violet-100/70 transition-colors cursor-pointer"
                  >
                    Запитання клієнту (→ Очікуємо відповідь)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Кому (To) — email клієнта: <span className="font-mono text-slate-500">{selectedReplyThread?.clientEmail}</span>
                </label>
                <input
                  type="email"
                  required
                  value={replyToEmail}
                  onChange={(e) => setReplyToEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Текст вихідного листа з Gmail App
                </label>
                <textarea
                  rows={4}
                  required
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedReplyThread}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Перевірка наміру через Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Синхронізувати вихідний лист</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'revive' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!selectedReviveThread) return;
                onSimulateReviveThread({
                  threadId: selectedReviveThread.threadId,
                  senderName: selectedReviveThread.clientName,
                  senderEmail: selectedReviveThread.clientEmail,
                  body: reviveBody,
                  attachments: [],
                });
              }}
              className="space-y-4"
            >
              <div className="bg-violet-50/70 border border-violet-200 rounded-xl p-3 text-xs text-violet-950">
                <strong>Правило 3 (Переоцінка «ожилих» ланцюжків):</strong> Коли клієнт пише у завершений або старіший за 7 днів ланцюжок, Gemini заново класифікує нове повідомлення без привʼязки до старої категорії, скидає статус на «Новий», піднімає картку вгору та скидає відповідального, якщо категорія змінилася.
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Оберіть завершений або старий ланцюжок
                </label>
                <select
                  value={selectedReviveThread?.threadId || ''}
                  onChange={(e) => setReviveThreadId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                >
                  {oldOrCompletedThreads.map((t) => (
                    <option key={t.threadId} value={t.threadId}>
                      {t.threadId} · [{CATEGORIES[t.category].shortLabel}] {t.subject} ({formatRelativeTimeUk(t.updatedAt)})
                    </option>
                  ))}
                </select>
              </div>

              {selectedReviveThread && (
                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
                  <span>
                    Поточна категорія: <strong>{CATEGORIES[selectedReviveThread.category].label}</strong>
                  </span>
                  <span>
                    Відповідальний: <strong>{selectedReviveThread.assigneeId || 'Нічий'}</strong>
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Нове повідомлення клієнта в цей же threadId
                </label>
                <textarea
                  rows={4}
                  required
                  value={reviveBody}
                  onChange={(e) => setReviveBody(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedReviveThread}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Переоцінка через Gemini API...</span>
                    </>
                  ) : (
                    <>
                      <History className="w-3.5 h-3.5" />
                      <span>Надіслати у старий ланцюжок</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
