# 🏟️ Capa 3: Inventario y Capacidad — La Gestión del Espacio

> **Pregunta que responde esta capa:** *"¿Cómo vendo el mismo espacio físico a diferentes precios sin sobrevender ni dejar dinero en la mesa?"*

---

## 📌 Resumen Ejecutivo

Esta capa resuelve el problema más rentable de un negocio basado en espacios: **cómo maximizar ingresos vendiendo el mismo recurso físico a distintos niveles de precio**. Lo logra mediante tres mecanismos: las **Cubetas de Inventario** (segmentan cupos lógicamente), la separación de **Aforo Lógico vs. Físico** (permiten competencia entre promociones) y la **Continuidad de Asiento** (controlan la experiencia en reservas multidía).

---

## 3.1 Cubetas de Inventario (Buckets)

### ¿Qué es?

Un **Bucket** es un **límite lógico** que el sistema impone sobre un espacio físico para controlar cuántos cupos se venden a cada nivel de precio. El espacio físico es uno solo, pero el sistema lo "corta" en porciones virtuales.

> 🎯 **Analogía:** Imagina un avión con 200 asientos. La aerolínea no vende los 200 al mismo precio. Reserva 30 para "Económica Promo" a $100, 120 para "Económica Regular" a $200 y 50 para "Ejecutiva" a $500. Los asientos son iguales físicamente (en la misma sección), pero la **cantidad disponible a cada precio** está controlada por Buckets.

### Atributos de un Bucket

| Atributo | Descripción | Ejemplo |
|----------|-------------|---------|
| `nombre` | Nombre identificador | "Bucket Promo", "Bucket Regular" |
| `price_plan_id` | Plan de precio asociado | FK → `PP-EARLY-2026-Q2` |
| `capacidad` | Cupos asignados a este bucket | `20` |
| `vendidos` | Cupos ya vendidos | `14` |
| `disponibles` | Cupos restantes (calculado) | `6` |
| `estado` | Estado actual | `ABIERTO`, `AGOTADO`, `CERRADO` |
| `orden_consumo` | Orden en que se consume | `1` (se agota primero) |

### Ejemplo Práctico: Salón con 100 Sillas

```
  SALÓN PRINCIPAL — 100 sillas físicas
  Evento: Congreso TechSummit 2026

  ┌──────────────────────────────────────────────────────────┐
  │                                                          │
  │   ┌─────────────────┐                                    │
  │   │  BUCKET PROMO   │  20 cupos  →  Plan "Early Bird"   │
  │   │  ████████░░░░░░ │  14 vendidos, 6 disponibles       │
  │   │  $30 USD c/u    │  Estado: ABIERTO                  │
  │   └─────────────────┘                                    │
  │                                                          │
  │   ┌─────────────────┐                                    │
  │   │  BUCKET REGULAR │  60 cupos  →  Plan "Regular"      │
  │   │  ██░░░░░░░░░░░░ │  8 vendidos, 52 disponibles      │
  │   │  $50 USD c/u    │  Estado: ABIERTO                  │
  │   └─────────────────┘                                    │
  │                                                          │
  │   ┌─────────────────┐                                    │
  │   │  BUCKET PREMIUM │  20 cupos  →  Plan "VIP"          │
  │   │  ░░░░░░░░░░░░░░ │  0 vendidos, 20 disponibles      │
  │   │  $120 USD c/u   │  Estado: ABIERTO                  │
  │   └─────────────────┘                                    │
  │                                                          │
  │   Total: 20 + 60 + 20 = 100 cupos = 100 sillas físicas  │
  └──────────────────────────────────────────────────────────┘
```

### Flujo de Consumo de Buckets

```
  1. Cliente busca un boleto
  
  2. Sistema evalúa Buckets en orden de consumo:
     
     Bucket Promo (orden 1) → ¿Tiene cupos? 
       │
       ├── SÍ → Ofrece $30 USD
       │
       └── NO (agotado) → Pasa al siguiente
                │
                ▼
     Bucket Regular (orden 2) → ¿Tiene cupos?
       │
       ├── SÍ → Ofrece $50 USD
       │
       └── NO (agotado) → Pasa al siguiente
                │
                ▼
     Bucket Premium (orden 3) → ¿Tiene cupos?
       │
       ├── SÍ → Ofrece $120 USD
       │
       └── NO → "Evento Agotado"
```

### ¿Por qué es importante?

| Estrategia | Sin Buckets | Con Buckets |
|------------|-------------|-------------|
| Venta a un solo precio ($50) | 100 × $50 = **$5,000** | — |
| Venta segmentada | No es posible | 20×$30 + 60×$50 + 20×$120 = **$6,000** |
| **Diferencia** | — | **+$1,000 (+20%)** con el mismo espacio |

