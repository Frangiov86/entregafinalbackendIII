// ------------------------------------------------------------
// src/docs/swagger.js
// - Genera el spec OpenAPI 3.0 a partir de archivos YAML/JS.
// - Apunta a todos los YAML dentro de src/docs/*.yaml
// - Define servidores: local y relativo (Docker/Prod).
// ------------------------------------------------------------
import swaggerJSDoc from 'swagger-jsdoc';
import path from 'path';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'AdoptMe API',
      version: '1.0.0',
      description: 'Documentación de la API. Incluye módulo Users.'
    },
    servers: [
      { url: 'http://localhost:8080', description: 'Local' },
      { url: '/', description: 'Relativo (Docker/Prod)' }
    ]
  },
  // Buscamos archivos YAML dentro de src/docs
  apis: [path.resolve('src/docs/*.yaml')],
};

const swaggerSpec = swaggerJSDoc(options);
export default swaggerSpec;
