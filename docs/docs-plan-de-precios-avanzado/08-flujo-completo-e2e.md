# 🔄 Flujo Completo E2E — Recorrido de una Compra de Principio a Fin

> **Propósito:** Este documento traza el camino completo de una compra real a través de las 6 capas del sistema. Desde que el usuario busca un evento hasta que recibe su recibo.

---

## 📋 Escenario

**Juan Pérez** quiere comprar boletos para el **Congreso TechSummit 2026** (15 de Mayo). Va a llevar a toda su familia: él (adulto), su esposa (adulta) y sus dos hijos (niños). Compra desde la **App Móvil** en **Venezuela**. Tiene **Membresía Oro**. La fecha de hoy es **10 de Marzo de 2026**.

---

## Paso 1: Búsqueda — Capa 1 (Producto) + Capa 2 (Temporal)

Juan abre la app y busca "TechSummit 2026".

```
  ┌─────────────────────────────────────────────────┐
  │              BÚSQUEDA DEL USUARIO                │
  │                                                   │
  │  📅 Evento: TechSummit 2026                       │
  │  📅 Fecha de uso: 15 de Mayo de 2026              │
  │  📅 Fecha actual: 10 de Marzo de 2026             │
  │  📍 País: Venezuela                               │
  │  📱 Canal: App Móvil                              │
  │  👤 Membresía: Oro                                │
  │  👨‍👩‍👧‍👦 Pasajeros: 2 Adultos + 2 Niños               │
  └─────────────────────────────────────────────────┘
```

**El sistema identifica:**
- El evento existe ✅
- La fecha de uso (15 Mayo) está dentro del rango válido ✅
- El 15 de Mayo NO es un Blackout Date ✅

**Planes de Precio activos para este evento:**

| Plan | Familia | Precio | Ventana de Venta | Estado hoy (10 Mar) |
|------|---------|--------|-----------------|-------------------|
| Early Bird | Estándar | $30 USD | Ene 1 - Feb 28 | ❌ CERRADA |
| Regular | Estándar | $50 USD | Mar 1 - Abr 15 | ✅ ABIERTA |
| Last Minute | Estándar | $75 USD | Abr 16 - May 15 | ❌ NO ABIERTA AÚN |
| Promo Mobile VE | Estándar | $40 USD | Feb 1 - Abr 30 | ✅ ABIERTA |

**Resultado:** Planes "Regular" y "Promo Mobile VE" están dentro de su Ventana de Venta.

---

## Paso 2: Filtrado — Capa 4 (Filtros y Decisión)

El sistema ahora evalúa las **Vallas** de cada plan activo contra el perfil de Juan.

```
  PLAN "Regular" ($50 USD)
  ┌──────────────────────────────────────┐
  │  Vallas: Ninguna (abierto a todos)  │
  │  Resultado: ✅ VISIBLE               │
  └──────────────────────────────────────┘

  PLAN "Promo Mobile VE" ($40 USD)
  ┌──────────────────────────────────────┐
  │  Valla 1: País = VE                 │
  │    Juan está en Venezuela → ✅        │
  │                                       │
  │  Valla 2: Canal = MOBILE             │
  │    Juan está en la App → ✅            │
  │                                       │
  │  Valla 3: Antelación ≥ 30 días      │
  │    Hoy: 10 Mar → Evento: 15 May      │
  │    Diferencia: 66 días → ✅            │
  │                                       │
  │  Resultado: ✅ VISIBLE                │
  └──────────────────────────────────────┘
```

**Resolución de conflicto (Juan califica para 2 planes):**

```
  Plan "Promo Mobile VE": Prioridad 3, Especificidad 3 (3 vallas)
  Plan "Regular":          Prioridad 10, Especificidad 0 (0 vallas)

  🏆 Ganador: "Promo Mobile VE" ($40 USD)
     → Mayor prioridad (3 < 10) Y más específico

  El sistema muestra $40 USD como precio principal.
  (Opcionalmente muestra $50 como "precio sin descuento" tachado)
```

---

## Paso 3: Verificación de Inventario — Capa 3 (Inventario)

Juan selecciona 4 asientos: Sillas #42, #43, #44 y #45.

