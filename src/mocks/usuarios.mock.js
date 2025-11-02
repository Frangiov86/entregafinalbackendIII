// src/mocks/usuarios.mock.js
// ------------------------------------------------------------
// Módulo de Mocking de Usuarios
// - Genera usuarios asíncronos con formato Mongo (_id ObjectId).
// - password = "coder123" encriptada (usa createHash ya incluido en utils).
// - role aleatorio entre "user" y "admin".
// - pets: [] (array vacío) como exige la consigna.
// ------------------------------------------------------------

import mongoose from 'mongoose';
import { fakerES as faker } from '@faker-js/faker';
import { createHash } from '../utils/index.js';

const ROLES = ['user', 'admin'];

export const generarUsuariosMock = async (cantidad = 50) => {
  const hashed = await createHash('coder123'); // hash asíncrono una sola vez
  const usuarios = [];

  for (let i = 0; i < cantidad; i++) {
    usuarios.push({
      _id: new mongoose.Types.ObjectId(),
      first_name: faker.person.firstName(),
      last_name: faker.person.lastName(),
      email: faker.internet.email().toLowerCase(),
      password: hashed,
      role: ROLES[Math.floor(Math.random() * ROLES.length)],
      pets: [], // requerido vacío
    });
  }
  return usuarios;
};
