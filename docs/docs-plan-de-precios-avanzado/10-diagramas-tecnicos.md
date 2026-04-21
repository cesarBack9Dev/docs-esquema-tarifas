# 📊 Documentación Técnica: Diagramas de Arquitectura

> **Propósito:** Visualización completa del sistema mediante diagramas Mermaid: Entidad-Relación, Flujos de proceso, Máquinas de estado y Secuencias de interacción.

---

## 1. Diagrama Entidad-Relación (ERD) — Modelo Completo

```mermaid
erDiagram
    %% ══════════════════════════════════════
    %% CAPA 1: PRODUCTO
    %% ══════════════════════════════════════
    FARE_FAMILY ||--o{ FARE_BASIS : "genera codigos"
    FARE_FAMILY ||--o{ OVERRIDE : "recibe excepciones"
    FARE_FAMILY ||--o{ PRICE_PLAN : "hereda reglas a"

    %% ══════════════════════════════════════
    %% CAPA 2: TEMPORAL
    %% ══════════════════════════════════════
    EVENT ||--o{ TIME_SLOT : "se divide en"
    EVENT ||--o{ LOCATION : "tiene espacios"
    EVENT ||--o{ PRICE_PLAN : "tiene planes"
    PRICE_PLAN ||--o{ BLACKOUT_DATE : "restringe fechas"

    %% ══════════════════════════════════════
    %% CAPA 3: INVENTARIO
    %% ══════════════════════════════════════
    PRICE_PLAN ||--o{ INVENTORY_BUCKET : "segmenta cupos"
    TIME_SLOT ||--o{ INVENTORY_BUCKET : "asigna capacidad"

    %% ══════════════════════════════════════
    %% CAPA 4: FILTROS
    %% ══════════════════════════════════════
    PRICE_PLAN ||--o{ FENCE : "filtra acceso con"
    USER ||--o| MEMBERSHIP : "posee"

    %% ══════════════════════════════════════
    %% CAPA 5: ORDENES
    %% ══════════════════════════════════════
    USER ||--o{ PURCHASE_ORDER : "realiza"
    PURCHASE_ORDER ||--|{ BOOKING : "agrupa eventos"
    BOOKING ||--|{ LINE_ITEM : "desglosa tickets"
    BOOKING ||--o{ ADJUSTMENT : "recibe ajustes"
    BUNDLE_RULE ||--o{ ADJUSTMENT : "dispara"

    %% Relaciones del Line Item
    LINE_ITEM }|--|| LOCATION : "asigna asiento"
    LINE_ITEM }|--|| TIME_SLOT : "reserva horario"
    LINE_ITEM }|--|| PRICE_PLAN : "se tasa bajo"
    LINE_ITEM }|--|| INVENTORY_BUCKET : "descuenta de"

    %% ══════════════════════════════════════
    %% CAPA 6: INTEGRIDAD
    %% ══════════════════════════════════════
    BOOKING ||--|| SNAPSHOT : "congela estado en"
    LOCATION ||--o{ SOFT_LOCK : "se bloquea con"
    TIME_SLOT ||--o{ SOFT_LOCK : "se bloquea en"
    USER ||--o{ SOFT_LOCK : "retiene"

    %% Audit y Exchange
    USER ||--o{ AUDIT_LOG : "genera acciones"
    USER ||--o{ EXCHANGE_RATE : "registra tasas"

    %% ══════════════════════════════════════
    %% ATRIBUTOS CLAVE
    %% ══════════════════════════════════════
    FARE_FAMILY {
        ObjectId _id PK
        String nombre
        String codigo UK
        Boolean permite_reembolso
        Boolean permite_cambio_fecha
        Boolean activa
    }

    FARE_BASIS {
        ObjectId _id PK
        String codigo UK
        ObjectId fare_family_id FK
        String tipo_precio
        Number restriccion_temporal_dias
    }

    OVERRIDE {
        ObjectId _id PK
        ObjectId fare_family_id FK
        ObjectId evento_id FK
        String regla_afectada
        String estado
        DateTime fecha_inicio
        DateTime fecha_fin
    }

    EVENT {
        ObjectId _id PK
        String nombre
        DateTime fecha_inicio
        Number aforo_fisico
        String estado
        String continuidad_asiento
    }

    LOCATION {
        ObjectId _id PK
        ObjectId evento_id FK
        String codigo
        String tipo
        String seccion
    }

    TIME_SLOT {
        ObjectId _id PK
        ObjectId evento_id FK
        Date fecha
        String hora_inicio
        String hora_fin
        String estado
    }

    PRICE_PLAN {
        ObjectId _id PK
        String nombre
        String codigo UK
        ObjectId fare_family_id FK
        ObjectId evento_id FK
        Decimal128 precio_base
        String moneda_base
        DateTime ventana_venta_inicio
        DateTime ventana_venta_fin
        Number prioridad
        Boolean activo
    }

    BLACKOUT_DATE {
        ObjectId _id PK
        ObjectId price_plan_id FK
        Date fecha
        String motivo
    }

    INVENTORY_BUCKET {
        ObjectId _id PK
        ObjectId price_plan_id FK
        ObjectId time_slot_id FK
        String nombre
        Number capacidad
        Number vendidos
        String estado
        Number orden_consumo
    }

    FENCE {
        ObjectId _id PK
        ObjectId price_plan_id FK
        String tipo
        String operador
        String valor
    }

    USER {
        ObjectId _id PK
        String email
        String nombre
    }

    MEMBERSHIP {
        ObjectId _id PK
        ObjectId usuario_id FK
        String nivel
        Decimal128 descuento_adicional_pct
        Boolean activo
    }

    PURCHASE_ORDER {
        ObjectId _id PK
        String codigo UK
        ObjectId usuario_id FK
        Decimal128 total_neto
        Decimal128 tasa_cambio
        String estado
    }

    BOOKING {
        ObjectId _id PK
        ObjectId purchase_order_id FK
        ObjectId evento_id FK
        Decimal128 subtotal_neto
        String estado
    }

    LINE_ITEM {
        ObjectId _id PK
        ObjectId booking_id FK
        ObjectId location_id FK
        ObjectId time_slot_id FK
        ObjectId price_plan_id FK
        ObjectId inventory_bucket_id FK
        String fare_basis_code
        String tipo_pasajero
        Decimal128 precio_unitario
    }

    BUNDLE_RULE {
        ObjectId _id PK
        String nombre
        Number min_adultos
        Number min_ninos
        String tipo_accion
        Decimal128 valor
        Boolean acumulable
    }

    ADJUSTMENT {
        ObjectId _id PK
        ObjectId booking_id FK
        ObjectId bundle_rule_id FK
        String tipo
        Decimal128 valor
        String estado
    }

    SNAPSHOT {
        ObjectId _id PK
        String codigo UK
        ObjectId booking_id FK
        DateTime timestamp
        Decimal128 tasa_cambio
        String hash_integridad
    }

    SOFT_LOCK {
        ObjectId _id PK
        ObjectId location_id FK
        ObjectId time_slot_id FK
        ObjectId usuario_id FK
        DateTime expira_en
        String estado
    }

    EXCHANGE_RATE {
        ObjectId _id PK
        String moneda_origen
        String moneda_destino
        Decimal128 tasa
        String fuente
        DateTime vigente_desde
    }

    AUDIT_LOG {
        ObjectId _id PK
        DateTime timestamp
        ObjectId usuario_id FK
        String accion
        String entidad
        String entidad_id
        String motivo
    }

    TAX {
        ObjectId _id PK
        String codigo UK
        Decimal128 porcentaje
        String aplica_a
    }
```

