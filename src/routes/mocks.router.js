// src/routes/mocks.router.js
// ------------------------------------------------------------
// Router de Mocks
// - Se crea /api/mocks, migrar /mockingpets aquí,
//   crear /mockingusers y POST /generateData que inserta en DB.
// - Se han implementado funciones asíncronas para rendimiento.
// ------------------------------------------------------------

import { Router } from 'express';
import { usersService, petsService } from '../services/index.js';
import { generarUsuariosMock } from '../mocks/usuarios.mock.js';
import { generarMascotasMock } from '../mocks/mascotas.mock.js';

const router = Router();

/**
 * GET /api/mocks/mockingpets
 * - MIGRACIÓN: aquí se encuentra el endpoint de "mockingpets".
 */
router.get('/mockingpets', async (req, res) => {
  try {
    const qty = Number(req.query.qty ?? 20);
    const pets = await generarMascotasMock(qty);
    req.logger?.info(`[mocks] mockingpets -> ${pets.length} generadas`);
    res.send({ status: 'success', payload: pets });
  } catch (err) {
    req.logger?.error(`[mocks] mockingpets error: ${err.message}`);
    res.status(500).send({ status: 'error', error: 'Error generando mascotas mock' });
  }
});

/**
 * GET /api/mocks/mockingusers
 * - Genera 50 usuarios en formato tipo Mongo (no persiste).
 * - Requisitos: password "coder123" encriptada, role aleatorio user|admin, pets: []
 */
router.get('/mockingusers', async (_req, res) => {
  try {
    const users = await generarUsuariosMock(50);
    res.send({ status: 'success', payload: users });
  } catch (err) {
    res.status(500).send({ status: 'error', error: 'Error generando usuarios mock' });
  }
});

/**
 * POST /api/mocks/generateData
 * - Inserta en la base de datos segun body: { users, pets }
 * - Genera mocks y los persiste vía services/repos.
 * - Verificación posterior con GET /api/users y /api/pets (ya existen).
 */
router.post('/generateData', async (req, res) => {
  try {
    let { users = 0, pets = 0 } = req.body || {};
    users = Number(users) || 0;
    pets = Number(pets) || 0;
    if (users < 0 || pets < 0) {
      return res.status(400).send({ status: 'error', error: 'Parámetros inválidos' });
    }

    // Generación asíncrona en paralelo (rápida y no bloqueante)
    const [usersMock, petsMock] = await Promise.all([
      generarUsuariosMock(users),
      generarMascotasMock(pets),
    ]);

    // Inserción usando los repos existentes
    const insertedUsers = await Promise.all(usersMock.map(u => usersService.create(u)));
    const insertedPets  = await Promise.all(petsMock.map(p => petsService.create(p)));

    req.logger?.info(`[mocks] generateData -> users: ${insertedUsers.length}, pets: ${insertedPets.length}`);

    res.send({
      status: 'success',
      inserted: { users: insertedUsers.length, pets: insertedPets.length },
      samples: {
        user: insertedUsers[0] ?? null,
        pet: insertedPets[0] ?? null,
      }
    });
  } catch (err) {
    req.logger?.error(`[mocks] generateData error: ${err.message}`);
    res.status(500).send({ status: 'error', error: 'Error generando e insertando datos' });
  }
});

export default router;
