# AdoptMe (Adoptmeconmocking) — **Entrega Final**

**Alumno:** Francisco Andrés Giovanaz Romero
**Materia:** Backend III
**Comision:** 94510
> Este README parte del entregable anterior (**Entrega Nº1 – Mocks**) y documenta todo lo realizado para la **Entrega Final**: Dockerización, Swagger y Tests (funcionales e integradores con Supertest).

A diferencia de la entrega anterior, se ha agregado el env como un txt en el vano del repositorio.

---

## 👣 Qué había en la **Entrega Nº1** (resumen)

* API Express + Mongo (Mongoose) con módulos **Users**, **Pets**, **Adoptions**.
* Patrón **DAO/Repository + DTO**.
* Router de **Mocks** (`/api/mocks`) para generar datos de prueba:

  * `GET /api/mocks/mockingpets`
  * `GET /api/mocks/mockingusers`
  * `POST /api/mocks/generateData`
* **Winston logger** con middleware `addLogger`.
* Colección de endpoints probados con Postman.

---

## ✅ ¿Qué se hizo ahora (Entrega Final)?

1. **Dockerización completa** del proyecto:

   * `Dockerfile` **multi‑stage** (imagen final liviana, solo prod deps).
   * `.dockerignore` correcto para excluir `node_modules` locales, logs, etc.
   * `docker-compose.yml` (opcional) para levantar **API + Mongo**.
   * Imagen **pública** en Docker Hub (ver enlace abajo).
2. **Swagger** para el módulo **Users**:

   * UI en **`/api/docs`** y **spec JSON** en **`/api/docs.json`**.
   * Archivo `src/docs/users.yaml` + generador `src/docs/swagger.js`.
3. **Tests**:

   * **Funcionales** para **todos los endpoints** de `adoption.router.js` con **Mocha + Chai + Supertest**.
   * **Integración** (Supertest) que recorre un flujo completo (**Sessions → Users → Pets → Adoptions**) y valida Swagger.
   * Colección **Postman** para pruebas manuales de Adoptions (opcional, carpeta `/postman`).
4. **Hardening** (seguridad y runtime):

   * Imagen final sin `devDependencies` (usamos `npm ci --omit=dev`).
   * `.ENV` no se incluye en la imagen.
   * (Opcional aplicado) Endurecimiento Dockerfile: usuario no‑root, upgrade de Alpine busybox, remover `npm` en runtime.

---

## 📦 Imagen pública en Docker Hub