---

## 2. Diagrama de Flujo: Proceso Completo de Compra

```mermaid
flowchart TD
    A([🔍 Usuario busca un Evento]) --> B{¿Evento existe y está publicado?}
    B -- No --> B1[❌ Error: Evento no encontrado]
    B -- Sí --> C[Cargar Planes de Precio del Evento]

    C --> D{¿Fecha actual dentro de alguna Ventana de Venta?}
    D -- No --> D1[❌ Sin planes disponibles en este momento]
    D -- Sí --> E{¿Fecha de uso es Blackout Date?}

    E -- Sí --> E1[⛔ Plan no disponible para esa fecha]
    E -- No --> F[Evaluar Vallas de cada Plan contra el Usuario]

    F --> G{¿Usuario supera TODAS las vallas?}
    G -- No --> G1[Plan oculto para este usuario]
    G -- Sí --> H{¿Usuario tiene Membresía activa?}

    H -- Sí --> H1[Verificar si Membresía salta vallas fallidas]
    H -- No --> I[Lista de Planes elegibles]
    H1 --> I

    I --> J{¿Más de 1 Plan elegible?}
    J -- Sí --> K[Resolver por Prioridad → Especificidad → Fecha creación]
    J -- No --> L[Plan único seleccionado]
    K --> L

    L --> M[Mostrar precio al usuario]
    M --> N([🪑 Usuario selecciona Asiento y Slot])

    N --> O{¿Hay Bucket abierto con cupos para ese Plan + Slot?}
    O -- No --> O1[❌ Agotado en este nivel de precio]
    O -- Sí --> P{¿El Asiento está libre en ese Slot?}

    P -- No --> P1[❌ Asiento no disponible]
    P -- Sí --> Q{¿Existe Soft Lock de otro usuario?}

    Q -- Sí --> Q1[❌ Asiento retenido temporalmente por otro usuario]
    Q -- No --> R[✅ Agregar al Carrito + Crear Soft Lock]

    R --> S[Motor de Bundles evalúa el Booking]
    S --> T{¿Se detectó patrón de Bundle?}

    T -- Sí --> U[Inyectar Adjustment negativo al Booking]
    T -- No --> V[Mantener precios base]

    U --> W[Verificar descuento de Membresía]
    V --> W

    W --> X{¿Plan es acumulable con Membresía?}
    X -- Sí --> X1[Aplicar descuento adicional de Membresía]
    X -- No --> Y[Calcular totales]
    X1 --> Y

    Y --> Z[Convertir a moneda de cobro con tasa vigente]
    Z --> AA[Aplicar impuestos]
    AA --> AB[Mostrar resumen de pago al usuario]

    AB --> AC([💳 Usuario confirma pago])
    AC --> AD[INICIO TRANSACCIÓN ACID]

    AD --> AE{¿Todos los Soft Locks siguen vigentes?}
    AE -- No --> AF[❌ ROLLBACK: Locks expirados]
    AE -- Sí --> AG{¿Buckets aún tienen cupos?}

    AG -- No --> AH[❌ ROLLBACK: Inventario agotado]
    AG -- Sí --> AI[Enviar a Pasarela de Pago]

    AI --> AJ{¿Pago aprobado?}
    AJ -- No --> AK[❌ ROLLBACK: Pago rechazado, liberar Soft Locks]
    AJ -- Sí --> AL[COMMIT]

    AL --> AM[Actualizar Buckets: vendidos += N]
    AM --> AN[Soft Locks → CONVERTIDO]
    AN --> AO[PurchaseOrder → PAGADO]
    AO --> AP[Generar Snapshot inmutable]
    AP --> AQ[Registrar en Audit Log]
    AQ --> AR[Enviar email + boletos con QR]
    AR --> AS([✅ Compra Completada])
```

