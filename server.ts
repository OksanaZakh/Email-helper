import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

interface AttachmentInput {
  filename: string;
  mimeType: string;
  size: string;
}

interface KnowledgeBaseInput {
  companyDescription: string;
  workingHoursAndVisit: string;
  estimationRequirements: string;
  strictRulesAndTone: string;
}

interface MessageHistoryInput {
  from: string;
  body: string;
  direction: string;
}

const VALID_CATEGORIES = ['urgent', 'leads', 'active', 'suppliers', 'finance', 'spam'] as const;
type CategoryId = (typeof VALID_CATEGORIES)[number];

const DOCUMENT_EXTENSIONS = ['.pdf', '.xlsx', '.xls', '.docx', '.doc', '.dwg', '.dxf', '.jpg', '.jpeg', '.png', '.webp'];

function getWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function hasTechnicalOrImageAttachment(attachments: AttachmentInput[]): boolean {
  return attachments.some((att) => {
    const lower = att.filename.toLowerCase();
    const mime = att.mimeType.toLowerCase();
    return (
      DOCUMENT_EXTENSIONS.some((ext) => lower.endsWith(ext)) ||
      mime.startsWith('image/') ||
      mime.includes('pdf') ||
      mime.includes('spreadsheet') ||
      mime.includes('excel') ||
      mime.includes('wordprocessing') ||
      mime.includes('dwg') ||
      mime.includes('acad')
    );
  });
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const isRetryable = !status || status >= 500 || status === 429;
      if (!isRetryable || attempt === maxRetries) {
        break;
      }
      const delayMs = 400 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof Error && err.message === 'MISSING_API_KEY') {
    return {
      status: 500,
      message: 'API-ключ Gemini не налаштовано. Перевірте GEMINI_API_KEY у Settings > Secrets.',
    };
  }
  const errObj = err as { status?: number; message?: string };
  const status = errObj?.status || 500;
  const rawMessage = errObj?.message || 'Невідома помилка Gemini API';

  if (status === 403 || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Доступ до Gemini API відхилено (403). Перевірте коректність ключа у Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Перевищено ліміт запитів Gemini API (429). Спробуйте трохи пізніше або перевірте квоту.',
    };
  }
  return {
    status,
    message: `Помилка Gemini API: ${rawMessage}`,
  };
}