**Repositorio:** [https://hub.docker.com/r/frangiov86/adoptme](https://hub.docker.com/r/frangiov86/adoptme)
**Tag principal:** `latest`



### Ejecutar desde la imagen publicada

```bash
# pull + run (usa tu .ENV local para credenciales y MONGO_URL)
docker pull frangiov86/adoptme:latest
docker run --rm -p 8080:8080 --env-file .ENV frangiov86/adoptme:latest
# API:      http://localhost:8080
# Swagger:  http://localhost:8080/api/docs
```

### Levantar todo con Docker Compose (API + Mongo)

```bash
docker compose up -d --build
# API:      http://localhost:8080
# Swagger:  http://localhost:8080/api/docs
```

---

## 🗂️ Estructura de proyecto (actualizada)

```
src/
├─ app.js                      # App Express exportable (para tests)
├─ server.js                   # Arranque HTTP (listen)
├─ controllers/
│  ├─ adoptions.controller.js
│  ├─ pets.controller.js
│  ├─ sessions.controller.js
│  └─ users.controller.js
├─ dao/
│  ├─ Pets.dao.js
│  ├─ Users.dao.js
│  └─ models/
│     ├─ Pet.js
│     └─ User.js
├─ dto/
│  ├─ Pet.dto.js
│  └─ User.dto.js
├─ mocks/                      # (Entrega 1) generadores de datos
│  ├─ mascotas.mock.js
│  └─ usuarios.mock.js
├─ repository/
│  ├─ GenericRepository.js
│  ├─ PetRepository.js
│  └─ UserRepository.js
├─ routes/
│  ├─ adoption.router.js
│  ├─ mocks.router.js          # /api/mocks
│  ├─ pets.router.js
│  ├─ sessions.router.js
│  └─ users.router.js
├─ utils/
│  ├─ index.js                 # helpers (hash, etc.)
│  ├─ logger.js                # Winston + addLogger
│  └─ uploader.js
└─ docs/                       # (Nuevo) Swagger
   ├─ swagger.js               # genera spec con swagger-jsdoc
   └─ users.yaml               # documentación de Users

# Tests
test/
├─ adoptions.e2e.test.js       # (Nuevo) funcionales de adoption.router.js
└─ integration/
   └─ testintegracionadpotme.js# (Nuevo) flujo E2E + Swagger

# Infra
Dockerfile
.dockerignore
docker-compose.yml (opcional)
.env.example
```

---

## ⚙️ Requisitos y variables de entorno

* **Node 20** (local) / Docker Desktop.
* Archivo `.ENV` o `.env` (no versionar):

```ini
PORT=8080
# Local: mongodb://localhost:27017/adoptme
# Compose: mongodb://mongo:27017/adoptme
MONGO_URL=mongodb://mongo:27017/adoptme
JWT_SECRET=tokenSecretJWT
JWT_EXPIRES=1h
```

### Instalación local (sin Docker)

```bash
npm install
npm run dev   # nodemon
# API: http://localhost:8080
```

---

## 📖 Swagger (módulo Users)

* **UI**: `http://localhost:8080/api/docs/`
* **Spec JSON** (para tests): `http://localhost:8080/api/docs.json`

Documenta:

* `GET /api/users`
* `GET /api/users/{uid}`
* `PUT /api/users/{uid}`
* `DELETE /api/users/{uid}`

> La spec se genera con `swagger-jsdoc` a partir de `src/docs/users.yaml` y se sirve con `swagger-ui-express`.

---

## 🧪 Testing

### A) **Funcionales** (router `adoption.router.js`)

Se cubren **todos los endpoints** con casos de éxito y error:

* `POST /api/adoptions/:uid/:pid` → **200** (adopta) y **400** (repetida)
* `GET  /api/adoptions`          → **200** (lista contiene la adopción)
* `GET  /api/adoptions/:aid`     → **200** (by id) y **404** (id inexistente)

**Ejecutar:**

```bash
npm test
```

### B) **Integración** (Supertest end‑to‑end + Swagger)

Flujo completo **Sessions → Users → Pets → Adoptions**, y verificación de Swagger:

* `POST /api/sessions/register` (crea usuario temporal)
* `GET /api/users` (captura `uid`)
* `POST /api/pets` (crea mascota y captura `pid`)
* `POST /api/adoptions/:uid/:pid` (200) y repetida (400)
* `GET /api/adoptions` (lista contiene la adopción)
* `GET /api/adoptions/:aid` (200) y (404)
* **Swagger:** `GET /api/docs/` (UI) y `GET /api/docs.json` (OpenAPI ≥ 3 ops en Users)

**Ejecutar:**

```bash
npm run test:integration
```

### C) Postman (opcional)

Colección en `/postman` para probar Adoptions de punta a punta (crea usuario y mascota, adopta, valida 400 por duplicado, busca por id y cleanup). Importar colección y environment y ejecutar en orden.

---

## 🐳 Docker

### Build & Run local

```bash
docker build -t frangiov86/adoptme:latest .
docker run --rm -p 8080:8080 --env-file .ENV frangiov86/adoptme:latest
```

### Publicar en Docker Hub

```bash
docker login
docker push frangiov86/adoptme:latest
```

### Notas de seguridad en la imagen

* Multi‑stage: la imagen final incluye **solo prod deps**.
* `.dockerignore` evita subir `node_modules` local y secretos.
* (Opcional aplicado) usuario no‑root, actualización `busybox` y eliminación de `npm` en runtime para reducir CVEs que provienen del npm global.

---

## ✔️ Checklist vs. Consignas

* **Documentar con Swagger el módulo “Users”** → ✅ `src/docs/users.yaml` + `/api/docs` + `/api/docs.json`.
* **Tests funcionales** para **todos los endpoints** de `adoption.router.js` → ✅ `test/adoptions.e2e.test.js` (200/400/404).
* **Tests de integración** con Supertest → ✅ `test/integration/testintegracionadpotme.js` (flujo completo + Swagger).
* **Dockerfile** correcto y reproducible → ✅ multi‑stage, sin dev deps, listo para producción.
* **Imagen subida a Docker Hub** → ✅ `frangiov86/adoptme:latest` (link público arriba).
* **README** con instrucciones claras → ✅ este documento (run local, Docker, tests, Swagger, estructura y notas).

---

## 📝 Observaciones finales

* Se mantuvo la estructura DAO/Repository y el router de Mocks de la entrega previa para facilitar pruebas.
* Los tests limpian los datos creados (DELETE user/pet) para no contaminar la base.
* Si se usa Compose, el host de Mongo es `mongo` (no `localhost`).
* Ante cambios en puertos/host, actualizar `servers` en `swagger.js`.

---

## ✍️ Autor

**Francisco Andrés Giovanaz Romero** — *Entrega Final Backend III* *Comision 94510*
