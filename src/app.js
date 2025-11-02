// ------------------------------------------------------------
// src/app.js
// - Crea y configura la app de Express.
// - Carga variables desde .ENV/.env con dotenv.
// - Conecta a Mongo con Mongoose (si no hay conexión ya abierta).
// - Inyecta middlewares (JSON, cookies, logger).
// - Monta routers existentes del proyecto.
// - Expone Swagger UI en /api/docs y el spec JSON en /api/docs.json.
// - Exporta "app" SIN hacer .listen() para que los tests usen Supertest.
// ------------------------------------------------------------

import express from 'express';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

// Routers del proyecto
import usersRouter from './routes/users.router.js';
import petsRouter from './routes/pets.router.js';
import adoptionsRouter from './routes/adoption.router.js';
import sessionsRouter from './routes/sessions.router.js';
import mocksRouter from './routes/mocks.router.js';

// Logger
import { addLogger } from './utils/logger.js';

// Swagger UI + Spec
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './docs/swagger.js';

// 1) Cargar variables de entorno ANTES de usarlas
dotenv.config({ path: process.env.DOTENV_PATH || '.ENV' });

// 2) Crear la app
const app = express();

// 3) Middlewares básicos
app.use(express.json());
app.use(cookieParser());
app.use(addLogger);

// 4) Swagger UI y JSON del spec (una sola vez)
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// 👉 Endpoint para tests (Supertest) del spec en JSON
app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));

// 5) Routers del proyecto
app.use('/api/users', usersRouter);
app.use('/api/pets', petsRouter);
app.use('/api/adoptions', adoptionsRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/mocks', mocksRouter);

// 6) Conexión a Mongo (si no hay ya)
const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017/adoptme';
mongoose.set('strictQuery', true);
if (mongoose.connection.readyState === 0) {
  mongoose
    .connect(MONGO_URL)
    .then(() => console.log('[Mongo] Conectado:', MONGO_URL))
    .catch((err) => console.error('[Mongo] Error de conexión:', err));
}

export default app;
