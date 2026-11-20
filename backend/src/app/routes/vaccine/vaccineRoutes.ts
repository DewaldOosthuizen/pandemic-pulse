import express from 'express';
import { getLogger } from '../../config/loggerConfig';
import { ResourceHandler } from '../../resource-response-handling/resourceResponseHandler';
import { getJson } from '../../http/httpClient';
import { upstreamStatus } from '../../utils/errorUtils';

const log = getLogger('vaccineRoutes');
const router: express.Router = express.Router();

const basePath = 'https://disease.sh';

interface VaccineResponse {
  source: string;
  totalCandidates: string;
  phases: Array<{ phase: string; candidates: string }>;
  data: Array<Record<string, unknown>>;
}

router.get('/vaccines', async (_req, res) => {
  const requestId = (res.locals['requestId'] as string | undefined) ?? 'unknown';
  try {
    const { body } = await getJson<VaccineResponse>(`${basePath}/v3/covid-19/vaccine`);
    res.status(200).send(ResourceHandler.returnSuccess('Successfully retrieved vaccine data', body));
  } catch (err: unknown) {
    log.error(() => `[${requestId}] Failed to retrieve vaccine data: ${String(err)}`);
    const status = upstreamStatus(err);
    res.status(status).send(ResourceHandler.returnError('Failed to retrieve vaccine data', err, status));
  }
});

export default router;
