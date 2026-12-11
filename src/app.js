import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import env from './config/env.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Set TRUST_PROXY when running behind a reverse proxy so rate limiting sees real client IPs.
app.set('trust proxy', env.trustProxy);

app.use(helmet());
app.use(cors({ origin: [env.studioUrl, env.portalUrl] }));
app.use(express.json({ limit: '100kb' }));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