---

## 3. Diagrama de Flujo: Evaluación de Vallas y Prioridad

```mermaid
flowchart TD
    START([Planes activos para el Evento]) --> LOOP[Para cada Plan de Precio]

    LOOP --> V1{Valla 1: ¿País del usuario coincide?}
    V1 -- No --> CHECK_MEMB1{¿Membresía salta GEOGRAFICA?}
    CHECK_MEMB1 -- No --> SKIP[Plan descartado para este usuario]
    CHECK_MEMB1 -- Sí --> V2

    V1 -- Sí --> V2{Valla 2: ¿Dispositivo coincide?}
    V2 -- No --> CHECK_MEMB2{¿Membresía salta DISPOSITIVO?}
    CHECK_MEMB2 -- No --> SKIP
    CHECK_MEMB2 -- Sí --> V3

    V2 -- Sí --> V3{Valla 3: ¿Antelación suficiente?}
    V3 -- No --> CHECK_MEMB3{¿Membresía salta TEMPORAL?}
    CHECK_MEMB3 -- No --> SKIP
    CHECK_MEMB3 -- Sí --> VN

    V3 -- Sí --> VN{¿Más vallas por evaluar?}
    VN -- Sí --> LOOP2[Evaluar siguiente valla]
    LOOP2 --> V1

    VN -- No --> ELIGIBLE[✅ Plan es ELEGIBLE]

    ELIGIBLE --> COLLECT[Agregar a lista de planes elegibles]
    SKIP --> NEXT{¿Más planes por evaluar?}
    COLLECT --> NEXT

    NEXT -- Sí --> LOOP
    NEXT -- No --> RESOLVE{¿Cuántos planes elegibles?}

    RESOLVE -- 0 --> NONE[❌ No hay planes disponibles para este usuario]
    RESOLVE -- 1 --> WINNER1[🏆 Plan único: Aplicar directamente]

    RESOLVE -- 2+ --> PRIORITY[Ordenar por campo prioridad ASC]
    PRIORITY --> TIE{¿Empate en prioridad?}

    TIE -- No --> WINNER2[🏆 Menor número de prioridad gana]
    TIE -- Sí --> SPEC[Contar número de vallas de cada plan]

    SPEC --> TIE2{¿Empate en especificidad?}
    TIE2 -- No --> WINNER3[🏆 Más vallas = más específico gana]
    TIE2 -- Sí --> WINNER4[🏆 Plan creado más recientemente gana]
```

