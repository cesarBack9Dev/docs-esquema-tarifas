# 🏦 Capa 6: Integridad Financiera y Auditoría — La Verdad Histórica

> **Pregunta que responde esta capa:** *"¿Cómo garantizo que cada centavo que cobré sea rastreable, auditable e inmutable, incluso si los precios cambian después?"*

---

## 📌 Resumen Ejecutivo

Esta es la capa **legal y contable** que protege al negocio ante reclamos, auditorías y discrepancias financieras. Implementa cuatro mecanismos: la **Lógica Multimoneda** (protección contra la inflación), la **Captura (Snapshot)** (fotografía inmutable de la transacción), el **Bloqueo Suave (Soft Lock)** (reserva temporal del inventario) y el **Registro de Auditoría** (vigilancia de cambios administrativos).

---

## 6.1 Lógica Multimoneda

### ¿Qué es?

El sistema define sus precios base en una **moneda dura** (ej. USD) para protegerse de la inflación y la volatilidad, pero calcula y cobra en la **moneda local** (ej. VES, COP, ARS) utilizando una tasa de cambio dinámica que se actualiza constantemente.

> 🎯 **Analogía:** Un hotel internacional publica sus tarifas en dólares (porque el dólar es estable), pero cuando un huésped de Venezuela paga en la recepción, le cobran en bolívares usando la tasa de cambio de ese momento. Si el bolívar se devalúa al día siguiente, el hotel no pierde dinero porque su precio base sigue en dólares.

### Flujo de Conversión

```
  PRECIO BASE (inmutable)          PRECIO DE COBRO (calculado)
  ═══════════════════════          ════════════════════════════
  
  $50.00 USD                       
       │                           
       │  × Tasa del día           
       │  (36.50 VES/USD)          
       │                           
       ▼                           
  $50.00 × 36.50 = 1,825.00 VES   
       │                           
       │  + Impuestos (IVA 16%)    
       │  1,825.00 × 0.16 = 292   
       │                           
       ▼                           
  Total cobrado: 2,117.00 VES     
       │                           
       │  Política de redondeo     
       │  (ROUND_UP al entero)     
       │                           
       ▼                           
  Monto final: 2,117.00 VES ✅    
```

### Componentes del Modelo Multimoneda

| Componente | Descripción | Ejemplo |
|------------|-------------|---------|
| `moneda_base` | Moneda en la que se definen los precios | `USD` |
| `moneda_cobro` | Moneda en la que se cobra al cliente | `VES` |
| `tasa_cambio` | Factor de conversión vigente | `36.50` |
| `fuente_tasa` | De dónde viene la tasa | `BCV` (Banco Central), `API externa`, `Manual` |
| `fecha_hora_tasa` | Momento exacto de captura de la tasa | `2026-04-18T18:05:00Z` |
| `politica_redondeo` | Cómo redondear decimales | `ROUND_UP`, `ROUND_DOWN`, `ROUND_HALF` |
| `impuestos` | Lista de impuestos aplicables | `[{nombre: "IVA", porcentaje: 16}]` |

### ¿Qué pasa si la tasa cambia durante la compra?

```
  ┌─────────────────────────────────────────────────────┐
  │ MOMENTO 1: Usuario ve el precio (18:00:00)          │
  │   Tasa: 36.50 → Precio mostrado: 1,825.00 VES     │
  │                                                      │
  │ MOMENTO 2: Usuario hace clic en "Pagar" (18:05:00) │
  │   Tasa actualizada: 37.00                           │
  │                                                      │
  │ ¿QUÉ HACER?                                         │
  │                                                      │
  │ OPCIÓN A: "Precio Garantizado" (TTL de 15 min)     │
  │   → Se usa la tasa del Momento 1 (36.50)            │
  │   → El usuario paga 1,825.00 VES                    │
  │   → El negocio absorbe la diferencia                 │
  │                                                      │
  │ OPCIÓN B: "Tasa al Momento del Pago"                │
  │   → Se recalcula con tasa del Momento 2 (37.00)     │
  │   → El usuario paga 1,850.00 VES                    │
  │   → Se muestra aviso: "El precio se actualizó"      │
  │                                                      │
  │ ⚠️ La opción es CONFIGURABLE por el administrador   │
  └─────────────────────────────────────────────────────┘
```

