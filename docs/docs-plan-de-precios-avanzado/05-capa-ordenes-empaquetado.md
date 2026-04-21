# 🛒 Capa 5: Órdenes y Empaquetado — La Transacción

> **Pregunta que responde esta capa:** *"¿Cómo se estructura una compra, cómo se aplican descuentos inteligentes y cómo se garantiza que nada se rompa a mitad de camino?"*

---

## 📌 Resumen Ejecutivo

Aquí es donde el cliente interactúa con su **"carrito de compras"** y el sistema calcula los totales. La capa maneja tres conceptos críticos: la **Jerarquía de la Orden** (cómo se organiza una compra), los **Bundles** (descuentos inteligentes basados en patrones) y las **Transacciones Atómicas** (la garantía de "todo o nada" para evitar compras parciales).

---

## 5.1 La Jerarquía de la Orden

### ¿Qué es?

Toda compra se organiza en una **estructura de 3 niveles** anidados. Esto permite manejar escenarios complejos como un padre comprando boletos para toda la familia, para múltiples eventos, en una sola transacción bancaria.

> 🎯 **Analogía:** Piensa en una bolsa de compras del supermercado. La **bolsa** es la Purchase Order. Dentro de la bolsa hay varias **cajas** (una de cereales, una de leche) — esas son las Reservas (Bookings). Dentro de cada caja hay **productos individuales** — esos son los Line Items.

### Los 3 Niveles

```
  ┌─────────────────────────────────────────────────────────┐
  │  NIVEL 1: PURCHASE ORDER (PO)                            │
  │  ════════════════════════════════                         │
  │  La "cesta" final. Todo lo que el cliente pagará          │
  │  en UNA sola pasada de tarjeta.                           │
  │                                                           │
  │  PO-2026-00544                                            │
  │  Cliente: Juan Pérez                                      │
  │  Total: $165 USD                                          │
  │  Estado: PENDIENTE_PAGO                                   │
  │                                                           │
  │  ┌───────────────────────────────────────────────────┐    │
  │  │  NIVEL 2: BOOKING (Reserva)                       │    │
  │  │  ════════════════════════════                      │    │
  │  │  El "sobre" que agrupa los tickets de UN evento.  │    │
  │  │                                                    │    │
  │  │  Booking #1: Congreso TechSummit (Mayo 15)        │    │
  │  │  Subtotal: $90 USD                                │    │
  │  │                                                    │    │
  │  │  ┌───────────────────────────────────────────┐     │    │
  │  │  │  NIVEL 3: LINE ITEMS (Renglones)          │     │    │
  │  │  │  ════════════════════════════               │     │    │
  │  │  │  La unidad mínima:                         │     │    │
  │  │  │  1 Asiento + 1 Plan de Precio              │     │    │
  │  │  │                                             │     │    │
  │  │  │  Item 1: Silla #42 + Plan "Regular ADL"    │     │    │
  │  │  │          $50 USD (Adulto)                   │     │    │
  │  │  │                                             │     │    │
  │  │  │  Item 2: Silla #43 + Plan "Regular CHD"    │     │    │
  │  │  │          $25 USD (Niño)                     │     │    │
  │  │  │                                             │     │    │
  │  │  │  Item 3: Silla #44 + Plan "Regular CHD"    │     │    │
  │  │  │          $25 USD (Niño)                     │     │    │
  │  │  └───────────────────────────────────────────┘     │    │
  │  │  Descuento Bundle: -$10 USD (Pack Familiar)       │    │
  │  │  Subtotal final: $80 USD                          │    │
  │  └───────────────────────────────────────────────────┘    │
  │                                                           │
  │  ┌───────────────────────────────────────────────────┐    │
  │  │  Booking #2: Taller de Python (Mayo 16)           │    │
  │  │  Subtotal: $85 USD                                │    │
  │  │                                                    │    │
  │  │  ┌───────────────────────────────────────────┐     │    │
  │  │  │  Item 4: Puesto #7 + Plan "Taller VIP"   │     │    │
  │  │  │          $85 USD (Adulto)                  │     │    │
  │  │  └───────────────────────────────────────────┘     │    │
  │  └───────────────────────────────────────────────────┘    │
  │                                                           │
  │  RESUMEN:                                                 │
  │  Booking #1:  $80 USD (después de descuento)             │
  │  Booking #2:  $85 USD                                     │
  │  ──────────────────────                                   │
  │  TOTAL PO:    $165 USD                                    │
  └─────────────────────────────────────────────────────────┘
```

### ¿Por qué 3 niveles?

