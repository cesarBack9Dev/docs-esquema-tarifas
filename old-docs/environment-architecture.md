# Arquitectura de Environments — Academiaven API

> Documento informativo sobre cómo se gestionan los entornos (environments), las variables de configuración y el modelo multi-tenant actual del sistema.

---

## 1. ¿Qué es un "environment"?

Un **environment** (entorno) define el conjunto de variables de configuración que la aplicación usa según el contexto en que se ejecuta: desarrollo local, pruebas, staging o producción.

En esta API los environments se controlan mediante **archivos `.env`** y la variable de sistema `NODE_ENV`.

---

## 2. Cómo se cargan los archivos `.env`

La app usa `ConfigModule` de NestJS (capa por encima de `dotenv`) configurado en [`src/app.module.ts`](../src/app.module.ts).

```ts
// src/app.module.ts
ConfigModule.forRoot({
  envFilePath: [
    `.env.${process.env.NODE_ENV}.local`,  // 1er prioridad
    `.env.${process.env.NODE_ENV}`,        // 2da prioridad
    '.env',                                // Fallback
  ],
  isGlobal: true,  // disponible en TODOS los módulos sin re-importar
  load: [jwtConfig],
})
```

### Regla de prioridad (mayor a menor):

| Prioridad | Archivo | Cuándo aplica |
|-----------|---------|---------------|
| 1 | `.env.development.local` | Overrides locales del dev (no se sube a git) |
| 2 | `.env.development` | Config compartida del entorno |
| 3 | `.env` | Fallback / valores por defecto |

> Si una variable está en más de un archivo, **gana la del archivo con mayor prioridad**.

---

## 3. Flujo de carga al arrancar el servidor

```mermaid
flowchart TD
    A([Inicio: npm run start]) --> B{NODE_ENV definido?}
    B -- Sí --> C[Busca .env.NODE_ENV.local]
    B -- No --> F[Usa NODE_ENV = undefined]
    C --> D[Busca .env.NODE_ENV]
    D --> E[Busca .env fallback]
    F --> E
    E --> G[ConfigModule carga variables\nen memoria]
    G --> H[ConfigService disponible\nglobalmente]
    H --> I[App arranca\ncon las variables resueltas]
```

---

## 4. Variables de entorno utilizadas

El sistema consume las siguientes variables (declaradas en los distintos módulos/servicios):

| Variable | Descripción | Módulo |
|---|---|---|
| `NODE_ENV` | Entorno activo (`development` / `production`) | Global |
| `PORT` | Puerto HTTP del servidor | `main.ts` |
| `TRUST_PROXY` | Configura proxy inverso (número o booleano) | `main.ts` |
| `MAIN_MONGODB_URI` | URI de conexión a MongoDB | `app.module.ts` |
| `JWT_SECRET` | Secreto para firmar JWT | `jwt.config.ts` |
| `JWT_EXPIRATION_TIME` | Tiempo de expiración del token (default `30m`) | `jwt.config.ts` |
| `FRONTEND_URL` | URL del frontend (CORS / links en emails) | `frontend.config.ts` |
| `REDIS_HOST` | Host de Redis (BullMQ) | `app.module.ts` |
| `REDIS_PORT` | Puerto de Redis | `app.module.ts` |
| `REDIS_USER` | Usuario de Redis | `app.module.ts` |
| `REDIS_PASS` / `REDIS_PASSWORD` | Contraseña de Redis | `app.module.ts` |
| `REDIS_TLS_ENABLED` | Activar TLS en Redis (`true`/`false`) | `app.module.ts` |
| `SMTP_HOST` | Host del servidor de correo | `email.channel.ts` |
| `SMTP_PORT` | Puerto SMTP | `email.channel.ts` |
| `SMTP_SECURE` | TLS en SMTP (`true`/`false`) | `email.channel.ts` |
| `SMTP_USER` | Usuario SMTP | `email.channel.ts` |
| `SMTP_PASS` | Contraseña SMTP | `email.channel.ts` |
| `AWS_REGION` | Región de AWS S3 | `s3.provider.ts` |
| `AWS_ACCESS_KEY_ID` | Access key de AWS | `s3.provider.ts` |
| `AWS_SECRET_ACCESS_KEY` | Secret key de AWS | `s3.provider.ts` |
| `BUCKET_NAME` | Nombre del bucket S3 | `s3.provider.ts` |
| `THROTTLE_TTL` | Ventana de tiempo para rate limiting (ms) | `app.module.ts` |
| `THROTTLE_LIMIT` | Máximo de requests por ventana | `app.module.ts` |
| `LOG_LEVEL` | Nivel de log (`info`, `debug`, `warn`…) | `app.module.ts` |
| `SWAGGER_USER` | Usuario para acceder a la doc Swagger | `main.ts` |
| `SWAGGER_PASSWORD` | Contraseña para acceder a la doc Swagger | `main.ts` |

