# Propuesta: Arquitectura Database-per-Tenant

> Documento de propuesta para migrar de la arquitectura **Shared Database** actual a una arquitectura **Database-per-Tenant**, donde cada organización (tenant) tiene su propia base de datos MongoDB.

---

## 1. Comparativa: Arquitectura Actual vs Propuesta

| Aspecto | Actual (Shared DB) | Propuesto (DB per Tenant) |
|---|---|---|
| Bases de datos | 1 única (`MAIN_MONGODB_URI`) | 1 por tenant (resuelto dinámicamente) |
| Separación de datos | Campo `organization` en cada documento | Bases de datos físicamente separadas |
| Aislamiento de fallos | Bajo (un bug afecta a todos) | Alto (fallo de un tenant no afecta a otros) |
| Backups/restore | Global (o filtrado manual) | Por tenant de forma independiente |
| Escalabilidad | Vertical (un servidor crece todo) | Horizontal (cada tenant en su cluster) |
| Complejidad operativa | Baja | Media-Alta |
| Coste inicial | Bajo | Mayor (más conexiones / instancias) |
| Migraciones de esquema | Una sola ejecución | Debe ejecutarse en cada DB de tenant |

---

## 2. Arquitectura propuesta — Visión general

```mermaid
flowchart TB
    subgraph CLIENT["Clientes (Tenants)"]
        T1([Tenant: Escuela A\norg_001])
        T2([Tenant: Academia B\norg_002])
        T3([Tenant: Instituto C\norg_003])
    end

    subgraph API["Academiaven API (NestJS)"]
        GW[Request HTTP\n?tenantId=org_001]
        TC[TenantConnectionManager\nCaché de conexiones]
        TC --> C1[(DB: academiaven_org_001)]
        TC --> C2[(DB: academiaven_org_002)]
        TC --> C3[(DB: academiaven_org_003)]
    end

    subgraph META["DB Maestra (metadata)"]
        MDB[(academiaven_main\nColección: organizations\n- tenantId\n- mongoUri\n- dbName)]
    end

    T1 --> GW
    T2 --> GW
    T3 --> GW
    GW --> TC
    TC <-- Obtiene URI del tenant --> MDB
```

---

## 3. Flujo de un request con la nueva arquitectura

```mermaid
sequenceDiagram
    participant C as Cliente
    participant API as API NestJS
    participant TCM as TenantConnectionManager
    participant META as DB Maestra (organizations)
    participant TDB as DB del Tenant

    C->>API: GET /api/v1/productos?tenantId=org_001
    API->>API: JwtAuthGuard — verifica JWT
    API->>API: AuthorizationGuard — extrae tenantId
    API->>TCM: getConnection("org_001")

    alt Conexión ya en caché
        TCM-->>API: Devuelve conexión existente
    else Primera vez (no está en caché)
        TCM->>META: Busca URI de org_001
        META-->>TCM: { mongoUri: "mongodb://...", dbName: "academiaven_org_001" }
        TCM->>TDB: mongoose.createConnection(uri)
        TCM-->>API: Nueva conexión guardada en caché
    end

    API->>TDB: find({ ... }) — sin filtro por organization
    TDB-->>API: Documentos del tenant
    API-->>C: Respuesta
```

---

## 4. Componentes nuevos a implementar

### 4.1 Colección `organizations` en la DB maestra

Cada documento de organización deberá incluir la información de su base de datos:

```ts
// Estructura del documento (nuevo campo)
{
  _id: ObjectId("org_001"),
  name: "Escuela A",
  // nuevo:
  dbName: "academiaven_org_001",
  mongoUri: "mongodb+srv://user:pass@cluster.mongodb.net/academiaven_org_001"
}
```

---

### 4.2 `TenantConnectionManager` — Servicio de gestión de conexiones

Este es el corazón de la nueva arquitectura: resuelve y cachea una conexión Mongoose por tenant.

```ts
// src/common/database/tenant-connection-manager.service.ts

@Injectable()
export class TenantConnectionManager {
  // Caché en memoria: Map<tenantId, mongoose.Connection>
  private readonly connections = new Map<string, Connection>();

  constructor(
    @InjectConnection() private readonly mainConnection: Connection,
  ) {}

  async getConnection(tenantId: string): Promise<Connection> {
    // 1. Devolver si ya existe en caché
    if (this.connections.has(tenantId)) {
      return this.connections.get(tenantId);
    }

    // 2. Buscar la URI del tenant en la DB maestra
    const org = await this.mainConnection
      .collection('organizations')
      .findOne({ _id: tenantId });

    if (!org || !org.mongoUri) {
      throw new NotFoundException(`No DB configured for tenant: ${tenantId}`);
    }

    // 3. Crear y cachear la conexión
    const conn = mongoose.createConnection(org.mongoUri);
    this.connections.set(tenantId, conn);
    return conn;
  }
}
```

---

### 4.3 `TenantContext` — Decorador para inyectar la conexión correcta en servicios

