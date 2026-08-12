import 'dotenv/config';
import { app } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { startEmailWorker } from './jobs/email.worker';

app.listen(env.PORT, () => {
  logger.info(`Server listening on http://localhost:${env.PORT} [${env.NODE_ENV}]`);
});

// Runs in-process for now — split into a separate worker process in Phase 15/16 if
// email volume ever warrants it independently scaling from the API.
startEmailWorker();
