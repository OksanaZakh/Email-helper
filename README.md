# Email Helper: AI shared inbox for a construction company

A prototype of an AI dashboard for a small construction and installation company that answers all clients and suppliers from one shared mailbox. Gemini reads each new email, sorts it, sets a priority, writes a short summary and prepares a draft reply that a manager can edit and send.

The UI and the AI output are in Ukrainian, because the target users are a Ukrainian team.

## The problem

In a shared inbox the same few people answer estimate requests, supplier invoices, urgent site issues and spam. Emails get lost, two managers answer the same client, and short emails with drawings attached often get a useless reply like "please send us the details".

## What it does

- **Sorts every new email** into one of six queues: urgent, leads, active projects, suppliers, finance, spam. Each email gets a priority from 1 to 10, a one-line summary and the reason for the decision.
- **Drafts a reply** based on the company's own knowledge base (company description, working hours and site visits, what is needed for an estimate, tone and strict rules). It never invents prices that are not in the knowledge base.
- **Business rules on top of the model**, checked in code and not only in the prompt:
  - *Short email with files* (fewer than 30 words plus a PDF, Excel, DWG or image): the reply must confirm the exact files and say they went to the estimating team. It must not ask for files again, and the priority is at least 6.
  - *Revived thread* (closed, or quiet for more than 7 days): the new message is classified on its own, not by the old category.
- **Tracks who has the ball.** When a manager sends a reply, a second AI call reads the intent and moves the thread to "waiting for client" or "in progress".
- **Regenerates a draft** on request, with the same rules.
- **Admin panel** for the knowledge base and the team, a Gmail simulator to test incoming emails, replies by phone and revived threads.

## How it is built

- React 19 + Vite + Tailwind on the front end, a small Express server (`server.ts`) on the back end.
- All Gemini calls run on the server through `@google/genai`, so the API key never reaches the browser.
- Structured output with a JSON response schema; the server validates the category against an allow-list and retries temporary errors.
- State is kept in the browser (localStorage). There is no real Gmail connection yet: the simulator stands in for it.

The first version was generated with Google AI Studio and then refined by hand: business rules, prompts and thread states.

## Run locally

Prerequisites: Node.js 22+

```bash
npm install
cp .env.example .env.local   # then set GEMINI_API_KEY
npm run dev                  # http://localhost:3000
```

## Next steps

- Real Gmail sync (OAuth, push notifications) instead of the simulator
- A database instead of localStorage, and per-user access
- An evaluation set of real (anonymised) emails to measure classification quality