### Implicaciones Técnicas

```
// Modelo de datos sugerido
ExchangeRate {
  id: UUID
  moneda_origen: String (ISO 4217)  // "USD"
  moneda_destino: String (ISO 4217) // "VES"
  tasa: Decimal (precisión 6)       // 36.500000
  fuente: Enum ["BCV", "API_EXTERNA", "MANUAL"]
  vigente_desde: DateTime
  vigente_hasta: DateTime | null
  creado_por: UUID (FK → Usuario)
  creado_en: DateTime
}

Tax {
  id: UUID
  nombre: String        // "IVA"
  codigo: String        // "IVA_16"
  porcentaje: Decimal   // 16.00
  aplica_a: Enum ["TODOS", "POR_EVENTO", "POR_FAMILIA"]
  activo: Boolean
}

MultiCurrencyConfig {
  moneda_base: String         // "USD"
  moneda_cobro_default: String // "VES"
  politica_tasa: Enum ["PRECIO_GARANTIZADO", "TASA_AL_PAGO"]
  ttl_precio_garantizado_min: Number  // 15 (minutos)
  politica_redondeo: Enum ["ROUND_UP", "ROUND_DOWN", "ROUND_HALF"]
}
```

---

## 6.2 La Captura (Snapshot)

### ¿Qué es?

El **Snapshot** es una **"fotografía" inmutable** que el sistema toma en el momento exacto del pago. Este documento congela el estado completo de la transacción: el precio, la tasa de cambio, las reglas de la Familia, los Bundles aplicados y los impuestos. **Nunca se modifica después de crearse.**

> 🎯 **Analogía:** Cuando firmas un contrato notariado, el notario toma una copia exacta del documento con la fecha y hora. Si después alguien cambia las condiciones del contrato original, la copia notariada demuestra cuáles eran las condiciones al momento de firmar. El Snapshot es esa copia notariada digital.

### ¿Qué guarda un Snapshot?

```
  ┌──────────────────────────────────────────────────────┐
  │              SNAPSHOT SNP-2026-0544                    │
  │              18/Abril/2026 — 18:05:00 UTC             │
  ├──────────────────────────────────────────────────────┤
  │                                                       │
  │  📋 DATOS DEL CLIENTE                                 │
  │  ├── Nombre: Juan Pérez                               │
  │  ├── Membresía: ORO                                   │
  │  └── Dispositivo: App Móvil (Android)                │
  │                                                       │
  │  💰 CONTEXTO FINANCIERO                               │
  │  ├── Moneda base: USD                                 │
  │  ├── Moneda de cobro: VES                             │
  │  ├── Tasa de cambio: 36.50                            │
  │  ├── Fuente de tasa: BCV                              │
  │  └── Política de redondeo: ROUND_UP                   │
  │                                                       │
  │  🏷️ REGLAS APLICADAS                                  │
  │  ├── Fare Basis: ["PROMO-ADL", "PROMO-CHD"]           │
  │  ├── Familia: "Estándar" v2.3                         │
  │  ├── Plan: "Early Bird Q2-2026"                       │
  │  ├── Vallas superadas: [GEO:VE, DEVICE:MOBILE]        │
  │  └── Bundles:                                         │
  │      └── "Pack Familiar 2+2" → -$15.00 USD            │
  │                                                       │
  │  🧾 DESGLOSE                                          │
  │  ├── Subtotal bruto: $150.00 USD                      │
  │  ├── Descuento bundle: -$15.00 USD                    │
  │  ├── Subtotal neto: $135.00 USD                       │
  │  ├── Impuestos (IVA 16%): $21.60 USD                  │
  │  ├── Total USD: $156.60 USD                           │
  │  ├── Total VES: 5,715.90 VES                          │
  │  └── Total cobrado: 5,716.00 VES (redondeado)        │
  │                                                       │
  │  🔒 METADATOS DE INTEGRIDAD                           │
  │  ├── Versión del sistema: 1.4.2                       │
  │  ├── Hash de integridad: sha256:a3f8b2...             │
  │  └── Firmado: true                                    │
  │                                                       │
  └──────────────────────────────────────────────────────┘
```