```
  BUCKETS DEL PLAN "Promo Mobile VE"
  ┌──────────────────────────────────────────────┐
  │                                               │
  │  Bucket "Promo Mobile":                       │
  │  Capacidad: 30 | Vendidos: 22 | Libres: 8   │
  │                                               │
  │  Juan necesita 4 cupos.                       │
  │  ¿8 ≥ 4? → SÍ ✅                              │
  │                                               │
  │  Silla #42: ¿Libre? → SÍ ✅                   │
  │  Silla #43: ¿Libre? → SÍ ✅                   │
  │  Silla #44: ¿Libre? → SÍ ✅                   │
  │  Silla #45: ¿Libre? → SÍ ✅                   │
  │                                               │
  │  Time Slot "Mañana (8:00-12:00)":             │
  │  ¿Disponible? → SÍ ✅                          │
  └──────────────────────────────────────────────┘
```

---

## Paso 4: Construcción del Carrito — Capa 5 (Órdenes)

El sistema construye la estructura de la orden:

```
  ┌─────────────────────────────────────────────────────┐
  │  PURCHASE ORDER (borrador)                           │
  │  PO-2026-00544                                       │
  │  Cliente: Juan Pérez                                 │
  │                                                      │
  │  ┌──────────────────────────────────────────────┐    │
  │  │  BOOKING #1: TechSummit — 15 Mayo — Mañana  │    │
  │  │                                               │    │
  │  │  Line Item 1: Silla #42                      │    │
  │  │    Tipo: ADULTO | Plan: Promo Mobile VE      │    │
  │  │    Fare Basis: STD-PROMO-30D                 │    │
  │  │    Precio: $40.00 USD                        │    │
  │  │                                               │    │
  │  │  Line Item 2: Silla #43                      │    │
  │  │    Tipo: ADULTO | Plan: Promo Mobile VE      │    │
  │  │    Fare Basis: STD-PROMO-30D                 │    │
  │  │    Precio: $40.00 USD                        │    │
  │  │                                               │    │
  │  │  Line Item 3: Silla #44                      │    │
  │  │    Tipo: NIÑO | Plan: Promo Mobile VE CHD    │    │
  │  │    Fare Basis: STD-PROMO-30D-CHD             │    │
  │  │    Precio: $20.00 USD                        │    │
  │  │                                               │    │
  │  │  Line Item 4: Silla #45                      │    │
  │  │    Tipo: NIÑO | Plan: Promo Mobile VE CHD    │    │
  │  │    Fare Basis: STD-PROMO-30D-CHD             │    │
  │  │    Precio: $20.00 USD                        │    │
  │  └──────────────────────────────────────────────┘    │
  │                                                      │
  │  Subtotal bruto: $120.00 USD                         │
  └─────────────────────────────────────────────────────┘
```

---

## Paso 5: Motor de Bundles — Capa 5 (Empaquetado)

El Bundle Engine evalúa el contenido del Booking:

```
  ┌──────────────────────────────────────────────────┐
  │              BUNDLE ENGINE                        │
  │                                                    │
  │  Regla: "Pack Familiar 2+2"                        │
  │  Condición: ≥2 ADULTOS + ≥2 NIÑOS en un Booking  │
  │                                                    │
  │  Evaluando Booking #1:                             │
  │    Adultos: 2 (Items #1, #2) ≥ 2 → ✅              │
  │    Niños:   2 (Items #3, #4) ≥ 2 → ✅              │
  │                                                    │
  │  ¡PATRÓN DETECTADO! 🎯                             │
  │                                                    │
  │  Acción: Crear Adjustment                          │
  │    Tipo: DESCUENTO_FIJO                            │
  │    Valor: -$15.00 USD                              │
  │    Descripción: "Pack Familiar 2+2"                │
  │                                                    │
  └──────────────────────────────────────────────────┘

  CARRITO ACTUALIZADO:
  ┌────────────────────────────────┐
  │  Subtotal bruto:  $120.00 USD │
  │  Bundle Familiar: -$15.00 USD │
  │  ──────────────────────────   │
  │  Subtotal neto:   $105.00 USD │
  └────────────────────────────────┘
```

---

## Paso 6: Membresía y Descuento Adicional — Capa 4

```
  ┌──────────────────────────────────────────────┐
  │  Membresía de Juan: ORO (15% descuento)     │
  │                                               │
  │  ⚠️ ¿Es acumulable con el Bundle?             │
  │                                               │
  │  Configuración del Plan:                      │
  │    acumulable_con_membresia: true             │
  │                                               │
  │  Descuento Membresía: $105.00 × 15% = $15.75 │
  │                                               │
  │  CARRITO FINAL:                               │
  │  ┌────────────────────────────────┐           │
  │  │  Subtotal bruto:   $120.00    │           │
  │  │  Bundle Familiar:  -$15.00    │           │
  │  │  Membresía Oro:    -$15.75    │           │
  │  │  ────────────────────────     │           │
  │  │  Total USD:         $89.25    │           │
  │  └────────────────────────────────┘           │
  └──────────────────────────────────────────────┘
```

