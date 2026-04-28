import express, { Application } from 'express';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';
import postsRoutes from './routes/posts.routes';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import { queueService } from './services/queue.service';
import { cacheService } from './services/cache.service';

export function createApp(): Application {
  const app = express();

  app.use(express.json());

  // Healthcheck simples + status da fila/cache (útil em monitoramento)
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      uptime: process.uptime(),
      queue: queueService.getStats(),
      cache: cacheService.stats(),
    });
  });

  // Swagger UI
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customSiteTitle: 'API de Likes - Docs',
    }),
  );
  app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));

  // Rotas da aplicação
  app.use('/posts', postsRoutes);

  // Redirect raiz pra docs (conveniência)
  app.get('/', (_req, res) => res.redirect('/api/docs'));

  // 404 + handler de erros
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