---

## 4. Diagrama de Estados: Ciclo de Vida del Asiento

```mermaid
stateDiagram-v2
    [*] --> Libre : Asiento creado

    Libre --> Retenido : Usuario agrega al carrito
    note right of Retenido : Soft Lock activo (15 min)

    state Retenido {
        [*] --> EsperandoPago
        EsperandoPago --> TimerExtendido : Solicita extensión
        TimerExtendido --> EsperandoPago : Timer reiniciado (+5 min)
        EsperandoPago --> TimerExpirado : 15 min sin pago
    }

    Retenido --> Libre : Timeout (Soft Lock expirado)
    Retenido --> Libre : Error de tarjeta (Rollback)
    Retenido --> Libre : Usuario cancela carrito
    Retenido --> Vendido : Pago exitoso (ACID Commit)

    Vendido --> EnUso : Cliente hace check-in el día del evento
    Vendido --> PendienteReembolso : Cliente solicita cancelación

    PendienteReembolso --> Libre : Reembolso aprobado (según reglas de FareFamily)
    PendienteReembolso --> Vendido : Reembolso rechazado (Familia no permite)

    EnUso --> Completado : Evento finaliza
    Completado --> [*]

    Libre --> Bloqueado : Mantenimiento / Admin cierra asiento
    Bloqueado --> Libre : Admin reabre asiento
```

---

## 5. Diagrama de Estados: Ciclo de Vida de la Purchase Order

```mermaid
stateDiagram-v2
    [*] --> Borrador : Usuario empieza a agregar items

    Borrador --> PendientePago : Usuario hace clic en Pagar
    note right of PendientePago : Soft Locks activos, Timer corriendo

    PendientePago --> Pagado : Pasarela confirma pago ✅
    PendientePago --> Borrador : Timeout de Soft Lock
    PendientePago --> Cancelado : Error de pago (Rollback)

    Pagado --> ReembolsoParcial : Cancelación de algunos items
    Pagado --> ReembolsoTotal : Cancelación de toda la orden

    ReembolsoParcial --> Pagado : Reembolso procesado

    ReembolsoTotal --> Reembolsado : Reembolso completo procesado
    Reembolsado --> [*]

    Cancelado --> [*]

    note right of Pagado : Snapshot generado, Audit Log registrado
```

---

## 6. Diagrama de Estados: Ciclo de Vida del Override

```mermaid
stateDiagram-v2
    [*] --> Borrador : Admin crea Override

    Borrador --> Activo : fecha_inicio alcanzada
    Borrador --> Cancelado : Admin lo revoca antes de activarse

    Activo --> Expirado : fecha_fin alcanzada
    Activo --> Cancelado : Admin lo revoca manualmente

    Expirado --> Archivado : Proceso de archivado periódico
    Cancelado --> Archivado : Proceso de archivado periódico

    Archivado --> [*]

    note right of Activo : Modifica el comportamiento de la FareFamily
    note right of Archivado : Solo lectura, retención legal
```

---

## 7. Diagrama de Secuencia: Flujo Completo de Checkout