Los Buckets permiten una **estrategia de Revenue Management**: vender barato al principio para llenar rápido, y caro al final para maximizar el ingreso por asiento.

---

## 3.2 Aforo Lógico vs. Aforo Físico

### ¿Qué es?

- **Aforo Físico:** Es inmutable. Es la cantidad real de asientos/espacios que tiene el lugar. El salón tiene 100 sillas y punto. No puedes cambiar eso con software.
- **Aforo Lógico:** Es la **interpretación del sistema** sobre cómo se vende ese espacio. Permite que varias promociones "compitan" simultáneamente por el mismo aforo físico.

> 🎯 **Analogía:** Un teatro tiene 500 butacas (aforo físico). El gerente decide: "Venderé 200 por Ticketmaster, 200 por la taquilla del teatro y 100 por una app VIP". Cada canal tiene un aforo lógico de cuántos puede vender. Los tres canales compiten por las mismas butacas físicas.

### Visualización de la Competencia

```
  AFORO FÍSICO: 100 Sillas (inmutable)
  ═══════════════════════════════════════

  AFORO LÓGICO (Buckets compitiendo):

  ┌─ Bucket A: "Promo Early" ─────────┐
  │  Capacidad: 20                     │
  │  ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░ (14/20)    │──┐
  └────────────────────────────────────┘  │
                                          │
  ┌─ Bucket B: "Regular" ─────────────┐  │   ┌────────────────┐
  │  Capacidad: 60                     │  ├──▶│ AFORO FÍSICO   │
  │  ▓▓░░░░░░░░░░░░░░░░░░ (8/60)     │──┤   │ 100 sillas     │
  └────────────────────────────────────┘  │   │ 22 ocupadas    │
                                          │   │ 78 libres      │
  ┌─ Bucket C: "VIP Premium" ─────────┐  │   └────────────────┘
  │  Capacidad: 20                     │  │
  │  ░░░░░░░░░░░░░░░░░░░░ (0/20)     │──┘
  └────────────────────────────────────┘

  ⚠️ Suma de Buckets (20+60+20) = 100 = Aforo Físico ✅
  ⚠️ El sistema NUNCA permite que la suma de Buckets
     supere el Aforo Físico.
```

### Regla de Integridad: La Ecuación Sagrada

```
  ∑ (capacidad de todos los Buckets) ≤ Aforo Físico

  SI se viola esta regla:
  → ERROR FATAL: "Overbooking detectado"
  → El sistema BLOQUEA la creación del Bucket
  → Se registra en el Audit Log
```

### Variante: Buckets Compartidos (Overbooking Controlado)

En algunos modelos de negocio, se permite **deliberadamente** que la suma de Buckets supere el aforo físico, apostando a que no todos comprarán:

```
  Aforo Físico: 100 sillas

  Bucket Promo:   30 cupos  ─┐
  Bucket Regular: 80 cupos  ─┤── Total: 130 (30% overbooking)
  Bucket Premium: 20 cupos  ─┘

  ⚠️ Esto requiere un FLAG explícito: "allow_overbooking: true"
  ⚠️ Y un límite máximo de overbooking configurable (ej. 130%)
  ⚠️ El sistema monitorea las ventas REALES y cierra Buckets
     cuando el aforo físico se alcanza.
```

---

## 3.3 Continuidad de Asiento (Seating Continuity)

### ¿Qué es?

En reservas que abarcan **múltiples días** (ej. un congreso de 3 días o una temporada de teatro), la **Continuidad de Asiento** define si el cliente debe sentarse en la **misma silla todos los días** o si puede elegir una **silla diferente cada jornada**.

> 🎯 **Analogía:** En un cine de temporada, ¿tu abono es para "la butaca 42 siempre" o para "cualquier butaca disponible cada día"? La primera es **Asiento Fijo**; la segunda es **Asiento Variable**.

### Modos de Continuidad

| Modo | Comportamiento | Cuándo usarlo |
|------|---------------|--------------|
| **FIJO** (`FIXED`) | El sistema asigna un asiento específico y lo bloquea para todos los días de la reserva | Congresos con puestos de trabajo asignados, teatro de temporada |
| **VARIABLE** (`FLEXIBLE`) | El cliente puede elegir un asiento diferente cada día según disponibilidad | Coworking, salas de reuniones, eventos sin asignación |
| **PREFERENTE** (`PREFERRED`) | El sistema intenta reasignar el mismo asiento, pero si no está disponible, ofrece el más cercano | Cines con abonos, iglesias con bancos |

### Ejemplo: Congreso de 3 Días