### ¿Por qué es necesario?

| Escenario | Sin Snapshot | Con Snapshot |
|-----------|-------------|-------------|
| Cliente reclama "me cobraron de más" | Sin evidencia. Palabra del cliente vs. el sistema | Se consulta el Snapshot: muestra el precio exacto, tasa y reglas al momento del pago |
| Auditoría fiscal pregunta por una transacción de hace 6 meses | Los precios actuales son diferentes; no se puede reconstruir | El Snapshot tiene la "foto" exacta del momento de la transacción |
| El administrador cambió la tasa de cambio ayer | Ya no se sabe qué tasa se usó en compras anteriores | El Snapshot guarda la tasa exacta del segundo en que se pagó |

### Reglas de Inmutabilidad

```
  ┌──────────────────────────────────────────────┐
  │          REGLAS DEL SNAPSHOT                  │
  │                                               │
  │  1. ❌ NUNCA se modifica después de crearse    │
  │  2. ❌ NUNCA se elimina                        │
  │  3. ✅ Solo se puede LEER                      │
  │  4. ✅ Se puede ARCHIVAR (mover a cold storage)│
  │  5. ✅ Se genera un HASH para verificar que    │
  │     nadie lo alteró                            │
  │  6. ⏰ Retención mínima: según leyes locales  │
  │     (ej. 10 años para documentos fiscales)     │
  └──────────────────────────────────────────────┘
```

---

## 6.3 Bloqueo Suave (Soft Lock / Time Limit)

### ¿Qué es?

Cuando el usuario añade un asiento al carrito, el sistema lo **bloquea temporalmente** (ej. 15 minutos) para que nadie más pueda comprarlo mientras el usuario busca su tarjeta de crédito. Si el tiempo expira sin pago, el sistema **libera el asiento automáticamente**.

> 🎯 **Analogía:** Cuando seleccionas asientos en un cine online, el sitio te dice: *"Tienes 10 minutos para completar tu compra"*. Si no pagas, los asientos vuelven a estar disponibles para otros.

### Ciclo de Vida del Soft Lock

```
  LIBRE                 RETENIDO                    VENDIDO
  ═════                 ════════                    ═══════
  
  Asiento               Usuario agrega              Pago 
  disponible    ───────▶ al carrito      ──────────▶ exitoso
  para todos            (SOFT LOCK)                 (COMMIT)
                        Timer: 15:00 ⏱️
       ▲                     │                          │
       │                     │                          │
       │              ┌──────┴─────────┐                │
       │              │                │                │
       │         Timer llega       Error de            │
       │         a 00:00           tarjeta             │
       │              │                │                │
       └──────────────┘                │                │
       Asiento LIBERADO    ◀───────────┘                │
       automáticamente     ROLLBACK                     │
                                                        ▼
                                                   VENDIDO ✅
                                                   (permanente)
```

### Configuración del Soft Lock

| Parámetro | Descripción | Valor típico |
|-----------|-------------|-------------|
| `duracion_minutos` | Tiempo máximo de retención | 10-15 minutos |
| `renovable` | Si el usuario puede extender el tiempo | `true` / `false` |
| `max_renovaciones` | Cuántas veces se puede extender | 1-2 |
| `extension_minutos` | Tiempo extra por renovación | 5 minutos |
| `alerta_previa_min` | Cuándo avisar que el tiempo se acaba | 2 minutos |

### Manejo de Expiración

```
  ┌──────────────────────────────────────────────────┐
  │ Timer: 02:00 restantes                            │
  │                                                    │
  │ 💬 "Tu reserva expira en 2 minutos.               │
  │     ¿Necesitas más tiempo?"                        │
  │                                                    │
  │     [Extender 5 min]     [Cancelar]               │
  └──────────────────────────────────────────────────┘
        │                        │
        ▼                        ▼
  Timer reinicia           Asientos liberados
  a 05:00                  inmediatamente
  (max 1 extensión)
  
  ┌──────────────────────────────────────────────────┐
  │ Timer: 00:00 — EXPIRADO                           │
  │                                                    │
  │ ❌ "Tu tiempo ha expirado.                         │
  │     Los asientos han sido liberados."              │
  │                                                    │
  │     [Buscar nuevamente]                            │
  └──────────────────────────────────────────────────┘
```

