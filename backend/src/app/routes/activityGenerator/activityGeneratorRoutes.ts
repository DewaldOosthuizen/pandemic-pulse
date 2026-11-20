import express from 'express';
import { getLogger } from '../../config/loggerConfig';
import { ResourceHandler } from '../../resource-response-handling/resourceResponseHandler';
import { getJson } from '../../http/httpClient';
import { validateParticipants, validateActivityType, ValidationError } from '../../utils/inputValidation';
import { upstreamStatus } from '../../utils/errorUtils';

const log = getLogger('activityGeneratorRoutes');
const router: express.Router = express.Router();

const basePath = 'www.boredapi.com';

interface ActivityResponse {
  activity: string;
  type: string;
  participants: number;
  price: number;
  key: string;
}

router.get('/generate', async (req, res) => {
  const requestId = (res.locals['requestId'] as string | undefined) ?? 'unknown';
  log.info(() => `[${requestId}] Received request to generate activity`);
  let participants: number;
  try {
    participants = validateParticipants(req.query.participants);
  } catch (e) {
    if (e instanceof ValidationError) {
      return res.status(400).send(ResourceHandler.returnError(e.message, null, 400));
    }
    throw e;
  }

  let url = `https://${basePath}/api/activity?participants=${participants}`;

  if (req.query.type) {
    let activityType: string;
    try {
      activityType = validateActivityType(req.query.type);
    } catch (e) {
      if (e instanceof ValidationError) {
        return res.status(400).send(ResourceHandler.returnError(e.message, null, 400));
      }
      throw e;
    }
    url += `&type=${encodeURIComponent(activityType)}`;
  }

  try {
    const { body } = await getJson<ActivityResponse>(encodeURI(url));
    res.status(200).send(ResourceHandler.returnSuccess('Successfully retrieved activity', body));
  } catch (err: unknown) {
    log.error(() => `[${requestId}] Failed to retrieve activity: ${String(err)}`);
    const status = upstreamStatus(err);
    res.status(status).send(ResourceHandler.returnError('Failed to generate activity', err, status));
  }
});

export default router;
