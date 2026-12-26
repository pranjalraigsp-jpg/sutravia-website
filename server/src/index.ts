import { createApp } from './app.js';
import { loadEnvFileIfPresent, parseAppConfig } from './config/env.js';
import { createLogger } from './middleware/logger.js';

loadEnvFileIfPresent();

let config;
try {
  config = parseAppConfig(process.env);
} catch (err) {
  console.error(err instanceof Error ? err.message : 'Invalid environment configuration');
  process.exit(1);
}

const logger = createLogger(config.nodeEnv);
const { app, db } = createApp(config, { logger });

const server = app.listen(config.port, () => {
  logger.info(
    { port: config.port, env: config.nodeEnv },
    'Sutravia backend server listening'
  );
});

function shutdown(signal: string): void {
  logger.info({ signal }, 'Shutting down server');
  server.close(() => {
    void db.close().finally(() => process.exit(0));
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
