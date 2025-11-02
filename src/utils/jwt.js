import jwt from 'jsonwebtoken';

const ALG = 'HS256';

export const generarToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || '1h',
    algorithm: ALG,           // en v9 ya no hay algoritmo por defecto
  });

export const verificarToken = (token) =>
  jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: [ALG],        // obligatorio indicar algoritmos permitidos
  });
