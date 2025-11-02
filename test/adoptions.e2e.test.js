// ------------------------------------------------------------
// test/adoptions.e2e.test.js
// - Suite E2E funcional sobre el router de adopciones.
// - Flujo: registra usuario -> crea mascota -> adopta -> reintento (400)
//          -> lista adopciones -> obtiene por id -> 404 con id fake
// - Está preparado para tolerar pequeñas variaciones de respuesta.
// ------------------------------------------------------------
import { expect } from 'chai';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';

// Helper para email único (evita colisiones)
const uniqueEmail = () => `tester_${Date.now()}_${Math.floor(Math.random()*1000)}@mail.com`;

describe('Adoptions API', function () {
  this.timeout(15000);

  let uid;        // user id
  let pid;        // pet id
  let adoptionId; // adoption id

  it('POST /api/sessions/register => crea usuario', async () => {
    const email = uniqueEmail();
    const res = await request(app)
      .post('/api/sessions/register')
      .send({
        first_name: 'Test',
        last_name: 'User',
        email,
        password: 'coder123'
      });

    expect(res.status).to.be.oneOf([200, 201]);

    // Buscamos el usuario recién creado en el listado
    const list = await request(app).get('/api/users');
    const user = list.body?.payload?.find(u => u.email === email || u.email === res.body?.payload?.email);
    expect(user, 'Usuario recién creado no aparece en listado').to.exist;
    uid = user._id;
  });

  it('POST /api/pets => crea mascota', async () => {
    const res = await request(app)
      .post('/api/pets')
      .send({ name: 'Firulais', specie: 'perro', birthDate: '2019-10-01' });

    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('payload');
    pid = res.body.payload._id;
    expect(pid).to.be.a('string');
  });

  it('POST /api/adoptions/:uid/:pid => adopta mascota (200)', async () => {
    const res = await request(app).post(`/api/adoptions/${uid}/${pid}`);
    expect(res.status).to.equal(200);
    expect(res.body.message || res.body.status).to.exist;
  });

  it('POST /api/adoptions/:uid/:pid => rechaza adopción repetida (400)', async () => {
    const res = await request(app).post(`/api/adoptions/${uid}/${pid}`);
    expect(res.status).to.equal(400);
  });

  it('GET /api/adoptions => lista e identifica la creada (200)', async () => {
    const res = await request(app).get('/api/adoptions');
    expect(res.status).to.equal(200);
    const item = res.body?.payload?.find(
      a => String(a.owner?._id || a.owner) === String(uid) ||
           String(a.pet?._id || a.pet) === String(pid)
    );
    expect(item, 'No se encontró la adopción creada').to.exist;
    adoptionId = item._id;
  });

  it('GET /api/adoptions/:aid => trae la adopción por id (200)', async () => {
    const res = await request(app).get(`/api/adoptions/${adoptionId}`);
    expect(res.status).to.equal(200);
    expect(String(res.body.payload._id)).to.equal(String(adoptionId));
  });

  it('GET /api/adoptions/:aid => 404 con id inexistente', async () => {
    const fakeId = '5f43a1f1a1a1a1a1a1a1a1a1'; // 24 chars
    const res = await request(app).get(`/api/adoptions/${fakeId}`);
    expect(res.status).to.equal(404);
  });

  // Limpieza y cierre de conexión
  after(async () => {
    try {
      if (pid) await request(app).delete(`/api/pets/${pid}`);
      if (uid) await request(app).delete(`/api/users/${uid}`);
    } finally {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
    }
  });
});