```mermaid
sequenceDiagram
    actor Cliente
    participant App as Frontend / App
    participant Cart as CartService
    participant Pricing as PricingEngine
    participant Fence as FenceEvaluator
    participant Bucket as BucketManager
    participant Bundle as BundleEngine
    participant Lock as SoftLockService
    participant Payment as PaymentGateway
    participant DB as Database
    participant Snap as SnapshotService
    participant Audit as AuditLogger

    %% FASE 1: Búsqueda de precios
    Cliente->>App: Busca evento "TechSummit"
    App->>Pricing: GET /events/{id}/prices
    Pricing->>DB: Cargar PricePlans activos + Vallas
    DB-->>Pricing: Plans + Fences
    Pricing->>Fence: Evaluar usuario vs vallas de cada plan
    Fence-->>Pricing: Planes elegibles (filtrados)
    Pricing->>Pricing: Resolver prioridad y especificidad
    Pricing-->>App: Plan ganador + precio
    App-->>Cliente: Muestra precio $40 USD

    %% FASE 2: Selección de asientos
    Cliente->>App: Selecciona 4 asientos (Sillas #42-45)
    App->>Bucket: Verificar disponibilidad en Bucket
    Bucket->>DB: Query Bucket.disponibles >= 4
    DB-->>Bucket: OK, 8 disponibles
    Bucket-->>App: ✅ Disponible

    App->>Lock: Crear Soft Locks para 4 asientos
    Lock->>DB: Insert SoftLock × 4 (TTL: 15 min)
    DB-->>Lock: Locks creados
    Lock-->>App: ✅ Asientos bloqueados (15:00 timer)
    App-->>Cliente: Asientos agregados al carrito

    %% FASE 3: Evaluación de Bundles
    App->>Cart: POST /cart/evaluate
    Cart->>Bundle: Evaluar contenido del Booking
    Note over Bundle: Regla: 2 ADL + 2 CHD = Pack Familiar
    Bundle-->>Cart: Adjustment: -$15.00 USD
    Cart->>Cart: Aplicar descuento membresía Oro (15%)
    Cart-->>App: Total actualizado: $89.25 USD
    App-->>Cliente: Resumen con descuentos aplicados

    %% FASE 4: Checkout y Pago
    Cliente->>App: Clic en "Pagar"
    App->>Cart: POST /checkout
    Cart->>DB: Verificar Soft Locks vigentes
    DB-->>Cart: 4/4 locks activos ✅
    Cart->>Bucket: Re-verificar cupos
    Bucket-->>Cart: ✅ Disponibles

    Cart->>Cart: Obtener tasa de cambio vigente
    Cart->>Cart: Calcular total en VES: 3,779.00

    Cart->>Payment: Procesar cobro: 3,779.00 VES
    Payment-->>Cart: ✅ Pago APROBADO (ref: TXN-789)

    %% FASE 5: Commit
    Cart->>DB: BEGIN TRANSACTION
    Cart->>DB: Update Buckets (vendidos += 4)
    Cart->>DB: Update SoftLocks (estado = CONVERTIDO)
    Cart->>DB: Insert PurchaseOrder (estado = PAGADO)
    Cart->>DB: Insert Booking + 4 LineItems
    Cart->>DB: Insert Adjustments (Bundle + Membresía)
    Cart->>DB: COMMIT TRANSACTION

    Cart->>Snap: Generar Snapshot
    Snap->>DB: Insert Snapshot (inmutable, con hash SHA-256)
    DB-->>Snap: ✅ Snapshot SNP-2026-0544

    Cart->>Audit: Registrar compra
    Audit->>DB: Insert AuditLog
    DB-->>Audit: ✅ Registrado

    Cart-->>App: Compra exitosa + códigos de boleto
    App-->>Cliente: 📧 Email con 4 boletos QR
```

---

## 8. Diagrama de Secuencia: Expiración de Soft Lock

```mermaid
sequenceDiagram
    participant CronJob as ⏰ Cron Job (cada 30s)
    participant Lock as SoftLockService
    participant DB as Database
    participant Bucket as BucketManager

    CronJob->>Lock: Buscar locks expirados
    Lock->>DB: Query: estado=ACTIVO AND expira_en < NOW()
    DB-->>Lock: 3 locks expirados encontrados

    loop Para cada lock expirado
        Lock->>DB: Update SoftLock.estado = EXPIRADO
        Lock->>Bucket: Liberar cupo retenido
        Note over Bucket: No se modifica Bucket.vendidos porque nunca se confirmó la venta
    end

    Lock-->>CronJob: 3 locks procesados
```

---

## 9. Diagrama de Secuencia: Cambio de Tasa de Cambio (Admin)

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Admin Panel
    participant API as ExchangeRateService
    participant DB as Database
    participant Audit as AuditLogger

    Admin->>UI: Ingresa nueva tasa: 37.00 VES/USD
    Admin->>UI: Motivo: "Ajuste BCV del 18/04"
    UI->>API: PUT /exchange-rates

    API->>DB: Query tasa vigente actual
    DB-->>API: Tasa actual: 36.50 (vigente_hasta: null)

    API->>DB: Update tasa actual: vigente_hasta = NOW()
    API->>DB: Insert nueva tasa: 37.00 (vigente_desde = NOW())

    API->>Audit: Registrar cambio
    Audit->>DB: Insert AuditLog
    Note over Audit: campo: tasa, antes: 36.50, después: 37.00, motivo: "Ajuste BCV"

    API-->>UI: ✅ Tasa actualizada
    UI-->>Admin: Confirmación visual