---

## 5. Cómo se accede a las variables en el código

Existen dos formas equivalentes:

### A) `ConfigService.get()` (recomendada en servicios/módulos NestJS)
```ts
// Ejemplo real: src/main.ts
const port = configService.get<string>('PORT') || '3000';
```

### B) `process.env` directo (usada en funciones de configuración)
```ts
// Ejemplo real: src/config/jwt.config.ts
const secret = process.env.JWT_SECRET;
```

> `process.env` directo se usa sobre todo al **registrar** configuraciones (`registerAs`) antes de que el contenedor DI esté listo.

---

## 6. Arquitectura multi-tenant — Modelo actual (Shared Database)

El sistema maneja **múltiples tenants (organizaciones) dentro de una sola base de datos MongoDB**.

La separación entre tenants se logra **mediante un campo `organization`** en cada documento.

### Cómo fluye un request con tenant:

```mermaid
sequenceDiagram
    participant C as Cliente (frontend)
    participant A as API NestJS
    participant JG as JwtAuthGuard
    participant AG as AuthorizationGuard
    participant TI as TenantInterceptor
    participant SVC as Service
    participant DB as MongoDB (única)

    C->>A: GET /api/v1/productos?tenantId=org_123
    A->>JG: Verificar JWT
    JG-->>A: User payload OK
    A->>AG: Verificar permisos del rol
    AG->>AG: Extraer organizationId de\nparams/query
    AG->>AG: Verificar role & permissions
    AG-->>A: request['organizationId'] = "org_123"
    A->>TI: Interceptar request
    TI->>TI: Inyectar organization en el body
    TI-->>A: Body enriquecido
    A->>SVC: execute({ organizationId: "org_123" })
    SVC->>DB: find({ organization: "org_123", ... })
    DB-->>SVC: Documentos filtrados
    SVC-->>C: Respuesta con datos del tenant
```

---

## 7. Piezas clave del multi-tenant actual

### `AuthorizationGuard`
Extrae el `tenantId` del request (params o query) y lo valida contra el rol del usuario. Lo inyecta en `request['organizationId']` para que las capas siguientes lo consuman.

```mermaid
flowchart LR
    REQ([Request HTTP]) --> JWG[JwtAuthGuard\nVerifica token]
    JWG --> AG[AuthorizationGuard\nExtrae tenantId\nVerifica permisos]
    AG --> TI[TenantInterceptor\nInyecta organization en body]
    TI --> CTL[Controller]
    CTL --> SVC[Service]
    SVC --> MON[(MongoDB\nFiltrado por organization)]
```

### `ActiveTenant` decorator
Extrae el `organizationId` del request para inyectarlo directo como parámetro en los controllers:
```ts
@Get()
async getAll(@ActiveTenant() organizationId: string) { ... }
```

---

## 8. Entornos recomendados y archivos `.env`

```
academiaven-api/
├── .env                        ← valores por defecto / fallback
├── .env.development            ← config de desarrollo compartida
├── .env.development.local      ← overrides locales (en .gitignore)
├── .env.production             ← config de producción
└── .env.production.local       ← overrides producción locales (en .gitignore)
```

> **Regla de seguridad**: los archivos `.local` y `.env.production` NUNCA deben subirse al repositorio. Añadirlos al `.gitignore`.

---

## 9. Resumen visual — Arquitectura completa

```mermaid
flowchart TB
    subgraph ENV["Variables de Entorno"]
        E1[".env.NODE_ENV.local\n(mayor prioridad)"]
        E2[".env.NODE_ENV"]
        E3[".env\n(fallback)"]
        E1 --> CM
        E2 --> CM
        E3 --> CM
    end

    subgraph BOOT["Arranque NestJS"]
        CM["ConfigModule.forRoot()\nCarga y fusiona .env"]
        CS["ConfigService\nAccesible globalmente"]
        CM --> CS
    end

    subgraph APP["Aplicación"]
        CS --> DB["MongooseModule\nMAIN_MONGODB_URI"]
        CS --> RD["BullMQ / Redis\nREDIS_HOST, REDIS_PORT..."]
        CS --> SM["Nodemailer / SMTP\nSMTP_HOST, SMTP_USER..."]
        CS --> S3["AWS S3\nAWS_REGION, BUCKET_NAME..."]
        CS --> JWT["JWT Config\nJWT_SECRET, JWT_EXPIRATION_TIME"]
    end

    subgraph TENANT["Multi-Tenant (por request)"]
        RQ([HTTP Request\n?tenantId=org_123]) --> G1[JwtAuthGuard]
        G1 --> G2[AuthorizationGuard\nextrae organizationId]
        G2 --> TI[TenantInterceptor\ninyecta en body]
        TI --> SVC[Service]
        SVC --> DB
    end
```