| Pregunta | Respuesta del nivel |
|----------|-------------------|
| "¿Cuánto pagó en total?" | **Purchase Order** → $165 USD |
| "¿Cuánto gastó en el congreso?" | **Booking #1** → $80 USD |
| "¿Cuánto costó el ticket del niño?" | **Line Item #2** → $25 USD |
| "¿A qué evento corresponde la silla #42?" | **Line Item #1** → Booking #1 → TechSummit |

### Atributos Clave

```
  PurchaseOrder {
    id: "PO-2026-00544"
    usuario_id: FK → Juan Pérez
    bookings: [Booking#1, Booking#2]
    total_bruto: $175 USD
    total_descuentos: -$10 USD
    total_neto: $165 USD
    moneda_cobro: "VES"
    tasa_cambio: 36.50
    total_moneda_cobro: 6,022.50 VES
    estado: "PENDIENTE" | "PAGADO" | "CANCELADO" | "REEMBOLSADO"
    creado_en: DateTime
  }

  Booking {
    id: UUID
    purchase_order_id: FK → PO
    evento_id: FK → Evento
    line_items: [LineItem#1, LineItem#2, LineItem#3]
    adjustments: [Adjustment#1]
    subtotal_bruto: $100 USD
    subtotal_neto: $80 USD (después de adjustments)
    estado: "ACTIVO" | "CANCELADO"
  }

  LineItem {
    id: UUID
    booking_id: FK → Booking
    location_id: FK → Silla #42
    time_slot_id: FK → Slot Mañana Mayo 15
    price_plan_id: FK → Plan "Regular ADL"
    fare_basis_code: "STD-REG-0D"
    precio_unitario: $50 USD
    tipo_pasajero: "ADULTO" | "NIÑO" | "SENIOR"
    estado: "ACTIVO" | "CANCELADO"
  }
```

---

## 5.2 Combos y Paquetes (Bundles)

### ¿Qué es?

Un **Bundle** NO es un producto estático empaquetado de antemano. Es una **regla de inteligencia** en el carrito que observa lo que el cliente ha agregado y, si detecta un patrón, aplica un descuento automáticamente.

> 🎯 **Analogía:** No es como comprar un "Combo McDonald's" donde el combo ya existe como producto. Es como ir a un restaurante donde el mesero observa tu pedido y dice: *"Veo que pediste 2 platos fuertes y 2 postres. Eso activa nuestra promoción familiar: les descuento $10 del total"*. Si cancelas un postre, el descuento desaparece.

### ¿Cómo funciona?

```
  REGLA DE BUNDLE: "Pack Familiar 2+2"
  ┌──────────────────────────────────────────────┐
  │                                               │
  │  CONDICIÓN (Pattern Matching):                │
  │  • ≥ 2 Line Items con tipo = "ADULTO"         │
  │  • ≥ 2 Line Items con tipo = "NIÑO"           │
  │  • Todos en el MISMO Booking                  │
  │                                               │
  │  ACCIÓN (si la condición se cumple):          │
  │  • Crear un Adjustment negativo de -$15 USD   │
  │  • Aplicarlo al Booking                       │
  │                                               │
  │  REVERSIBILIDAD:                              │
  │  • Si el usuario elimina un Line Item y la    │
  │    condición ya no se cumple → ELIMINAR el    │
  │    Adjustment automáticamente                 │
  │                                               │
  └──────────────────────────────────────────────┘
```

### Ciclo de Vida de un Bundle en el Carrito

```
  ESTADO 1: Carrito con 2 adultos
  ┌──────────────────────────────┐
  │  Adulto 1:  $50             │
  │  Adulto 2:  $50             │
  │  ─────────────────          │
  │  Total:     $100            │
  │  Bundles:   Ninguno ❌       │
  └──────────────────────────────┘
           │
           │ Usuario agrega 2 niños
           ▼
  ESTADO 2: Carrito con 2 adultos + 2 niños
  ┌──────────────────────────────┐
  │  Adulto 1:  $50             │
  │  Adulto 2:  $50             │
  │  Niño 1:    $25             │
  │  Niño 2:    $25             │
  │  ─────────────────          │
  │  Subtotal:  $150            │
  │  Bundle:    -$15 ✅          │  ← Motor detectó el patrón
  │  ─────────────────          │
  │  Total:     $135            │
  └──────────────────────────────┘
           │
           │ Usuario elimina 1 niño
           ▼
  ESTADO 3: Carrito con 2 adultos + 1 niño
  ┌──────────────────────────────┐
  │  Adulto 1:  $50             │
  │  Adulto 2:  $50             │
  │  Niño 1:    $25             │
  │  ─────────────────          │
  │  Total:     $125            │
  │  Bundles:   Ninguno ❌       │  ← Bundle se revierte solo
  └──────────────────────────────┘
```