function buildKnowledgeBasePrompt(kb: KnowledgeBaseInput): string {
  return `БАЗА ЗНАНЬ КОМПАНІЇ (ОБОВ'ЯЗКОВО ВРАХОВУВАТИ):
1. Про компанію та послуги: ${kb.companyDescription}
2. Графік роботи та умови виїзду замірника: ${kb.workingHoursAndVisit}
3. Дані, які потрібні для прорахунку: ${kb.estimationRequirements}
4. Жорсткі правила та тон спілкування: ${kb.strictRulesAndTone}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
      model: MODEL_NAME,
    });
  });

  app.post('/api/gemini/analyze-email', async (req, res) => {
    try {
      const {
        subject = '',
        body = '',
        senderName = '',
        senderEmail = '',
        attachments = [],
        knowledgeBase,
        isRevivedThread = false,
        previousCategory = null,
        threadHistory = [],
      } = req.body as {
        subject: string;
        body: string;
        senderName: string;
        senderEmail: string;
        attachments: AttachmentInput[];
        knowledgeBase: KnowledgeBaseInput;
        isRevivedThread?: boolean;
        previousCategory?: string | null;
        threadHistory?: MessageHistoryInput[];
      };

      const ai = getAiClient();
      const wordCount = getWordCount(body);
      const hasImportantAttachment = hasTechnicalOrImageAttachment(attachments);
      const rule1Triggered = wordCount < 30 && hasImportantAttachment;

      const attachmentsText =
        attachments.length > 0
          ? attachments.map((a) => `- ${a.filename} (MIME: ${a.mimeType}, розмір: ${a.size})`).join('\n')
          : 'Немає вкладень.';

      const historyBlock =
        !isRevivedThread && threadHistory.length > 0
          ? `\nПОПЕРЕДНЯ ІСТОРІЯ ЛИСТУВАННЯ:\n${threadHistory
              .map((m) => `[${m.direction}] ${m.from}: ${m.body}`)
              .join('\n')}`
          : '';

      const rule3Instruction = isRevivedThread
        ? `\nУВАГА — СПРАЦЮВАЛО ПРАВИЛО 3 (ПЕРЕОЦІНКА «ОЖИЛОГО» ЛАНЦЮЖКА):
Цей ланцюжок раніше був закритий (Завершено) або неактивний понад 7 днів (попередня категорія була: "${previousCategory || 'невідома'}").
Ти ОБОВ'ЯЗКОВО маєш класифікувати САМЕ ЦЕ НОВЕ ПОВІДОМЛЕННЯ незалежно, БЕЗ прив'язки до старої категорії! Якщо суть нового листа інша (наприклад, був фінансовий акт, а тепер новий запит на монтаж), зміни категорію на відповідну новій темі.`
        : '';

      const rule1Instruction = rule1Triggered
        ? `\nУВАГА — СПРАЦЮВАЛО ПРАВИЛО 1 (КОРОТКИЙ ЛИСТ ІЗ ВКЛАДЕННЯМИ, ${wordCount} слів < 30):
1. КАТЕГОРИЧНО ЗАБОРОНЕНО просити клієнта «надіслати деталі, креслення чи файли», оскільки файли вже прикріплені!
2. У чернетці відповіді ОБОВ'ЯЗКОВО підтверди отримання конкретних файлів (назви: ${attachments.map((a) => a.filename).join(', ')}) та повідом, що вони передані інженерному/кошторисному відділу на ознайомлення та прорахунок.
3. Вистав requiresFileReview = true та priority НЕ НИЖЧЕ 6 (від 6 до 10).`
        : '';

      const systemInstruction = `Ти — ШІ-координатор спільної пошти будівельно-монтажної компанії (office@budmontazh.ua).
Мова всіх відповідей та полів: ВИКЛЮЧНО українська.

${buildKnowledgeBasePrompt(knowledgeBase)}

КАТЕГОРІЇ ДЛЯ КЛАСИФІКАЦІЇ (вибери рівно одну):
- "urgent": Термінові / Проблемні (аварії, протікання, рекламації, скарги, зриви термінів, зупинка робіт).
- "leads": Нові потенційні замовлення (запити на прорахунок, нові об'єкти, проєкти, креслення, кошториси).
- "active": Уточнення по поточних об'єктах (листування з активними клієнтами, виконробами, заїзд бригад, графіки).
- "suppliers": Постачальники та логістика (прайси, матеріали, кабельна продукція, доставки, затримки поставок).
- "finance": Фінанси та документи (рахунки-фактури, акти виконаних робіт, договори, оплати, бухгалтерія).
- "spam": Спам, реклама, неважливе (холодні розсилки, SEO, маркетинг, пропозиції без відношення до будівельних задач компанії).

ШКАЛА ПРІОРИТЕТУ (1–10):
- 9–10: Критичні аварії, рекламації, зриви термінів.
- 6–8: Нові гарячі ліди з файлами/кресленнями, важливі уточнення по поточних об'єктах на завтра, затримки важливих поставок.
- 4–5: Планова бухгалтерія, стандартні запити.
- 1–3: Інформаційні листи, спам (1).

ОБОВ'ЯЗКОВІ ПРАВИЛА:
- Ніколи не вигадуй точні ціни, тарифи або знижки, яких немає в Базі знань.
- У чернетці звертайся ввічливо, професійно, по-діловому українською мовою.
- Якщо це спам ("spam"), чернетка може бути порожньою або короткою відміткою, що відповідь не потрібна.${rule1Instruction}${rule3Instruction}`;

      const prompt = `Проаналізуй вхідний лист та підготуй структуровану відповідь:
Відправник: ${senderName} <${senderEmail}>
Тема: ${subject}
Кількість слів у тексті: ${wordCount}
Метадані вкладень:
${attachmentsText}

Текст листа:
"""
${body}
"""${historyBlock}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                category: {
                  type: Type.STRING,
                  description: 'One of: urgent, leads, active, suppliers, finance, spam',
                },
                priority: {
                  type: Type.INTEGER,
                  description: 'Priority score from 1 to 10',
                },
                aiSummary: {
                  type: Type.STRING,
                  description: 'Concise 1-line summary in Ukrainian (max 110 characters)',
                },
                requiresFileReview: {
                  type: Type.BOOLEAN,
                  description: 'True if attachments require manual engineering/file review (Rule 1)',
                },
                draftReply: {
                  type: Type.STRING,
                  description: 'Ready-to-edit Ukrainian draft reply to the sender',
                },
                reasoning: {
                  type: Type.STRING,
                  description: 'Short Ukrainian explanation of why this category and priority were chosen',
                },
              },
              required: ['category', 'priority', 'aiSummary', 'requiresFileReview', 'draftReply', 'reasoning'],
            },
          },
        })
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        category: string;
        priority: number;
        aiSummary: string;
        requiresFileReview: boolean;
        draftReply: string;
        reasoning: string;
      };

      const safeCategory: CategoryId = VALID_CATEGORIES.includes(parsed.category as CategoryId)
        ? (parsed.category as CategoryId)
        : 'leads';

      let safePriority = Math.max(1, Math.min(10, Math.round(Number(parsed.priority) || 5)));
      let safeRequiresFileReview = Boolean(parsed.requiresFileReview);

      if (rule1Triggered) {
        safeRequiresFileReview = true;
        safePriority = Math.max(6, safePriority);
      }

      res.json({
        category: safeCategory,
        priority: safePriority,
        aiSummary: parsed.aiSummary || subject,
        requiresFileReview: safeRequiresFileReview,
        draftReply: parsed.draftReply || '',
        reasoning: parsed.reasoning || '',
        rule1Applied: rule1Triggered,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/gemini/intent-check', async (req, res) => {
    try {
      const {
        threadSubject = '',
        clientEmail = '',
        toEmail = '',
        messageBody = '',
        currentStatus = 'in_progress',
        knowledgeBase,
      } = req.body as {
        threadSubject: string;
        clientEmail: string;
        toEmail: string;
        messageBody: string;
        currentStatus: 'new' | 'in_progress' | 'waiting' | 'completed';
        knowledgeBase: KnowledgeBaseInput;
      };

      const normalizedClient = clientEmail.trim().toLowerCase();
      const normalizedTo = toEmail.trim().toLowerCase();

      // Rule 2 part 1: Forwarded / sent to third party (not client)
      if (normalizedTo && normalizedClient && normalizedTo !== normalizedClient) {
        return res.json({
          direction: 'forwarded',
          nextStatus: currentStatus,
          intent: 'third_party_forward',
          explanation: `Лист надіслано сторонньому отримувачу (${toEmail}), а не клієнту (${clientEmail}). Повідомлення додано в історію як пересилання, статус картки залишився без змін.`,
        });
      }

      // Rule 2 part 2: Sent to client -> Gemini Intent Check
      const ai = getAiClient();
      const systemInstruction = `Ти — аналітик намірів вихідних листів у системі будівельно-монтажної компанії.
Проаналізуй вихідний лист, який менеджер надіслав клієнту з телефону (Gmail App), і визнач, як має змінитися статус картки згідно з Правилом 2:

ПРАВИЛО 2:
- Якщо менеджер поставив клієнту конкретне запитання або попросив надіслати інформацію/підтвердження, і м'яч зараз на боці клієнта -> intent = "awaiting_client_answer", nextStatus = "waiting" (Очікуємо відповідь).
- Якщо менеджер пообіцяв клієнту повернутися пізніше (наприклад: «перевірю заміри й відпишу о 16:00», «я на об'єкті, наберу пізніше», «підготуємо кошторис до завтра») і м'яч залишається на боці нашої компанії -> intent = "manager_follow_up_promised", nextStatus = "in_progress" (В роботі).
- Якщо менеджер просто підтвердив отримання або фінальне закриття без запитань і без обіцянки подальшої дії -> intent = "general_update", nextStatus = "in_progress".

Контекст бази знань: ${knowledgeBase?.companyDescription || 'Будівельно-монтажна компанія'}.
Пояснення (explanation) пиши чіткою українською мовою (1-2 речення).`;

      const prompt = `Тема ланцюжка: ${threadSubject}
Поточний статус картки: ${currentStatus}
Текст вихідного листа менеджера клієнту:
"""
${messageBody}
"""`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                intent: {
                  type: Type.STRING,
                  description: 'One of: awaiting_client_answer, manager_follow_up_promised, general_update',
                },
                nextStatus: {
                  type: Type.STRING,
                  description: 'One of: waiting, in_progress',
                },
                explanation: {
                  type: Type.STRING,
                  description: 'Short Ukrainian explanation of why this status was chosen according to Rule 2',
                },
              },
              required: ['intent', 'nextStatus', 'explanation'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        intent: string;
        nextStatus: string;
        explanation: string;
      };

      const safeNextStatus = parsed.nextStatus === 'waiting' ? 'waiting' : 'in_progress';

      res.json({
        direction: 'outbound',
        nextStatus: safeNextStatus,
        intent: parsed.intent || 'general_update',
        explanation: parsed.explanation || 'Статус оновлено за результатами аналізу наміру Gemini.',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/gemini/regenerate-draft', async (req, res) => {
    try {
      const {
        threadSubject = '',
        category = 'leads',
        messages = [],
        attachments = [],
        currentDraft = '',
        mode = 'regenerate',
        knowledgeBase,
      } = req.body as {
        threadSubject: string;
        category: string;
        messages: MessageHistoryInput[];
        attachments: AttachmentInput[];
        currentDraft: string;
        mode: 'shorter' | 'formal' | 'regenerate';
        knowledgeBase: KnowledgeBaseInput;
      };

      const ai = getAiClient();

      const lastInbound = [...messages].reverse().find((m) => m.direction === 'inbound');
      const inboundWords = lastInbound ? getWordCount(lastInbound.body) : 100;
      const rule1Applies = inboundWords < 30 && hasTechnicalOrImageAttachment(attachments);

      const modeInstruction =
        mode === 'shorter'
          ? 'Зроби поточну чернетку значно лаконічнішою (3-4 чіткі речення), зберігши всю важливу суть та ввічливість.'
          : mode === 'formal'
            ? 'Перепиши поточну чернетку у більш офіційному, діловому корпоративному тоні (звертання на "Ви", офіційна будівельна лексика).'
            : 'Згенеруй новий, свіжий та якісний варіант відповіді клієнту на основі всієї історії листування.';

      const rule1Note = rule1Applies
        ? `\nВАЖЛИВО (ПРАВИЛО 1): Клієнт уже прикріпив файли (${attachments.map((a) => a.filename).join(', ')}). НЕ проси надіслати деталі чи файли — підтверди отримання конкретних файлів і зазнач, що вони передані на опрацювання/прорахунок.`
        : '';

      const systemInstruction = `Ти — старший менеджер-координатор будівельно-монтажної компанії.
Пиши відповідь ВИКЛЮЧНО українською мовою, готову до відправки клієнту (без зайвих коментарів на кшталт "Ось чернетка:").

${buildKnowledgeBasePrompt(knowledgeBase)}

ЗАДАЧА: ${modeInstruction}
ЗАБОРОНЕНО: вигадувати точні ціни, знижки чи вартість робіт, якщо їх немає в Базі знань.${rule1Note}`;

      const attachmentsInfo =
        attachments.length > 0
          ? attachments.map((a) => `${a.filename} (${a.size})`).join(', ')
          : 'немає';

      const historyText = messages
        .map((m) => `[${m.direction}] ${m.from}: ${m.body}`)
        .join('\n---\n');

      const prompt = `Тема: ${threadSubject}
Категорія: ${category}
Вкладення у ланцюжку: ${attachmentsInfo}

Історія листування:
${historyText}

Поточна чернетка:
"""
${currentDraft}
"""`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                draft: {
                  type: Type.STRING,
                  description: 'Updated Ukrainian email draft ready to send to the client',
                },
              },
              required: ['draft'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as { draft: string };
      res.json({ draft: parsed.draft || currentDraft });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Shared Inbox server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
