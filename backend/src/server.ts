import { env } from './config/env';
import { connectDatabase, connectRedis, disconnectDatabase, disconnectRedis, logger } from './config/database';
import createApp from './app';

const startServer = async (): Promise<void> => {
  // Connect to database and Redis
  await connectDatabase();
  await connectRedis();

  const app = createApp();
  const port = env.PORT;

  const server = app.listen(port, () => {
    logger.info(`HMIS Backend running on port ${port} in ${env.NODE_ENV} mode`);
    logger.info(`API available at http://localhost:${port}${env.API_PREFIX}`);
    logger.info(`Health check at http://localhost:${port}/health`);
  });

  // ─── Graceful Shutdown ────────────────────────────────────────────────────────
  const gracefulShutdown = async (signal: string): Promise<void> => {
    logger.info(`Received ${signal}. Starting graceful shutdown...`);

    server.close(async () => {
      logger.info('HTTP server closed');
      await disconnectDatabase();
      await disconnectRedis();
      logger.info('Graceful shutdown complete');
      process.exit(0);
    });

    // Force shutdown after 30 seconds
    setTimeout(() => {
      logger.error('Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 30000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
  });
};

startServer().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});
