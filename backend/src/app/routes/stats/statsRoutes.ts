/**
 * @fileoverview This file defines the routes for fetching COVID-19 statistics.
 * It uses the `express` framework to define various endpoints that interact with
 * an external API to retrieve COVID-19 data.
 */

import express from 'express';
import { getLogger } from '../../config/loggerConfig';
import { ResourceHandler } from '../../resource-response-handling/resourceResponseHandler';
import { getJson } from '../../http/httpClient';
import { validateCountry, validateDays, ValidationError } from '../../utils/inputValidation';
import { upstreamStatus } from '../../utils/errorUtils';

const log = getLogger('statsRoutes');
const router: express.Router = express.Router();

const basePath = 'https://disease.sh';

/**
 * Health check endpoint to verify if the application is running.
 * @route GET /health
 * @returns {Object} 200 - Application status
 */
router.get('/health', (_req, res) => {
  res
    .status(200)
    .send(ResourceHandler.returnSuccess<{ status: string }>('Application is up and running', { status: 'up' }));
});

/**
 * Endpoint to retrieve global COVID-19 statistics.
 * @route GET /all
 * @returns {Object} 200 - Global statistics
 * @returns {Object} 502/504 - Error message
 */
router.get('/all', async (_req, res) => {
  const requestId = (res.locals['requestId'] as string | undefined) ?? 'unknown';
  try {
    const { body } = await getJson<Record<string, unknown>>(`${basePath}/v3/covid-19/all?allowNull=false`);
    res.status(200).send(ResourceHandler.returnSuccess('Successfully retrieved global stats', body));
  } catch (err: unknown) {
    log.error(() => `[${requestId}] Failed to retrieve global stats: ${String(err)}`);
    const status = upstreamStatus(err);
    res.status(status).send(ResourceHandler.returnError('Failed to retrieve global stats', err, status));
  }
});

/**
 * Endpoint to retrieve COVID-19 statistics by country.
 * @route GET /country
 * @returns {Object} 200 - Country statistics
 * @returns {Object} 502/504 - Error message
 */
router.get('/country', async (_req, res) => {
  const requestId = (res.locals['requestId'] as string | undefined) ?? 'unknown';
  log.info(() => `[${requestId}] API call - ${basePath}/v3/covid-19/countries?sort=country`);
  try {
    const { body } = await getJson<unknown[]>(`${basePath}/v3/covid-19/countries?sort=country`);
    assertArray(body, '/country');
    res.status(200).send(ResourceHandler.returnSuccess('Successfully retrieved country stats', body));
  } catch (err: unknown) {
    log.error(() => `[${requestId}] Failed to retrieve country stats: ${String(err)}`);
    const status = upstreamStatus(err);
    res.status(status).send(ResourceHandler.returnError('Failed to retrieve country stats', err, status));
  }
});

/**
 * Endpoint to retrieve historical COVID-19 statistics for a specific country.
 * @route GET /historical
 * @query {string} country - The country to retrieve historical data for
 * @query {number} days - The number of days to retrieve data for
 * @returns {Object} 200 - Historical statistics
 * @returns {Object} 502/504 - Error message
 */
router.get('/historical', async (req, res) => {
  const requestId = (res.locals['requestId'] as string | undefined) ?? 'unknown';
  let country: string;
  let days: number;
  try {
    country = validateCountry(req.query.country);
    days = validateDays(req.query.days);
  } catch (e) {
    if (e instanceof ValidationError) {
      return res.status(400).send(ResourceHandler.returnError(e.message, null, 400));
    }
    throw e;
  }

  try {
    const { body } = await getJson<unknown[]>(
      `${basePath}/v3/covid-19/historical/${encodeURIComponent(country)}?lastdays=${days}`
    );
    assertArray(body, '/historical');
    res.status(200).send(ResourceHandler.returnSuccess('Successfully retrieved historical stats', body));
  } catch (err: unknown) {
    log.error(() => `[${requestId}] Failed to retrieve historical stats: ${String(err)}`);
    const status = upstreamStatus(err);
    res.status(status).send(ResourceHandler.returnError('Failed to retrieve historical stats', err, status));
  }
});

/**
 * Endpoint to retrieve COVID-19 statistics by continent.
 * @route GET /continents
 * @returns {Object} 200 - Continent statistics
 * @returns {Object} 502/504 - Error message
 */
router.get('/continents', async (_req, res) => {
  const requestId = (res.locals['requestId'] as string | undefined) ?? 'unknown';
  try {
    const { body } = await getJson<unknown[]>(`${basePath}/v3/covid-19/continents?sort`);
    assertArray(body, '/continents');
    res.status(200).send(ResourceHandler.returnSuccess('Successfully retrieved continent stats', body));
  } catch (err: unknown) {
    log.error(() => `[${requestId}] Failed to retrieve continent stats: ${String(err)}`);
    const status = upstreamStatus(err);
    res.status(status).send(ResourceHandler.returnError('Failed to retrieve continent stats', err, status));
  }
});

/**
 * Utility function that asserts the response data is an array.
 * Logs an error and throws if data is not an array.
 * @param {unknown} data - The response data to check
 * @param {string} context - The route context for logging
 */
function assertArray(data: unknown, context: string): asserts data is unknown[] {
  if (!Array.isArray(data)) {
    log.error(() => `${context}: upstream returned non-array: ${JSON.stringify(data)}`);
    throw new Error(`Unexpected upstream response shape for ${context}`);
  }
}

export default router;