```

---

## 10. Diagrama de Clases: Relaciones entre Servicios

```mermaid
classDiagram
    class PricingEngine {
        +getAvailablePlans(eventId, userId) Plan[]
        +resolveWinningPlan(plans[]) Plan
        -evaluateFences(plan, user) bool
        -checkBlackoutDates(plan, date) bool
        -checkSalesWindow(plan, now) bool
    }

    class FenceEvaluator {
        +evaluate(fence, userContext) bool
        +canMembershipBypass(membership, fenceType) bool
    }

    class BucketManager {
        +checkAvailability(planId, slotId, qty) bool
        +consumeSlots(bucketId, qty) void
        +releaseSlots(bucketId, qty) void
        +getNextAvailableBucket(slotId) Bucket
    }

    class BundleEngine {
        +evaluateBooking(booking) Adjustment[]
        +checkPattern(rule, lineItems) bool
        +calculateDiscount(rule, lineItems) Decimal
    }

    class CartService {
        +addItem(userId, locationId, slotId, planId) LineItem
        +removeItem(lineItemId) void
        +getCart(userId) PurchaseOrder
        +checkout(purchaseOrderId) Receipt
    }

    class SoftLockService {
        +createLock(locationId, slotId, userId) SoftLock
        +extendLock(lockId) SoftLock
        +releaseLock(lockId) void
        +cleanExpiredLocks() int
    }

    class SnapshotService {
        +generate(bookingId) Snapshot
        +verify(snapshotId) bool
        -calculateHash(data) string
    }

    class PaymentService {
        +processPayment(amount, currency, method) PaymentResult
        +refund(transactionRef, amount) RefundResult
    }

    class ExchangeRateService {
        +getCurrentRate(from, to) ExchangeRate
        +convert(amount, from, to) Decimal
        +updateRate(from, to, rate, source) void
    }

    class AuditService {
        +log(userId, action, entity, entityId, changes, reason) void
        +getHistory(entityId) AuditLog[]
    }

    CartService --> PricingEngine : usa para calcular precios
    CartService --> BucketManager : verifica y consume inventario
    CartService --> BundleEngine : evalúa descuentos dinámicos
    CartService --> SoftLockService : bloquea y libera asientos
    CartService --> PaymentService : procesa cobros
    CartService --> SnapshotService : genera capturas inmutables
    CartService --> ExchangeRateService : convierte monedas
    CartService --> AuditService : registra operaciones

    PricingEngine --> FenceEvaluator : evalúa vallas
    BucketManager --> AuditService : registra consumo
    ExchangeRateService --> AuditService : registra cambios de tasa
```

---

## 11. Mapa de Relaciones por Capa

```mermaid
graph LR
    subgraph "CAPA 1: PRODUCTO"
        FF[FareFamily]
        FB[FareBasis]
        OV[Override]
        FF --> FB
        FF --> OV
    end

    subgraph "CAPA 2: TEMPORAL"
        EV[Event]
        TS[TimeSlot]
        PP[PricePlan]
        BD[BlackoutDate]
        EV --> TS
        EV --> PP
        PP --> BD
    end

    subgraph "CAPA 3: INVENTARIO"
        LOC[Location]
        IB[InventoryBucket]
        EV --> LOC
        PP --> IB
        TS --> IB
    end

    subgraph "CAPA 4: FILTROS"
        FE[Fence]
        MEM[Membership]
        PP --> FE
    end

    subgraph "CAPA 5: ORDENES"
        PO[PurchaseOrder]
        BK[Booking]
        LI[LineItem]
        BR[BundleRule]
        ADJ[Adjustment]
        PO --> BK
        BK --> LI
        BK --> ADJ
        BR --> ADJ
    end

    subgraph "CAPA 6: INTEGRIDAD"
        SN[Snapshot]
        SL[SoftLock]
        ER[ExchangeRate]
        AL[AuditLog]
    end

    FF --> PP
    LI --> LOC
    LI --> TS
    LI --> PP
    LI --> IB
    BK --> SN
    LOC --> SL
    TS --> SL

    style FF fill:#4CAF50,color:#fff
    style FB fill:#4CAF50,color:#fff
    style OV fill:#4CAF50,color:#fff
    style EV fill:#2196F3,color:#fff
    style TS fill:#2196F3,color:#fff
    style PP fill:#2196F3,color:#fff
    style BD fill:#2196F3,color:#fff
    style LOC fill:#FF9800,color:#fff
    style IB fill:#FF9800,color:#fff
    style FE fill:#9C27B0,color:#fff
    style MEM fill:#9C27B0,color:#fff
    style PO fill:#F44336,color:#fff
    style BK fill:#F44336,color:#fff
    style LI fill:#F44336,color:#fff
    style BR fill:#F44336,color:#fff
    style ADJ fill:#F44336,color:#fff
    style SN fill:#607D8B,color:#fff
    style SL fill:#607D8B,color:#fff
    style ER fill:#607D8B,color:#fff
    style AL fill:#607D8B,color:#fff
