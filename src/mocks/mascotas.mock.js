// src/mocks/mascotas.mock.js
// ------------------------------------------------------------
// Módulo de Mocking de Mascotas (Pets)
// - Generación asíncrona para mantener una API consistente.
// - Campos compatibles con tu modelo Pet.js.
// ------------------------------------------------------------

import mongoose from 'mongoose';
import { fakerES as faker } from '@faker-js/faker';


const specie = ['perro', 'gato', 'hamster', 'conejo'];


export const generarMascotasMock = async (cantidad = 20) => {
  const mascotas = [];
  for (let i = 0; i < cantidad; i++) {
    mascotas.push({
      _id: new mongoose.Types.ObjectId(),
      name: faker.animal.petName(),
      // Elegimos una especie al azar del arreglo 'specie'
      specie: specie[Math.floor(Math.random() * specie.length)],
      birthDate: faker.date.past({ years: 10 }),
      adopted: false,
      owner: undefined,
      image: faker.image.urlPicsumPhotos({ width: 640, height: 480 }),
    });
  }
  return mascotas;
};