### Tipos de Bundles

| Tipo | Condición | Acción |
|------|----------|--------|
| **Familiar** | 2+ adultos + 2+ niños | Descuento fijo ($15) |
| **Grupal** | 10+ tickets del mismo tipo | Descuento porcentual (15%) |
| **Multi-evento** | Tickets para 3+ eventos diferentes | Descuento escalonado (5%, 10%, 15%) |
| **Fidelidad** | Usuario con membresía + compra mínima | Descuento adicional sobre la membresía |
| **Temporal** | Compra dentro de las primeras 24h de apertura | "Flash Deal" — descuento por urgencia |

### Adjustments (El Mecanismo del Descuento)

Un **Adjustment** es el registro contable del descuento. Se asocia al Booking y nunca modifica el precio del Line Item directamente:

```
  Adjustment {
    id: UUID
    booking_id: FK → Booking
    bundle_rule_id: FK → BundleRule  // la regla que lo disparó
    tipo: "DESCUENTO" | "RECARGO" | "IMPUESTO"
    valor: -15.00 USD
    descripcion: "Pack Familiar 2+2"
    reversible: true
    estado: "ACTIVO" | "REVERTIDO"
    creado_en: DateTime
  }

  ⚠️ El Line Item SIEMPRE muestra su precio original.
  ⚠️ El descuento vive en el Adjustment, NO en el Line Item.
  ⚠️ Esto permite rastrear exactamente de dónde vino cada descuento.
```

---

## 5.3 Transacciones Atómicas (ACID)

### ¿Qué es?

ACID es un acrónimo de base de datos que garantiza la **integridad de las operaciones** cuando múltiples cosas deben suceder simultáneamente. En el contexto de reservas, significa: **"o todo se completa exitosamente, o nada se guarda"**.

> 🎯 **Analogía:** Imagina que estás transfiriendo dinero entre dos cuentas bancarias ($100 de tu cuenta A a tu cuenta B). Si el banco cobra los $100 de tu cuenta A pero falla al depositarlos en la cuenta B, tus $100 desaparecieron. ACID previene eso: si falla el depósito, el cobro se revierte automáticamente.

### Las 4 Propiedades ACID

| Propiedad | Significado | Ejemplo en el Motor de Precios |
|-----------|-------------|-------------------------------|
| **Atomicidad** | Todo o nada | Si compras 5 asientos y el #5 ya fue vendido, los otros 4 se liberan inmediatamente |
| **Consistencia** | Los datos siempre están en un estado válido | El inventario nunca muestra -3 disponibles |
| **Aislamiento** | Transacciones paralelas no se interfieren | Si dos usuarios intentan comprar el mismo asiento al mismo tiempo, solo uno lo obtiene |
| **Durabilidad** | Lo confirmado no se pierde | Si el pago fue exitoso, ni un corte de luz borra la reserva |

### Flujo de una Transacción Atómica

```
  Usuario hace clic en "Pagar" (carrito con 3 asientos)
         │
         ▼
  ┌──────────────────────────────────────────────────┐
  │               INICIO DE TRANSACCIÓN               │
  │                                                    │
  │  PASO 1: Verificar inventario para TODOS los items│
  │  ├── Silla #42: ¿Disponible? → SÍ ✅              │
  │  ├── Silla #43: ¿Disponible? → SÍ ✅              │
  │  └── Silla #44: ¿Disponible? → SÍ ✅              │
  │                                                    │
  │  PASO 2: Reservar (Soft Lock) TODOS los items     │
  │  ├── Silla #42: BLOQUEADA 🔒                      │
  │  ├── Silla #43: BLOQUEADA 🔒                      │
  │  └── Silla #44: BLOQUEADA 🔒                      │
  │                                                    │
  │  PASO 3: Procesar pago                             │
  │  └── Enviar a pasarela de pago...                  │
  │                                                    │
  │  PASO 4: ¿Pago exitoso?                           │
  │  ├── SÍ → COMMIT                                  │
  │  │   ├── Sillas: Estado → VENDIDO ✅               │
  │  │   ├── Buckets: vendidos += 3                    │
  │  │   ├── Snapshot: Generado 📸                     │
  │  │   └── Email de confirmación → enviado           │
  │  │                                                 │
  │  └── NO → ROLLBACK                                │
  │      ├── Silla #42: LIBERADA 🔓                   │
  │      ├── Silla #43: LIBERADA 🔓                   │
  │      ├── Silla #44: LIBERADA 🔓                   │
  │      ├── Buckets: sin cambios                      │
  │      └── Error informado al cliente                │
  │                                                    │
  └──────────────────────────────────────────────────┘
```