```ts
// src/common/database/tenant-context.ts

// En el interceptor, se adjunta la conexión al request:
export class TenantContextInterceptor implements NestInterceptor {
  constructor(private readonly tenantManager: TenantConnectionManager) {}

  async intercept(ctx: ExecutionContext, next: CallHandler) {
    const request = ctx.switchToHttp().getRequest();
    const tenantId = request['organizationId'];

    if (tenantId) {
      request['tenantConnection'] = await this.tenantManager.getConnection(tenantId);
    }

    return next.handle();
  }
}
```

---

### 4.4 Cómo los servicios usarían modelos dinámicos

En lugar de `@InjectModel(Product.name)` estático, los servicios obtendrían el modelo desde la conexión del tenant:

```ts
// Ejemplo en ProductsFindAllService
async execute(tenantConnection: Connection) {
  // Modelo obtenido dinámicamente DESDE la conexión del tenant
  const ProductModel = tenantConnection.model('Product', ProductSchema);
  return ProductModel.find();
}
```

---

## 5. Diagrama de componentes nuevo vs actual

```mermaid
flowchart LR
    subgraph ACTUAL["Arquitectura Actual"]
        direction TB
        REQ1([Request]) --> GUARD1[Guards] --> SVC1[Services]
        SVC1 --> MODEL1["@InjectModel(estático)"]
        MODEL1 --> MAINDB1[(Una sola DB\nFiltro: organization)]
    end

    subgraph PROPUESTO["Arquitectura Propuesta"]
        direction TB
        REQ2([Request]) --> GUARD2[Guards]
        GUARD2 --> TCM[TenantConnectionManager\nresuelve conexión]
        TCM --> SVC2[Services]
        SVC2 --> MODEL2["Model dinámico\ndesde conexión del tenant"]
        MODEL2 --> DB_A[(DB Tenant A)]
        MODEL2 --> DB_B[(DB Tenant B)]
        MODEL2 --> DB_C[(DB Tenant C)]
        TCM <-- URI del tenant --> META[(DB Maestra\norganizations)]
    end
```

---

## 6. Migración: pasos sugeridos

```mermaid
flowchart TD
    P1[1. Agregar campo mongoUri\na la colección organizations] --> P2
    P2[2. Crear TenantConnectionManager\ncaché de conexiones Mongoose] --> P3
    P3[3. Crear TenantContextInterceptor\nresuelve conexión en el request] --> P4
    P4[4. Migrar servicios uno a uno\nde @InjectModel estático\na modelo dinámico por conexión] --> P5
    P5[5. Script de migración de datos:\nmover documentos de la DB compartida\na DBs individuales por tenant] --> P6
    P6[6. Tests de integración\npor tenant aislado] --> P7
    P7[7. Deprecar campo organization\nen los modelos]
```

---

## 7. Consideraciones importantes

### Gestión del ciclo de vida de conexiones

```mermaid
flowchart TD
    CONN[Nueva conexión creada] --> CACHE[Guardada en caché en memoria]
    CACHE --> ALIVE{¿Sigue activa?}
    ALIVE -- Sí --> REUSE[Reutilizar]
    ALIVE -- No --> RECONN[Reconectar automáticamente\ncon retryStrategy]
    RECONN --> CACHE

    APP_SHUTDOWN([Cierre de la app]) --> CLOSEALL[Cerrar todas las conexiones\ncacheadas con onApplicationShutdown]
```

### Migraciones de esquema

Con database-per-tenant, **cada nueva migración debe ejecutarse en cada DB**. Se recomienda:
- Mantener un registro de versión de esquema por tenant en la DB maestra.
- Script de migración que itera todas las organizaciones y aplica los cambios.

### Límite de conexiones

MongoDB Atlas tiene límites de conexiones simultáneas según el tier. Con muchos tenants activos se recomienda:
- Implementar **pool límite por conexión** (`maxPoolSize: 5`).
- Cerrar conexiones inactivas después de un tiempo (`idleTimeoutMS`).

---

## 8. Resumen comparativo de estrategias multi-tenant

```mermaid
quadrantChart
    title Estrategias Multi-Tenant: Aislamiento vs Complejidad
    x-axis Baja Complejidad --> Alta Complejidad
    y-axis Bajo Aislamiento --> Alto Aislamiento
    quadrant-1 Ideal para grandes clientes
    quadrant-2 Demasiado complejo sin beneficio real
    quadrant-3 Prototipado o apps pequeñas
    quadrant-4 Buen balance para la mayoría
    Shared Schema (actual): [0.15, 0.20]
    Schema per Tenant: [0.50, 0.55]
    Database per Tenant (propuesta): [0.75, 0.90]
```

| Estrategia | Cuándo usar |
|---|---|
| **Shared Schema** (actual) | Muchos tenants pequeños, bajo presupuesto |
| **Schema per Tenant** | Balance entre aislamiento y gestión |
| **Database per Tenant** (propuesta) | Pocos tenants grandes, alta seguridad requerida, SLAs independientes |
