import statsRoutes from './routes/stats/statsRoutes';
import vaccineRoutes from './routes/vaccine/vaccineRoutes';
import newsRoutes from './routes/news/newsRoutes';
import quoteRoutes from './routes/quotes/quoteRoutes';
import express from 'express';
import activityGeneratorRoutes from './routes/activityGenerator/activityGeneratorRoutes';
import { getLogger } from './config/loggerConfig';

const log = getLogger('restRoutes');

const restRouter = express.Router();
/*
You can serve the entire frontend app as static content by copying
the bundled files into a folder called angular in the root of this project
as shown
*/
// restRouter.use('/', express.static('www'));

// log all requests
restRouter.use('/', (req, _res, next) => {
  log.info(() => `calling: ${req.originalUrl}`);
  next();
});
restRouter.use('/news', newsRoutes);
restRouter.use('/stats', statsRoutes);
restRouter.use('/vaccine', vaccineRoutes);
restRouter.use('/quotes', quoteRoutes);
restRouter.use('/activity-generator', activityGeneratorRoutes);
// restRouter.use('*', express.static('www'));

export default restRouter;