```
  Modo FIJO (FIXED):
  ┌──────────┬──────────┬──────────┐
  │  DÍA 1   │  DÍA 2   │  DÍA 3   │
  │ Silla #42│ Silla #42│ Silla #42│  ← Misma silla GARANTIZADA
  └──────────┴──────────┴──────────┘
  
  Modo VARIABLE (FLEXIBLE):
  ┌──────────┬──────────┬──────────┐
  │  DÍA 1   │  DÍA 2   │  DÍA 3   │
  │ Silla #42│ Silla #17│ Silla #85│  ← Puede ser cualquiera
  └──────────┴──────────┴──────────┘
  
  Modo PREFERENTE (PREFERRED):
  ┌──────────┬──────────┬──────────┐
  │  DÍA 1   │  DÍA 2   │  DÍA 3   │
  │ Silla #42│ Silla #42│ Silla #43│  ← Intenta la misma;
  └──────────┴──────────┴──────────┘    si no puede, la más cercana
```

### Impacto en la Base de Datos

```
  Modo FIJO:
  → Crea UNA reserva de asiento que abarca TODOS los Time Slots
  → Bloquea ese asiento en todos los Slots simultáneamente
  → Si un solo Slot no tiene ese asiento libre → RECHAZO total

  Modo VARIABLE:
  → Crea N reservas independientes (una por Slot/día)
  → Cada Slot se evalúa por separado
  → Mayor flexibilidad, menor bloqueo de inventario

  Modo PREFERENTE:
  → Crea N reservas con una "preferencia" soft
  → Usa un algoritmo de proximidad si la primera opción falla
```

### Implicaciones Técnicas

```
// Modelo de datos sugerido
InventoryBucket {
  id: UUID
  price_plan_id: UUID (FK → PricePlan)
  nombre: String
  capacidad: Number
  vendidos: Number
  disponibles: Number (calculado: capacidad - vendidos)
  estado: Enum ["ABIERTO", "AGOTADO", "CERRADO"]
  orden_consumo: Number
  allow_overbooking: Boolean (default: false)
  overbooking_limit_pct: Number | null  // ej. 130
  creado_en: DateTime
  actualizado_en: DateTime
}

SeatReservation {
  id: UUID
  line_item_id: UUID (FK → LineItem)
  location_id: UUID (FK → Location/Seat)
  time_slot_id: UUID (FK → TimeSlot)
  continuity_mode: Enum ["FIXED", "FLEXIBLE", "PREFERRED"]
  continuity_group_id: UUID | null  // agrupa reservas multidía del mismo cliente
  estado: Enum ["RETENIDO", "CONFIRMADO", "LIBERADO"]
  creado_en: DateTime
}
```

---

## 🔗 Relación entre los Conceptos de esta Capa

```
┌──────────────────────────────────────┐
│          AFORO FÍSICO                │
│   (Inmutable: 100 sillas reales)     │
└───────────────┬──────────────────────┘
                │
                │ Se divide lógicamente en:
                ▼
┌──────────────────────────────────────┐
│         INVENTORY BUCKETS            │
│                                      │
│  ┌─────────┐ ┌─────────┐ ┌────────┐│
│  │Bucket A │ │Bucket B │ │Bucket C││
│  │ 20 cupos│ │ 60 cupos│ │20 cupos││
│  │  $30    │ │   $50   │ │  $120  ││
│  └─────────┘ └─────────┘ └────────┘│
│                                      │
│  ∑ = 100 ≤ Aforo Físico ✅           │
└───────────────┬──────────────────────┘
                │
                │ Al hacer reservas multidía:
                ▼
┌──────────────────────────────────────┐
│      CONTINUIDAD DE ASIENTO          │
│                                      │
│  FIJO: Silla #42 todos los días     │
│  VARIABLE: Cualquier silla/día      │
│  PREFERENTE: #42 si es posible      │
└──────────────────────────────────────┘
```

---

## ✅ Checklist de Comprensión

Antes de pasar a la siguiente capa, asegúrate de poder responder estas preguntas:

- [ ] ¿Puedo explicar por qué vender con Buckets genera más ingresos que un precio único?
- [ ] ¿Entiendo la diferencia entre aforo físico y aforo lógico?
- [ ] ¿Puedo describir qué pasa cuando un Bucket se agota? ¿El sistema muestra error o busca otro Bucket?
- [ ] ¿Puedo enumerar los tres modos de Continuidad de Asiento y dar un caso de uso para cada uno?
- [ ] ¿Entiendo por qué la suma de Buckets nunca debe superar el aforo físico (excepto con overbooking explícito)?

---

> **Anterior:** [← Capa 2: Capa Temporal](./02-capa-temporal.md)  
> **Siguiente:** [Capa 4: Filtros y Decisión →](./04-capa-filtros-decision.md)
