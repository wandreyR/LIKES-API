import swaggerJsdoc from 'swagger-jsdoc';

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API de Likes em Posts',
      version: '1.0.0',
      description:
        'API simulando funcionalidade de likes em posts de uma rede social. ' +
        'Possui fila assíncrona para processamento dos likes, cache para leituras ' +
        'e persistência em arquivo .json.',
    },
    servers: [
      { url: 'http://localhost:3000', description: 'Servidor local' },
    ],
    components: {
      schemas: {
        Post: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'b1d4e6c1-...' },
            title: { type: 'string', example: 'Bem-vindo!' },
            content: { type: 'string', example: 'Conteúdo do post.' },
            likes: { type: 'integer', example: 42 },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Like: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            postId: { type: 'string' },
            userId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.ts', './dist/routes/*.js'],
});