### Escenarios de Conflicto

```
  ESCENARIO: Dos usuarios intentan comprar la Silla #42 al mismo tiempo

  ┌─────────────────┐         ┌─────────────────┐
  │   USUARIO A      │         │   USUARIO B      │
  │   (llega 0.3s    │         │   (llega 0.5s    │
  │    antes)        │         │    después)      │
  └────────┬────────┘         └────────┬────────┘
           │                           │
           │  Soft Lock #42 ✅          │
           │                           │  Intenta Soft Lock #42
           │                           │  → RECHAZADO ❌
           │                           │     (ya bloqueada)
           │                           │
           │  Paga → COMMIT ✅          │  Recibe error:
           │  #42 = VENDIDA            │  "Asiento no disponible"
           │                           │
           ▼                           ▼
     Compra exitosa              Sistema sugiere asientos
                                 alternativos (si existen)
```

### Implicaciones Técnicas

```
// Modelo de datos sugerido
BundleRule {
  id: UUID
  nombre: String
  descripcion: String
  condicion: {
    min_adultos: Number | null
    min_ninos: Number | null
    min_tickets: Number | null
    min_eventos: Number | null
    misma_booking: Boolean
    membresía_requerida: String | null
  }
  accion: {
    tipo: Enum ["DESCUENTO_FIJO", "DESCUENTO_PORCENTUAL", "DESCUENTO_ESCALONADO"]
    valor: Decimal | Decimal[]
    moneda: String (ISO 4217)
  }
  prioridad: Number
  acumulable: Boolean  // ¿Se puede combinar con otros bundles?
  activo: Boolean
  creado_en: DateTime
}

// Pseudo-código del motor de evaluación
function evaluarBundles(booking) {
  let adjustments = []
  
  for (rule of bundleRules.orderByPriority()) {
    if (rule.condicionSeCumple(booking.lineItems)) {
      adjustments.push({
        bundle_rule_id: rule.id,
        valor: rule.calcularDescuento(booking),
        tipo: "DESCUENTO"
      })
      
      if (!rule.acumulable) break  // No seguir evaluando
    }
  }
  
  return adjustments
}
```

---

## 🔗 Relación entre los Conceptos de esta Capa

```
┌──────────────────────────────────────────────────────────┐
│                   PURCHASE ORDER                          │
│            (1 por transacción bancaria)                   │
└───────────┬──────────────────────┬───────────────────────┘
            │                      │
            ▼                      ▼
   ┌──────────────┐      ┌──────────────┐
   │   BOOKING    │      │   BOOKING    │
   │  (Evento A)  │      │  (Evento B)  │
   └──────┬───────┘      └──────────────┘
          │
          ├──▶ LINE ITEM #1 (Adulto + Silla #42 + Plan X)
          ├──▶ LINE ITEM #2 (Niño + Silla #43 + Plan Y)
          ├──▶ LINE ITEM #3 (Niño + Silla #44 + Plan Y)
          │
          │    ┌───────────────────────────────┐
          └──▶ │ BUNDLE ENGINE evalúa patrón  │
               │ 1 ADL + 2 CHD → detecta      │
               │ "Pack Familiar"               │
               │                               │
               │ Crea ADJUSTMENT: -$15 USD     │
               └───────────────────────────────┘
                         │
                         ▼
               ┌───────────────────┐
               │ TRANSACCIÓN ACID  │
               │                   │
               │ TODO sale bien →  │
               │   COMMIT ✅       │
               │                   │
               │ ALGO falla →      │
               │   ROLLBACK ❌     │
               └───────────────────┘
```

---

## ✅ Checklist de Comprensión

Antes de pasar a la siguiente capa, asegúrate de poder responder estas preguntas:

- [ ] ¿Puedo explicar la diferencia entre Purchase Order, Booking y Line Item con un ejemplo?
- [ ] ¿Entiendo por qué un Bundle no es un producto estático sino una regla dinámica?
- [ ] ¿Puedo describir qué sucede cuando el usuario elimina un item del carrito que estaba activando un Bundle?
- [ ] ¿Entiendo qué significa "Atomicidad" en el contexto de comprar 5 asientos?
- [ ] ¿Puedo explicar qué pasa cuando dos usuarios intentan comprar el mismo asiento al mismo tiempo?

---

> **Anterior:** [← Capa 4: Filtros y Decisión](./04-capa-filtros-decision.md)  
> **Siguiente:** [Capa 6: Integridad Financiera →](./06-capa-integridad-financiera.md)
