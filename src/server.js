// ------------------------------------------------------------
// src/server.js
// - Punto de arranque de la app en runtime (producción/desarrollo).
// - Separa el "listen" para que los tests importen sólo app.js.
// ------------------------------------------------------------
import dotenv from 'dotenv';
import app from './app.js';

dotenv.config({ path: process.env.DOTENV_PATH || '.ENV' });

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`[HTTP] Listening on ${PORT}`));