---

## 6.4 Registro de Auditoría (Audit Log)

### ¿Qué es?

Mientras el **Snapshot** vigila las compras de los clientes, el **Audit Log** vigila a los **empleados y administradores**. Registra **quién** cambió **qué**, **cuándo** y **por qué** en cualquier configuración del sistema.

> 🎯 **Analogía:** Las cámaras de seguridad de un banco no vigilan a los clientes (para eso están los guardias). Vigilan a los empleados: si un cajero abre la bóveda a las 3 AM, la cámara registra hora, identidad y acción. El Audit Log es esa cámara digital.

### ¿Qué se registra?

| Acción | Ejemplo de registro |
|--------|-------------------|
| Cambio de precio de un Plan | "admin@empresa.com cambió el precio del Plan 'Early Bird' de $30 a $35 USD el 18/04/2026 a las 14:30" |
| Modificación de tasa de cambio | "finanzas@empresa.com actualizó la tasa USD/VES de 36.50 a 37.00 el 18/04/2026 a las 09:00" |
| Creación de un Override | "gerente@empresa.com creó Override en Familia 'Básica': permite_reembolso = true, del 18 al 25 de abril" |
| Cierre manual de un Bucket | "ventas@empresa.com cerró el Bucket 'Promo Early' del evento #042 con 3 cupos restantes" |
| Cancelación de una reserva | "soporte@empresa.com canceló el Booking #BKG-789 del cliente Juan Pérez. Motivo: solicitud del cliente" |

### Estructura de un Registro

```
  ┌──────────────────────────────────────────────────────┐
  │               AUDIT LOG ENTRY                         │
  ├──────────────────────────────────────────────────────┤
  │                                                       │
  │  📅 Timestamp:  2026-04-18T14:30:00Z                  │
  │  👤 Usuario:    admin@empresa.com                     │
  │  🔑 Rol:        ADMIN_PRICING                         │
  │  🌐 IP:         192.168.1.45                          │
  │  💻 Dispositivo: Chrome/Windows                       │
  │                                                       │
  │  📋 Acción:     "UPDATE"                              │
  │  🎯 Entidad:    PricePlan                             │
  │  🆔 ID:         PP-EARLY-2026-Q2                      │
  │                                                       │
  │  📝 Cambios:                                          │
  │  ┌─────────────────┬──────────┬──────────┐            │
  │  │   Campo         │ Antes    │ Después  │            │
  │  ├─────────────────┼──────────┼──────────┤            │
  │  │ precio_base     │ 30.00    │ 35.00    │            │
  │  │ actualizado_en  │ (auto)   │ (auto)   │            │
  │  └─────────────────┴──────────┴──────────┘            │
  │                                                       │
  │  💬 Motivo:     "Ajuste por aumento de costos         │
  │                  operativos. Aprobado por gerencia."   │
  │                                                       │
  └──────────────────────────────────────────────────────┘
```

### Reglas del Audit Log

```
  ┌──────────────────────────────────────────────┐
  │          REGLAS DEL AUDIT LOG                 │
  │                                               │
  │  1. ❌ NUNCA se modifica un registro existente │
  │  2. ❌ NUNCA se elimina un registro            │
  │  3. ✅ Append-only (solo se agregan registros) │
  │  4. ✅ Cada acción administrativa genera       │
  │     exactamente UN registro                    │
  │  5. ✅ El campo "motivo" es OBLIGATORIO        │
  │     para acciones destructivas o de cambio     │
  │     de precio                                  │
  │  6. ⏰ Retención mínima: 5 años               │
  │  7. 🔒 Solo roles AUDITOR pueden consultar     │
  │     el log completo                            │
  └──────────────────────────────────────────────┘
```

### Implicaciones Técnicas