---

## Paso 7: Conversión y Soft Lock — Capa 6 (Integridad)

Juan hace clic en "Proceder al Pago".

```
  ┌──────────────────────────────────────────────────┐
  │  CONVERSIÓN MULTIMONEDA                           │
  │                                                    │
  │  Moneda base: USD                                  │
  │  Moneda cobro: VES                                 │
  │  Tasa BCV vigente: 36.50 VES/USD                   │
  │  Política: PRECIO_GARANTIZADO (TTL: 15 min)        │
  │                                                    │
  │  $89.25 USD × 36.50 = 3,257.63 VES                │
  │  + IVA 16%: 3,257.63 × 0.16 = 521.22 VES          │
  │  ────────────────────────────────                  │
  │  Total: 3,778.85 VES                               │
  │  Redondeado (ROUND_UP): 3,779.00 VES              │
  │                                                    │
  ├──────────────────────────────────────────────────┤
  │  SOFT LOCK ACTIVADO 🔒                             │
  │                                                    │
  │  Silla #42: BLOQUEADA por 15 min                  │
  │  Silla #43: BLOQUEADA por 15 min                  │
  │  Silla #44: BLOQUEADA por 15 min                  │
  │  Silla #45: BLOQUEADA por 15 min                  │
  │                                                    │
  │  Timer: 15:00 ⏱️                                   │
  │  "Tienes 15 minutos para completar tu pago"       │
  └──────────────────────────────────────────────────┘
```

---

## Paso 8: Pago y Commit — Capa 5 (ACID) + Capa 6

Juan ingresa su tarjeta y confirma el pago.

```
  ┌──────────────────────────────────────────────────┐
  │           TRANSACCIÓN ACID                        │
  │                                                    │
  │  INICIO ─────────────────────────────────────     │
  │                                                    │
  │  1. Verificar Soft Locks vigentes → ✅             │
  │  2. Verificar Buckets tienen cupos → ✅            │
  │  3. Enviar a pasarela de pago...                  │
  │                                                    │
  │  ┌────────────────────────────────────┐            │
  │  │  💳 Pasarela de Pago               │            │
  │  │  Monto: 3,779.00 VES              │            │
  │  │  Tarjeta: ****-1234               │            │
  │  │  Resultado: APROBADO ✅             │            │
  │  └────────────────────────────────────┘            │
  │                                                    │
  │  4. COMMIT:                                        │
  │     ├── Sillas #42-45: Estado → VENDIDO           │
  │     ├── Bucket "Promo Mobile": vendidos += 4      │
  │     │   (22 → 26 vendidos, 4 libres)              │
  │     ├── Purchase Order: Estado → PAGADO            │
  │     ├── Booking: Estado → ACTIVO                   │
  │     └── Soft Locks: Estado → CONVERTIDO            │
  │                                                    │
  │  FIN ──────────────────────────────────────       │
  └──────────────────────────────────────────────────┘
```

---

## Paso 9: Generación del Snapshot — Capa 6