```

---

## 12. Diagrama de Flujo: Motor de Bundles

```mermaid
flowchart TD
    START([Booking recibido para evaluación]) --> LOAD[Cargar BundleRules activas ordenadas por prioridad]
    LOAD --> LOOP{¿Más reglas por evaluar?}

    LOOP -- No --> RETURN[Retornar lista de Adjustments]
    LOOP -- Sí --> RULE[Tomar siguiente regla]

    RULE --> CHECK1{¿min_adultos cumplido?}
    CHECK1 -- No --> SKIP[Regla no aplica]
    CHECK1 -- Sí --> CHECK2{¿min_ninos cumplido?}

    CHECK2 -- No --> SKIP
    CHECK2 -- Sí --> CHECK3{¿min_tickets cumplido?}

    CHECK3 -- No --> SKIP
    CHECK3 -- Sí --> CHECK4{¿misma_booking requerida?}

    CHECK4 -- Sí, y no se cumple --> SKIP
    CHECK4 -- Sí, y se cumple --> CHECK5{¿membresía_requerida?}
    CHECK4 -- No requerida --> CHECK5

    CHECK5 -- Requerida y no tiene --> SKIP
    CHECK5 -- OK --> MATCH[🎯 Patrón detectado]

    MATCH --> CALC{Tipo de descuento}
    CALC -- FIJO --> FIXED[Crear Adjustment: -$N]
    CALC -- PORCENTUAL --> PCT[Crear Adjustment: -%N del subtotal]
    CALC -- ESCALONADO --> SCALED[Calcular escalón según cantidad]

    FIXED --> ADD[Agregar Adjustment a la lista]
    PCT --> ADD
    SCALED --> ADD

    ADD --> ACUM{¿Regla es acumulable?}
    ACUM -- Sí --> LOOP
    ACUM -- No --> RETURN

    SKIP --> LOOP

    RETURN --> END([Adjustments listos para el Booking])
```

---

## Índice Rápido de Diagramas

| # | Tipo | Nombre | ¿Qué muestra? |
|---|------|--------|---------------|
| 1 | ERD | Modelo Completo | Todas las entidades y relaciones |
| 2 | Flowchart | Proceso de Compra | Flujo completo de la compra E2E |
| 3 | Flowchart | Evaluación de Vallas | Cómo se filtran planes por vallas y membresía |
| 4 | State | Ciclo del Asiento | Estados: Libre → Retenido → Vendido → Completado |
| 5 | State | Ciclo de Purchase Order | Estados: Borrador → Pagado → Reembolsado |
| 6 | State | Ciclo del Override | Estados: Borrador → Activo → Expirado → Archivado |
| 7 | Sequence | Checkout Completo | Interacción entre todos los servicios |
| 8 | Sequence | Expiración de Soft Lock | Cron job de limpieza |
| 9 | Sequence | Cambio de Tasa | Admin actualiza tasa con audit log |
| 10 | Class | Servicios | Relaciones entre servicios de negocio |
| 11 | Graph | Mapa por Capas | Vista de pájaro de todas las relaciones |
| 12 | Flowchart | Motor de Bundles | Lógica de evaluación de descuentos dinámicos |

---

> **Anterior:** [← Modelos de Base de Datos](./09-modelos-base-de-datos.md)  
> **Volver al índice:** [Índice General](./00-indice-general.md)
