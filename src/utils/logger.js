// src/utils/logger.js
// ------------------------------------------------------------
// Logger con Winston: niveles, transportes y multi-entorno.
// - development: consola nivel 'debug' (todo).
// - production : consola 'info+' y archivos para 'warn' y 'error'.
// - Middleware addLogger: inyecta req.logger y deja traza HTTP.
// ------------------------------------------------------------

import fs from 'fs';
import path from 'path';
import winston from 'winston';

const entorno = process.env.NODE_ENV || 'development';

// Asegurar carpeta logs en producción (Winston NO crea directorios)
const logsDir = path.resolve('logs');
if (!fs.existsSync(logsDir)) {
  try { fs.mkdirSync(logsDir, { recursive: true }); } catch (_) {}
}

const formateoBase = winston.format.combine(
  winston.format.timestamp(),
  winston.format.printf(info => `${info.timestamp} [${info.level.toUpperCase()}] ${info.message}`)
);

const devLogger = winston.createLogger({
  level: 'debug',
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(winston.format.colorize(), formateoBase),
    }),
  ],
});

const prodLogger = winston.createLogger({
  level: 'info',
  transports: [
    new winston.transports.Console({ format: formateoBase }),
    new winston.transports.File({ filename: path.join(logsDir, 'warnings.log'), level: 'warn', format: formateoBase }),
    new winston.transports.File({ filename: path.join(logsDir, 'errors.log'),  level: 'error', format: formateoBase }),
  ],
});

export const logger = entorno === 'production' ? prodLogger : devLogger;

/**
 * Middleware que:
 * - expone req.logger para usar en controladores.
 * - deja una traza básica de cada request entrante.
 */
export const addLogger = (req, _res, next) => {
  req.logger = logger;
  // Winston no trae nivel 'http' por defecto; usamos debug como fallback.
  logger.debug(`HTTP ${req.method} ${req.originalUrl || req.url}`);
  next();
};
