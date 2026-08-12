import swaggerJsdoc from 'swagger-jsdoc';
import { API_PREFIX } from './constants';

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'PERN E-Commerce API',
      version: '0.1.0',
      description: 'API documentation for the PERN e-commerce backend.',
    },
    servers: [{ url: API_PREFIX }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  // Route files carry the @openapi JSDoc blocks; picked up incrementally as they're added.
  // app.ts is included too — the Stripe webhook route lives there (needs a raw body
  // parser ahead of express.json(), see the comment in app.ts), not in routes/.
  apis: ['./src/routes/*.routes.ts', './src/app.ts'],
});
