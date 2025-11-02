// test/integration/testintegracionadpotme.js
// ------------------------------------------------------------
// Tests de INTEGRACIÓN (end-to-end) con Supertest + verificación en DB.
// Cubre: Usuarios, Mascotas, Adopciones, Sesiones y Swagger.
// - Ejecuta el flujo completo contra la API Express exportada en src/app.js
// - Verifica respuestas HTTP y estado real en MongoDB
// ------------------------------------------------------------
import { expect } from 'chai';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../src/app.js';

// Email único por corrida para no colisionar
const uniqueEmail = () => `tester_${Date.now()}_${Math.floor(Math.random()*1000)}@mail.com`;

describe('Integración AdoptMe (Usuarios, Mascotas, Adopciones, Sesiones, Swagger)', function () {
  this.timeout(30000);

  // IDs que iremos creando
  let uid;    // usuario
  let pid;    // mascota
  let aid;    // adopción
  let email;  // email del usuario
  let cookie; // cookie de sesión (JWT)

  // Conexión secundaria a Mongo para asserts directos
  let db;

  before(async () => {
    // La app ya intenta conectar; creamos una conexión dedicada para asserts
    const url = process.env.MONGO_URL || 'mongodb://localhost:27017/adoptme';
    db = await mongoose.createConnection(url, { maxPoolSize: 5 });
  });

  after(async () => {
    // Limpieza best-effort
    try {
      if (pid) await request(app).delete(`/api/pets/${pid}`);
      if (uid) await request(app).delete(`/api/users/${uid}`);
      await db?.collection('adoptions')?.deleteMany({});
    } finally {
      await db?.close().catch(() => {});
      // Cerrar conexión principal si siguiera abierta
      if (mongoose.connection?.readyState) await mongoose.connection.close().catch(() => {});
    }
  });

  // ============ USUARIOS ============
  it('Usuarios: registro (POST /api/sessions/register) crea usuario y aparece en DB', async () => {
    email = uniqueEmail();
    const reg = await request(app).post('/api/sessions/register').send({
      first_name: 'Test',
      last_name: 'Integración',
      email,
      password: 'coder123'
    });
    expect(reg.status).to.be.oneOf([200,201]);

    // buscar en listado para capturar _id
    const list = await request(app).get('/api/users');
    expect(list.status).to.equal(200);
    const user = list.body?.payload?.find(u => u.email === email);
    expect(user, 'El usuario recién creado debe estar en el listado').to.exist;
    uid = String(user._id);

    // assert directo a DB
    const inDb = await db.collection('users').findOne({ _id: new mongoose.Types.ObjectId(uid) });
    expect(inDb).to.exist;
    expect(inDb.email).to.equal(email);
  });

  it('Usuarios: GET /api/users/:uid devuelve 200 y el usuario correcto', async () => {
    const res = await request(app).get(`/api/users/${uid}`);
    expect(res.status).to.equal(200);
    expect(String(res.body?.payload?._id)).to.equal(uid);
  });

  it('Usuarios: PUT /api/users/:uid actualiza campos', async () => {
    const res = await request(app).put(`/api/users/${uid}`).send({ first_name: 'Actualizado' });
    expect(res.status).to.equal(200);
    // validar en DB
    const inDb = await db.collection('users').findOne({ _id: new mongoose.Types.ObjectId(uid) });
    expect(inDb.first_name).to.equal('Actualizado');
  });

  // ============ MASCOTAS ============
  it('Mascotas: POST /api/pets crea mascota y queda en DB', async () => {
    const res = await request(app).post('/api/pets').send({
      name: 'Firulais',
      specie: 'perro',
      birthDate: '2020-01-01'
    });
    expect(res.status).to.equal(200);
    pid = String(res.body?.payload?._id);
    expect(pid).to.be.a('string');

    const inDb = await db.collection('pets').findOne({ _id: new mongoose.Types.ObjectId(pid) });
    expect(inDb).to.exist;
    expect(inDb.name).to.equal('Firulais');
  });

  it('Mascotas: GET /api/pets retorna la creada', async () => {
    const res = await request(app).get('/api/pets');
    expect(res.status).to.equal(200);
    const found = res.body?.payload?.find(p => String(p._id) === pid);
    expect(found).to.exist;
  });

  it('Mascotas: PUT /api/pets/:pid actualiza specie', async () => {
    const res = await request(app).put(`/api/pets/${pid}`).send({ name: 'Firulais', specie: 'canino', birthDate: '2020-01-01' });
    expect(res.status).to.equal(200);
    const inDb = await db.collection('pets').findOne({ _id: new mongoose.Types.ObjectId(pid) });
    expect(inDb.specie).to.equal('canino');
  });

  // ============ ADOPCIONES ============
  it('Adopciones: POST /api/adoptions/:uid/:pid adopta (200)', async () => {
    const res = await request(app).post(`/api/adoptions/${uid}/${pid}`);
    expect(res.status).to.equal(200);
    // comprobar documento en DB
    const adoptionInDb = await db.collection('adoptions').findOne({ owner: new mongoose.Types.ObjectId(uid), pet: new mongoose.Types.ObjectId(pid) });
    expect(adoptionInDb).to.exist;
    aid = String(adoptionInDb._id);
  });

  it('Adopciones: POST repetido (400)', async () => {
    const res = await request(app).post(`/api/adoptions/${uid}/${pid}`);
    expect(res.status).to.equal(400);
  });

  it('Adopciones: GET /api/adoptions/:aid (200) y 404 con id inexistente', async () => {
    const ok = await request(app).get(`/api/adoptions/${aid}`);
    expect(ok.status).to.equal(200);
    const notFound = await request(app).get('/api/adoptions/5f43a1f1a1a1a1a1a1a1a1a1');
    expect(notFound.status).to.equal(404);
  });

  it('Adopciones: GET /api/adoptions lista contiene la adopción', async () => {
    const res = await request(app).get('/api/adoptions');
    expect(res.status).to.equal(200);
    const item = res.body?.payload?.find(a => String(a._id) === aid);
    expect(item).to.exist;
  });

  // ============ SESIONES ============
  it('Sesiones: login (POST /api/sessions/login) devuelve cookie y current funciona', async () => {
    const login = await request(app).post('/api/sessions/login').send({ email, password: 'coder123' });
    expect(login.status).to.equal(200);
    const setCookie = login.headers['set-cookie']?.find(c => c.includes('coderCookie'));
    expect(setCookie, 'Debe setear cookie coderCookie').to.exist;
    cookie = setCookie.split(';')[0]; // ej: coderCookie=xxxxx

    const current = await request(app).get('/api/sessions/current').set('Cookie', cookie);
    expect(current.status).to.equal(200);
    expect(current.body?.payload?.email).to.equal(email);
  });

  // ============ SWAGGER ============
it('Swagger: /api/docs responde 200 (UI) y /api/docs.json expone OpenAPI con Users ≥ 3 operaciones', async () => {
  // UI (seguir el redirect 301 → 200)
  const ui = await request(app).get('/api/docs/').redirects(1);
  expect(ui.status).to.equal(200);

  // JSON (spec OpenAPI)
  const spec = await request(app).get('/api/docs.json');
  expect(spec.status).to.equal(200);
  expect(spec.body.openapi).to.match(/^3\./);

  const paths = spec.body.paths || {};
  expect(paths['/api/users']).to.exist;
  expect(paths['/api/users/{uid}']).to.exist;
  const ops = Object.keys(paths['/api/users'] || {}).length
            + Object.keys(paths['/api/users/{uid}'] || {}).length;
  expect(ops).to.be.at.least(3);
});

});