```
// Modelo de datos sugerido
Snapshot {
  id: UUID
  booking_id: UUID (FK → Booking)
  timestamp: DateTime
  datos_cliente: {
    nombre: String
    membresia: String | null
    dispositivo: String
  }
  contexto_financiero: {
    moneda_base: String
    moneda_cobro: String
    tasa_cambio: Decimal
    fuente_tasa: String
    politica_redondeo: String
  }
  reglas_aplicadas: {
    fare_basis_codes: String[]
    familia_version: String
    plan_nombre: String
    vallas_superadas: String[]
    bundles_disparados: [{
      rule_id: UUID
      nombre: String
      deduccion: Decimal
    }]
  }
  desglose: {
    subtotal_bruto: Decimal
    descuentos: Decimal
    subtotal_neto: Decimal
    impuestos: [{codigo: String, monto: Decimal}]
    total_moneda_base: Decimal
    total_moneda_cobro: Decimal
    total_cobrado: Decimal
  }
  integridad: {
    version_sistema: String
    hash: String  // SHA-256
    firmado: Boolean
  }
  creado_en: DateTime  // inmutable
}

AuditLog {
  id: UUID
  timestamp: DateTime
  usuario_id: UUID (FK → Usuario)
  usuario_email: String
  rol: String
  ip_address: String
  user_agent: String
  accion: Enum ["CREATE", "UPDATE", "DELETE", "CANCEL", "OVERRIDE"]
  entidad: String        // "PricePlan", "ExchangeRate", etc.
  entidad_id: String     // ID del recurso afectado
  cambios: [{
    campo: String
    valor_anterior: Any
    valor_nuevo: Any
  }]
  motivo: String         // obligatorio para ciertas acciones
  creado_en: DateTime    // inmutable
}

SoftLock {
  id: UUID
  location_id: UUID (FK → Location/Seat)
  time_slot_id: UUID (FK → TimeSlot)
  usuario_id: UUID (FK → User)
  session_id: String
  expira_en: DateTime
  renovaciones_usadas: Number
  estado: Enum ["ACTIVO", "EXPIRADO", "CONVERTIDO", "CANCELADO"]
  creado_en: DateTime
}
```

---

## 🔗 Relación entre los Conceptos de esta Capa

```
┌──────────────────────────────────────────────────────────┐
│                INTEGRIDAD FINANCIERA                      │
├──────────────────────────────────────────────────────────┤
│                                                           │
│  ┌──────────────┐        ┌───────────────┐               │
│  │ MULTIMONEDA  │───────▶│   SNAPSHOT     │               │
│  │              │        │               │               │
│  │ Tasa         │        │ Congela:      │               │
│  │ dinámica     │        │ • Tasa        │               │
│  │ USD → VES    │        │ • Precio      │               │
│  │              │        │ • Reglas      │               │
│  └──────────────┘        │ • Bundles     │               │
│                          │ • Impuestos   │               │
│                          └───────────────┘               │
│                                                           │
│  ┌──────────────┐        ┌───────────────┐               │
│  │  SOFT LOCK   │        │  AUDIT LOG    │               │
│  │              │        │               │               │
│  │ Bloquea      │        │ Vigila a los  │               │
│  │ asientos     │        │ empleados     │               │
│  │ por 15 min   │        │               │               │
│  │              │        │ Quién, Qué,   │               │
│  │ Protege al   │        │ Cuándo,       │               │
│  │ CLIENTE      │        │ Por qué       │               │
│  └──────────────┘        └───────────────┘               │
│                                                           │
│  SNAPSHOT protege al CLIENTE (su recibo)                  │
│  AUDIT LOG protege al NEGOCIO (contra fraude interno)     │
└──────────────────────────────────────────────────────────┘
```

---

## ✅ Checklist de Comprensión

Antes de considerar que dominas el sistema, asegúrate de poder responder:

- [ ] ¿Puedo explicar por qué los precios base se definen en moneda dura (USD) y no en moneda local?
- [ ] ¿Entiendo qué sucede si la tasa de cambio cambia entre que el usuario ve el precio y paga?
- [ ] ¿Puedo describir qué información contiene un Snapshot y por qué nunca se modifica?
- [ ] ¿Entiendo la diferencia entre Soft Lock y una venta confirmada?
- [ ] ¿Puedo explicar qué vigila el Audit Log y por qué el campo "motivo" es obligatorio?

---

> **Anterior:** [← Capa 5: Órdenes y Empaquetado](./05-capa-ordenes-empaquetado.md)  
> **Siguiente:** [Glosario General →](./07-glosario.md)