```
  ┌──────────────────────────────────────────────────────┐
  │              SNAPSHOT GENERADO 📸                      │
  │              SNP-2026-0544                             │
  │              10/Marzo/2026 — 14:23:45 UTC             │
  ├──────────────────────────────────────────────────────┤
  │                                                       │
  │  👤 Cliente: Juan Pérez (Membresía Oro)               │
  │  📱 Canal: App Móvil (Android)                       │
  │  📍 País: Venezuela                                  │
  │                                                       │
  │  💰 FINANCIERO                                        │
  │  ├── Base: USD | Cobro: VES                           │
  │  ├── Tasa: 36.50 (BCV, 10/Mar/2026 09:00)           │
  │  └── Redondeo: ROUND_UP                              │
  │                                                       │
  │  🏷️ REGLAS                                            │
  │  ├── Fare Basis: STD-PROMO-30D (×2), STD-PROMO-30D-CHD (×2) │
  │  ├── Familia: Estándar v2.3                           │
  │  ├── Plan: Promo Mobile VE                            │
  │  ├── Vallas: [GEO:VE ✅, DEVICE:MOBILE ✅, DAYS≥30 ✅] │
  │  ├── Membresía Oro: -15%                             │
  │  └── Bundle: Pack Familiar 2+2 → -$15.00             │
  │                                                       │
  │  🧾 DESGLOSE                                          │
  │  ├── 2× Adulto @ $40.00 = $80.00                    │
  │  ├── 2× Niño @ $20.00   = $40.00                    │
  │  ├── Subtotal bruto:       $120.00 USD               │
  │  ├── Bundle Familiar:      -$15.00 USD               │
  │  ├── Membresía Oro (15%):  -$15.75 USD               │
  │  ├── Subtotal neto:        $89.25 USD                │
  │  ├── IVA (16%):            $14.28 USD                │
  │  ├── Total USD:            $103.53 USD               │
  │  ├── Total VES:            3,778.85 VES              │
  │  └── Cobrado:              3,779.00 VES              │
  │                                                       │
  │  🔒 HASH: sha256:e4f8a9c2d1b3...                     │
  └──────────────────────────────────────────────────────┘
```

---

## Paso 10: Confirmación al Cliente

```
  ┌──────────────────────────────────────────────────┐
  │  📧 Email de Confirmación                         │
  │                                                    │
  │  "¡Hola Juan!"                                    │
  │                                                    │
  │  "Tu compra ha sido confirmada:"                  │
  │  📋 Orden: PO-2026-00544                          │
  │  🎪 Evento: TechSummit 2026                       │
  │  📅 Fecha: 15 de Mayo, 8:00 AM - 12:00 PM        │
  │  🪑 Asientos: #42, #43, #44, #45                  │
  │  💰 Total cobrado: 3,779.00 VES                   │
  │                                                    │
  │  🎫 4 boletos adjuntos (con QR + Fare Basis)      │
  │                                                    │
  │  "Si necesitas cambiar tu reserva, recuerda que   │
  │   tu plan Estándar permite 1 cambio de fecha      │
  │   gratis."                                        │
  └──────────────────────────────────────────────────┘
```

---

## Resumen Visual del Flujo Completo

```
  BÚSQUEDA      FILTRADO       INVENTARIO     CARRITO
  ════════      ════════       ══════════     ═══════
  ┌──────┐    ┌──────────┐   ┌──────────┐   ┌──────────┐
  │Capa 1│───▶│  Capa 4  │──▶│  Capa 3  │──▶│  Capa 5  │
  │Capa 2│    │  Vallas  │   │  Buckets │   │  PO      │
  │      │    │  Membresía│   │  Seats   │   │  Booking │
  │Evento│    │  Prioridad│   │  Slots   │   │  Items   │
  │Planes│    │          │   │          │   │  Bundles │
  └──────┘    └──────────┘   └──────────┘   └──────────┘
                                                   │
                                                   ▼
                                            ┌──────────┐
                                            │  Capa 6  │
                                            │          │
                                            │ Moneda   │
                                            │ Soft Lock│
                                            │ Pago ACID│
                                            │ Snapshot │
                                            │ Audit Log│
                                            └──────────┘
                                                   │
                                                   ▼
                                            ┌──────────┐
                                            │ ✅ COMPRA │
                                            │ COMPLETA  │
                                            │          │
                                            │ Email +  │
                                            │ Boletos  │
                                            └──────────┘
```

---

## ✅ Checklist Final de Comprensión

Si puedes responder todas estas preguntas, dominas el sistema:

- [ ] ¿Puedo explicar por qué Juan vio $40 USD y no $50 USD?
- [ ] ¿Qué hubiera pasado si Juan compraba desde el navegador web en vez de la App?
- [ ] ¿Qué hubiera pasado si el Bucket "Promo Mobile" solo tenía 3 cupos libres en vez de 8?
- [ ] ¿Por qué el Bundle se aplicó automáticamente y no fue un producto que Juan eligió?
- [ ] ¿Qué hubiera pasado si Juan no pagaba en los 15 minutos del Soft Lock?
- [ ] ¿Dónde buscaría un auditor para verificar esta transacción 6 meses después?
- [ ] ¿Qué pasa con el precio en VES si la tasa de cambio sube mañana?

---

> **Anterior:** [← Glosario General](./07-glosario.md)  
> **Volver al índice:** [Índice General](./00-indice-general.md)
