import express from 'express';
import { scheduleJob, RecurrenceRule } from 'node-schedule';
import { getLogger } from '../../config/loggerConfig';
import { ResourceHandler } from '../../resource-response-handling/resourceResponseHandler';
import { getJson } from '../../http/httpClient';

const log = getLogger('quoteRoutes');
const router: express.Router = express.Router();
// ZenQuotes — free, no API key required. https://zenquotes.io/
// Response shape: Array<{ q: string; a: string; h: string }>
const basePath = 'https://zenquotes.io/api';

let selectedQuote: { text: string; author: string };
let quoteNumber: number = 0;
let quoteList: Array<{ text: string; author: string }> = [];
let scheduledJob: ReturnType<typeof scheduleJob>;

// Scheduler is started explicitly by server.ts after HTTP server is up

// Endpoint to get the currently set quote
router.get('/inspirational-quotes', async (_req, res) => {
  const requestId = (res.locals['requestId'] as string | undefined) ?? 'unknown';
  log.info(() => `[${requestId}] Received request for inspirational quotes`);
  try {
    if (!quoteList.length || !selectedQuote) {
      await fetchAndCacheQuotes();
    }
    res.status(200).send(selectedQuote);
  } catch (err: unknown) {
    log.error(() => `[${requestId}] Failed to retrieve quote: ${String(err)}`);
    res.status(502).send(ResourceHandler.returnError('Failed to retrieve quote', err, 502));
  }
});

// Fetch a list of quotes from ZenQuotes and cache them.
// /quotes returns 50 random quotes per call.
async function fetchAndCacheQuotes(): Promise<void> {
  log.info(() => `Fetching quotes from ${basePath}/quotes...`);
  const { body } = await getJson<Array<{ q: string; a: string }>>(`${basePath}/quotes`);
  if (!Array.isArray(body) || body.length === 0) {
    throw new Error('Unexpected response structure from ZenQuotes');
  }
  quoteList = body.map((q) => ({
    text: q.q,
    author: q.a || 'Unknown',
  }));
  setQuote();
}

// Refresh the currently selected quote
function setQuote(): void {
  log.info(() => `Refreshing quote of the day. Total quotes available: ${quoteList.length}`);
  if (quoteList.length > 0) {
    quoteNumber = Math.floor(Math.random() * quoteList.length);
    selectedQuote = quoteList[quoteNumber];
    log.info(() => `Selected quote: ${selectedQuote.text} - ${selectedQuote.author}`);
  }
}

// Setup scheduler
function setupScheduler(): void {
  const rule = new RecurrenceRule();
  rule.hour = 0;
  rule.minute = 0;

  scheduledJob = scheduleJob(rule, async () => {
    try {
      await fetchAndCacheQuotes();
    } catch (err: unknown) {
      log.error(() => `Scheduled quote refresh failed: ${String(err)}`);
    }
  });
}

export function startScheduler(): void {
  setupScheduler();
}

export function cancelScheduler(): void {
  scheduledJob?.cancel();
}

export default router;
