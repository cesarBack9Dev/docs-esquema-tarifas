# 🗄️ Documentación Técnica: Modelos de Base de Datos

> **Propósito:** Definición exhaustiva de cada colección/tabla del sistema, sus campos, tipos, restricciones y relaciones. Este documento es la referencia para implementar el esquema en cualquier base de datos (SQL o NoSQL).

---

## Convenciones

| Convención | Significado |
|-----------|-------------|
| `PK` | Primary Key |
| `FK` | Foreign Key |
| `UQ` | Unique |
| `NN` | Not Null |
| `IDX` | Indexed |
| `CALC` | Campo calculado (no se almacena, se computa) |
| `IMMUT` | Inmutable después de creación |
| `?` | Nullable |

---

## 1. FareFamily (Familia de Tarifa)

Contenedor de reglas y beneficios que define la identidad comercial del producto.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `nombre` | `String` | `NN` | Nombre comercial ("Básica", "VIP") |
| `codigo` | `String` | `NN, UQ, IDX` | Código interno (`FAM-BAS-001`) |
| `descripcion` | `String` | | Texto visible al cliente |
| `reglas.permite_reembolso` | `Boolean` | `NN` | Si permite devolución de dinero |
| `reglas.permite_cambio_fecha` | `Boolean` | `NN` | Si permite reprogramar |
| `reglas.limite_cambios` | `Number \| "ilimitado"` | `NN` | Máximo de cambios permitidos |
| `reglas.penalidad_cancelacion` | `Decimal128` | `NN` | Porcentaje o monto de penalidad |
| `reglas.prioridad_abordaje` | `Number` | `NN` | Orden de ingreso (1 = primero) |
| `servicios_incluidos` | `String[]` | | Lista de beneficios (`["wifi", "parking"]`) |
| `activa` | `Boolean` | `NN, IDX` | Si la familia está activa |
| `creado_en` | `DateTime` | `NN, IMMUT` | Fecha de creación |
| `actualizado_en` | `DateTime` | `NN` | Última modificación |

**Índices:**
- `{ codigo: 1 }` — Unique
- `{ activa: 1 }` — Filtro rápido de familias activas

---

## 2. FareBasis (ADN del Ticket)

Código compacto que resume todas las reglas aplicables a un boleto.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `codigo` | `String(20)` | `NN, UQ, IDX` | Código alfanumérico (`VIP-PROMO-7D`) |
| `fare_family_id` | `ObjectId` | `NN, FK, IDX` | → `FareFamily._id` |
| `tipo_precio` | `Enum` | `NN, IDX` | `REGULAR`, `PROMOCIONAL`, `ANTICIPADA`, `CORPORATIVA`, `ESTUDIANTE` |
| `restriccion_temporal_dias` | `Number` | `NN` | Días mínimos de antelación (0 = sin restricción) |
| `descripcion_humana` | `String` | | Descripción legible ("VIP con promo, 7 días") |
| `activo` | `Boolean` | `NN` | Si está activo |
| `creado_en` | `DateTime` | `NN, IMMUT` | Fecha de creación |

**Índices:**
- `{ codigo: 1 }` — Unique
- `{ fare_family_id: 1, tipo_precio: 1 }` — Compuesto para búsquedas por familia

---

## 3. Override (Condición Especial)

Excepción temporal a las reglas de una Familia de Tarifa.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `fare_family_id` | `ObjectId` | `NN, FK, IDX` | → `FareFamily._id` |
| `evento_id` | `ObjectId?` | `FK, IDX` | → `Event._id` (null = override global) |
| `regla_afectada` | `String` | `NN` | Nombre del atributo a modificar |
| `valor_original` | `Mixed` | `NN` | Valor antes del override |
| `valor_nuevo` | `Mixed` | `NN` | Nuevo valor temporal |
| `fecha_inicio` | `DateTime` | `NN, IDX` | Cuándo se activa |
| `fecha_fin` | `DateTime` | `NN, IDX` | Cuándo expira |
| `motivo` | `String` | `NN` | Razón del override ("Ley gubernamental N°12345") |
| `estado` | `Enum` | `NN, IDX` | `BORRADOR`, `ACTIVO`, `EXPIRADO`, `CANCELADO`, `ARCHIVADO` |
| `prioridad` | `Number` | `NN` | Para resolver conflictos entre overrides |
| `creado_por` | `ObjectId` | `NN, FK` | → `User._id` |
| `creado_en` | `DateTime` | `NN, IMMUT` | Fecha de creación |
| `actualizado_en` | `DateTime` | `NN` | Última modificación |

**Índices:**
- `{ fare_family_id: 1, estado: 1, fecha_inicio: 1, fecha_fin: 1 }` — Compuesto para resolución de overrides activos
- `{ evento_id: 1, estado: 1 }` — Buscar overrides por evento

---

## 4. Event (Evento)

Entidad raíz que representa un evento o servicio vendible.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `nombre` | `String` | `NN` | Nombre del evento |
| `descripcion` | `String` | | Descripción para el cliente |
| `fecha_inicio` | `DateTime` | `NN, IDX` | Fecha de inicio del evento |
| `fecha_fin` | `DateTime` | `NN` | Fecha de fin del evento |
| `ubicacion` | `String` | | Dirección o nombre del lugar |
| `aforo_fisico` | `Number` | `NN` | Capacidad real total (inmutable después de creación) |
| `estado` | `Enum` | `NN, IDX` | `BORRADOR`, `PUBLICADO`, `EN_CURSO`, `FINALIZADO`, `CANCELADO` |
| `configuracion.continuidad_asiento` | `Enum` | `NN` | `FIXED`, `FLEXIBLE`, `PREFERRED` |
| `configuracion.allow_overbooking` | `Boolean` | `NN` | Si permite sobreventa |
| `configuracion.overbooking_limit_pct` | `Number?` | | Límite de overbooking (ej. 130%) |
| `creado_en` | `DateTime` | `NN, IMMUT` | Fecha de creación |
| `actualizado_en` | `DateTime` | `NN` | Última modificación |

**Índices:**
- `{ fecha_inicio: 1, estado: 1 }` — Listar eventos próximos activos
- `{ estado: 1 }` — Filtro rápido

---

## 5. Location (Ubicación / Asiento)

Representa un espacio físico vendible (silla, puesto, sala).

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `evento_id` | `ObjectId` | `NN, FK, IDX` | → `Event._id` |
| `codigo` | `String` | `NN` | Identificador visible ("Silla #42", "Sala B") |
| `tipo` | `Enum` | `NN` | `ASIENTO`, `PUESTO`, `SALA`, `ZONA` |
| `seccion` | `String?` | | Sección del espacio ("Platea", "Balcón") |
| `fila` | `String?` | | Fila ("A", "B", "1") |
| `numero` | `Number?` | | Número de asiento |
| `coordenadas` | `{ x: Number, y: Number }?` | | Para mapa de asientos interactivo |
| `activo` | `Boolean` | `NN` | Si está disponible para venta |
| `creado_en` | `DateTime` | `NN, IMMUT` | |

**Índices:**
- `{ evento_id: 1, codigo: 1 }` — Unique compuesto
- `{ evento_id: 1, seccion: 1, fila: 1, numero: 1 }` — Búsqueda por ubicación

---

## 6. TimeSlot (Ranura de Tiempo)

Unidad mínima temporal en la que se divide un recurso.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `evento_id` | `ObjectId` | `NN, FK, IDX` | → `Event._id` |
| `fecha` | `Date` | `NN, IDX` | Día del slot |
| `hora_inicio` | `String` | `NN` | Hora de inicio (`"08:00"`) |
| `hora_fin` | `String` | `NN` | Hora de fin (`"12:00"`) |
| `duracion_minutos` | `Number` | `NN` | Duración total |
| `capacidad_maxima` | `Number` | `NN` | Cupos disponibles para este slot |
| `estado` | `Enum` | `NN, IDX` | `DISPONIBLE`, `LLENO`, `BLOQUEADO` |
| `creado_en` | `DateTime` | `NN, IMMUT` | |
| `actualizado_en` | `DateTime` | `NN` | |

**Índices:**
- `{ evento_id: 1, fecha: 1 }` — Listar slots de un evento en un día
- `{ evento_id: 1, estado: 1 }` — Slots disponibles

---

## 7. PricePlan (Plan de Precio)

El activador comercial que une Familia + Precio + Tiempo.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `nombre` | `String` | `NN` | Nombre comercial ("Early Bird Q2") |
| `codigo` | `String` | `NN, UQ, IDX` | Código interno (`PP-EARLY-2026-Q2`) |
| `fare_family_id` | `ObjectId` | `NN, FK, IDX` | → `FareFamily._id` |
| `evento_id` | `ObjectId` | `NN, FK, IDX` | → `Event._id` |
| `precio_base` | `Decimal128` | `NN` | Precio en moneda dura |
| `precio_nino` | `Decimal128?` | | Precio para niños (null = no aplica) |
| `precio_senior` | `Decimal128?` | | Precio para seniors |
| `moneda_base` | `String(3)` | `NN` | ISO 4217 (`"USD"`) |
| `ventana_venta_inicio` | `DateTime` | `NN, IDX` | Apertura de venta |
| `ventana_venta_fin` | `DateTime` | `NN, IDX` | Cierre de venta |
| `fecha_uso_inicio` | `Date` | `NN` | Primer día de uso válido |
| `fecha_uso_fin` | `Date` | `NN` | Último día de uso válido |
| `prioridad` | `Number` | `NN, IDX` | Orden de evaluación (menor = primero) |
| `acumulable_con_membresia` | `Boolean` | `NN` | Si permite descuento de membresía adicional |
| `activo` | `Boolean` | `NN, IDX` | Si el plan está encendido |
| `creado_en` | `DateTime` | `NN, IMMUT` | |
| `actualizado_en` | `DateTime` | `NN` | |

**Índices:**
- `{ codigo: 1 }` — Unique
- `{ evento_id: 1, activo: 1, ventana_venta_inicio: 1, ventana_venta_fin: 1 }` — Query principal de búsqueda de planes
- `{ fare_family_id: 1 }` — Buscar planes por familia
- `{ prioridad: 1 }` — Ordenar por prioridad

---

## 8. BlackoutDate (Fecha Restringida)

Días donde un Plan de Precio se desactiva automáticamente.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `price_plan_id` | `ObjectId` | `NN, FK, IDX` | → `PricePlan._id` |
| `fecha` | `Date` | `NN` | Día exacto bloqueado |
| `motivo` | `String` | `NN` | "Feriado Nacional", "Evento Premium" |
| `creado_por` | `ObjectId` | `NN, FK` | → `User._id` |
| `creado_en` | `DateTime` | `NN, IMMUT` | |

**Índices:**
- `{ price_plan_id: 1, fecha: 1 }` — Unique compuesto (no duplicar blackout en mismo plan y fecha)

---

## 9. InventoryBucket (Cubeta de Inventario)

Segmento lógico del espacio físico con precio asignado.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `price_plan_id` | `ObjectId` | `NN, FK, IDX` | → `PricePlan._id` |
| `time_slot_id` | `ObjectId` | `NN, FK, IDX` | → `TimeSlot._id` |
| `nombre` | `String` | `NN` | "Bucket Promo", "Bucket Regular" |
| `capacidad` | `Number` | `NN` | Cupos asignados |
| `vendidos` | `Number` | `NN` | Cupos vendidos (default: 0) |
| `disponibles` | `Number` | `CALC` | `capacidad - vendidos` |
| `estado` | `Enum` | `NN, IDX` | `ABIERTO`, `AGOTADO`, `CERRADO` |
| `orden_consumo` | `Number` | `NN` | Orden en que se agota (1 = primero) |
| `creado_en` | `DateTime` | `NN, IMMUT` | |
| `actualizado_en` | `DateTime` | `NN` | |

**Índices:**
- `{ price_plan_id: 1, time_slot_id: 1, estado: 1 }` — Query de disponibilidad
- `{ time_slot_id: 1, orden_consumo: 1 }` — Consumo ordenado de buckets

---

## 10. Fence (Valla)

Condición de acceso que filtra qué usuarios ven un Plan de Precio.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `price_plan_id` | `ObjectId` | `NN, FK, IDX` | → `PricePlan._id` |
| `tipo` | `Enum` | `NN` | `GEOGRAFICA`, `DISPOSITIVO`, `TEMPORAL`, `CANAL`, `SEGMENTO`, `CANTIDAD`, `EDAD` |
| `operador` | `Enum` | `NN` | `IGUAL`, `NO_IGUAL`, `MAYOR_QUE`, `MENOR_QUE`, `EN_LISTA`, `NO_EN_LISTA` |
| `valor` | `Mixed` | `NN` | Valor a comparar (String, Number, String[]) |
| `activo` | `Boolean` | `NN` | Si la valla está activa |
| `creado_en` | `DateTime` | `NN, IMMUT` | |

**Índices:**
- `{ price_plan_id: 1, activo: 1 }` — Cargar todas las vallas de un plan

---

## 11. Membership (Membresía)

Atributo del usuario que actúa como llave maestra para saltar Vallas.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `usuario_id` | `ObjectId` | `NN, FK, IDX` | → `User._id` |
| `nivel` | `Enum` | `NN, IDX` | `BRONCE`, `PLATA`, `ORO`, `DIAMANTE` |
| `vallas_que_salta` | `String[]` | `NN` | Tipos de valla que ignora |
| `descuento_adicional_pct` | `Decimal128` | `NN` | Porcentaje de descuento extra |
| `fecha_inicio` | `Date` | `NN` | Desde cuándo es válida |
| `fecha_expiracion` | `Date?` | | Cuándo expira (null = indefinida) |
| `activo` | `Boolean` | `NN, IDX` | Si está vigente |
| `creado_en` | `DateTime` | `NN, IMMUT` | |

**Índices:**
- `{ usuario_id: 1, activo: 1 }` — Buscar membresía activa del usuario

---

## 12. PurchaseOrder (Orden de Compra)

Nivel más alto de la jerarquía transaccional. Una pasada de tarjeta.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `codigo` | `String` | `NN, UQ, IDX` | Código legible (`PO-2026-00544`) |
| `usuario_id` | `ObjectId` | `NN, FK, IDX` | → `User._id` |
| `total_bruto` | `Decimal128` | `NN` | Suma de todos los items antes de descuentos |
| `total_descuentos` | `Decimal128` | `NN` | Suma de todos los adjustments negativos |
| `total_neto` | `Decimal128` | `NN` | `total_bruto + total_descuentos` |
| `impuestos` | `Decimal128` | `NN` | Total de impuestos aplicados |
| `total_final` | `Decimal128` | `NN` | `total_neto + impuestos` |
| `moneda_base` | `String(3)` | `NN` | `"USD"` |
| `moneda_cobro` | `String(3)` | `NN` | `"VES"` |
| `tasa_cambio` | `Decimal128` | `NN` | Tasa usada al momento del pago |
| `total_moneda_cobro` | `Decimal128` | `NN` | `total_final × tasa_cambio` |
| `estado` | `Enum` | `NN, IDX` | `BORRADOR`, `PENDIENTE_PAGO`, `PAGADO`, `CANCELADO`, `REEMBOLSADO` |
| `metodo_pago` | `String?` | | "TARJETA", "TRANSFERENCIA", etc. |
| `referencia_pago` | `String?` | | Referencia de la pasarela de pago |
| `pagado_en` | `DateTime?` | | Momento exacto del pago |
| `creado_en` | `DateTime` | `NN, IMMUT` | |
| `actualizado_en` | `DateTime` | `NN` | |

**Índices:**
- `{ codigo: 1 }` — Unique
- `{ usuario_id: 1, estado: 1 }` — Órdenes del usuario
- `{ estado: 1, creado_en: -1 }` — Listado de órdenes por estado
- `{ pagado_en: -1 }` — Reportes de ventas

---

## 13. Booking (Reserva)

Agrupa los tickets de un evento específico dentro de una PO.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `purchase_order_id` | `ObjectId` | `NN, FK, IDX` | → `PurchaseOrder._id` |
| `evento_id` | `ObjectId` | `NN, FK, IDX` | → `Event._id` |
| `subtotal_bruto` | `Decimal128` | `NN` | Suma de line items |
| `subtotal_descuentos` | `Decimal128` | `NN` | Suma de adjustments |
| `subtotal_neto` | `Decimal128` | `NN` | `bruto + descuentos` |
| `estado` | `Enum` | `NN, IDX` | `ACTIVO`, `CANCELADO`, `MODIFICADO` |
| `creado_en` | `DateTime` | `NN, IMMUT` | |
| `actualizado_en` | `DateTime` | `NN` | |

**Índices:**
- `{ purchase_order_id: 1 }` — Bookings de una PO
- `{ evento_id: 1, estado: 1 }` — Reservas de un evento

---

## 14. LineItem (Renglón)

Unidad mínima de compra: 1 Asiento + 1 Plan de Precio.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `booking_id` | `ObjectId` | `NN, FK, IDX` | → `Booking._id` |
| `location_id` | `ObjectId` | `NN, FK, IDX` | → `Location._id` |
| `time_slot_id` | `ObjectId` | `NN, FK, IDX` | → `TimeSlot._id` |
| `price_plan_id` | `ObjectId` | `NN, FK, IDX` | → `PricePlan._id` |
| `inventory_bucket_id` | `ObjectId` | `NN, FK` | → `InventoryBucket._id` |
| `fare_basis_code` | `String` | `NN, IDX` | Código del Fare Basis aplicado |
| `tipo_pasajero` | `Enum` | `NN` | `ADULTO`, `NIÑO`, `SENIOR` |
| `precio_unitario` | `Decimal128` | `NN` | Precio base del item |
| `moneda` | `String(3)` | `NN` | Moneda del precio |
| `estado` | `Enum` | `NN, IDX` | `ACTIVO`, `CANCELADO` |
| `creado_en` | `DateTime` | `NN, IMMUT` | |

**Índices:**
- `{ booking_id: 1 }` — Items de un booking
- `{ location_id: 1, time_slot_id: 1 }` — Verificar si un asiento+slot está vendido
- `{ fare_basis_code: 1 }` — Reportes por tipo de ticket

---

## 15. BundleRule (Regla de Bundle)

Definición de la lógica de detección de combos dinámicos.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `nombre` | `String` | `NN` | "Pack Familiar 2+2", "Descuento Grupal" |
| `descripcion` | `String` | | Descripción para el admin |
| `condicion.min_adultos` | `Number?` | | Mínimo de adultos requeridos |
| `condicion.min_ninos` | `Number?` | | Mínimo de niños requeridos |
| `condicion.min_tickets` | `Number?` | | Mínimo de tickets totales |
| `condicion.min_eventos` | `Number?` | | Mínimo de eventos diferentes |
| `condicion.misma_booking` | `Boolean` | `NN` | Si todos deben estar en el mismo booking |
| `condicion.membresia_requerida` | `String?` | | Nivel mínimo de membresía |
| `accion.tipo` | `Enum` | `NN` | `DESCUENTO_FIJO`, `DESCUENTO_PORCENTUAL`, `DESCUENTO_ESCALONADO` |
| `accion.valor` | `Decimal128 \| Decimal128[]` | `NN` | Monto o porcentaje(s) de descuento |
| `accion.moneda` | `String(3)?` | | Moneda (para descuento fijo) |
| `prioridad` | `Number` | `NN` | Orden de evaluación |
| `acumulable` | `Boolean` | `NN` | Si se puede combinar con otros bundles |
| `activo` | `Boolean` | `NN, IDX` | Si la regla está activa |
| `creado_en` | `DateTime` | `NN, IMMUT` | |

**Índices:**
- `{ activo: 1, prioridad: 1 }` — Evaluar reglas en orden

---

## 16. Adjustment (Ajuste)

Registro contable de descuentos o recargos aplicados a un Booking.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `booking_id` | `ObjectId` | `NN, FK, IDX` | → `Booking._id` |
| `bundle_rule_id` | `ObjectId?` | `FK` | → `BundleRule._id` (null si es ajuste manual) |
| `tipo` | `Enum` | `NN` | `DESCUENTO`, `RECARGO`, `IMPUESTO`, `MEMBRESIA` |
| `valor` | `Decimal128` | `NN` | Monto (negativo para descuentos) |
| `moneda` | `String(3)` | `NN` | Moneda del ajuste |
| `descripcion` | `String` | `NN` | "Pack Familiar 2+2", "Membresía Oro 15%" |
| `reversible` | `Boolean` | `NN` | Si puede revertirse (bundles = true) |
| `estado` | `Enum` | `NN` | `ACTIVO`, `REVERTIDO` |
| `creado_en` | `DateTime` | `NN, IMMUT` | |

**Índices:**
- `{ booking_id: 1, estado: 1 }` — Ajustes activos de un booking

---

## 17. Snapshot (Captura Inmutable)

Fotografía inmutable de la transacción al momento del pago.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `codigo` | `String` | `NN, UQ, IDX` | `SNP-2026-0544` |
| `booking_id` | `ObjectId` | `NN, FK, IDX, IMMUT` | → `Booking._id` |
| `timestamp` | `DateTime` | `NN, IMMUT` | Momento exacto de generación |
| `datos_cliente.nombre` | `String` | `NN, IMMUT` | Nombre del comprador |
| `datos_cliente.membresia` | `String?` | `IMMUT` | Nivel de membresía al momento |
| `datos_cliente.dispositivo` | `String` | `NN, IMMUT` | Canal/dispositivo usado |
| `datos_cliente.pais` | `String` | `NN, IMMUT` | País de origen |
| `contexto_financiero.moneda_base` | `String(3)` | `NN, IMMUT` | |
| `contexto_financiero.moneda_cobro` | `String(3)` | `NN, IMMUT` | |
| `contexto_financiero.tasa_cambio` | `Decimal128` | `NN, IMMUT` | Tasa exacta al segundo del pago |
| `contexto_financiero.fuente_tasa` | `String` | `NN, IMMUT` | "BCV", "API_EXTERNA" |
| `contexto_financiero.politica_redondeo` | `String` | `NN, IMMUT` | |
| `reglas_aplicadas.fare_basis_codes` | `String[]` | `NN, IMMUT` | Códigos de fare basis usados |
| `reglas_aplicadas.familia_version` | `String` | `NN, IMMUT` | Versión de la familia al momento |
| `reglas_aplicadas.plan_nombre` | `String` | `NN, IMMUT` | Nombre del plan |
| `reglas_aplicadas.vallas_superadas` | `String[]` | `IMMUT` | Vallas que el usuario pasó |
| `reglas_aplicadas.bundles` | `Array<{ rule_id, nombre, deduccion }>` | `IMMUT` | Bundles disparados |
| `desglose.subtotal_bruto` | `Decimal128` | `NN, IMMUT` | |
| `desglose.descuentos` | `Decimal128` | `NN, IMMUT` | |
| `desglose.subtotal_neto` | `Decimal128` | `NN, IMMUT` | |
| `desglose.impuestos` | `Array<{ codigo, monto }>` | `NN, IMMUT` | |
| `desglose.total_moneda_base` | `Decimal128` | `NN, IMMUT` | |
| `desglose.total_moneda_cobro` | `Decimal128` | `NN, IMMUT` | |
| `desglose.total_cobrado` | `Decimal128` | `NN, IMMUT` | Monto final redondeado |
| `integridad.version_sistema` | `String` | `NN, IMMUT` | Versión del software |
| `integridad.hash` | `String` | `NN, IMMUT` | SHA-256 del contenido |
| `integridad.firmado` | `Boolean` | `NN, IMMUT` | Si tiene firma digital |

**Índices:**
- `{ codigo: 1 }` — Unique
- `{ booking_id: 1 }` — Snapshot de un booking
- `{ timestamp: -1 }` — Consultas cronológicas

**⚠️ REGLA CRÍTICA:** Esta colección NO permite operaciones `update` ni `delete`. Solo `insert` y `find`.

---

## 18. SoftLock (Bloqueo Temporal)

Reserva temporal de asientos durante el proceso de checkout.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `location_id` | `ObjectId` | `NN, FK, IDX` | → `Location._id` |
| `time_slot_id` | `ObjectId` | `NN, FK, IDX` | → `TimeSlot._id` |
| `usuario_id` | `ObjectId` | `NN, FK` | → `User._id` |
| `session_id` | `String` | `NN` | Sesión del navegador/app |
| `expira_en` | `DateTime` | `NN, IDX` | Cuándo expira el bloqueo |
| `renovaciones_usadas` | `Number` | `NN` | Cuántas veces se extendió |
| `max_renovaciones` | `Number` | `NN` | Límite de extensiones (default: 1) |
| `estado` | `Enum` | `NN, IDX` | `ACTIVO`, `EXPIRADO`, `CONVERTIDO`, `CANCELADO` |
| `creado_en` | `DateTime` | `NN, IMMUT` | |

**Índices:**
- `{ location_id: 1, time_slot_id: 1, estado: 1 }` — Verificar si un asiento+slot está bloqueado
- `{ expira_en: 1, estado: 1 }` — TTL: job de limpieza de locks expirados
- `{ usuario_id: 1, estado: 1 }` — Locks activos del usuario

---

## 19. ExchangeRate (Tasa de Cambio)

Registro histórico de tasas de cambio.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `moneda_origen` | `String(3)` | `NN, IDX` | ISO 4217 (`"USD"`) |
| `moneda_destino` | `String(3)` | `NN, IDX` | ISO 4217 (`"VES"`) |
| `tasa` | `Decimal128` | `NN` | Factor de conversión |
| `fuente` | `Enum` | `NN` | `BCV`, `API_EXTERNA`, `MANUAL` |
| `vigente_desde` | `DateTime` | `NN, IDX` | Desde cuándo aplica |
| `vigente_hasta` | `DateTime?` | `IDX` | Hasta cuándo aplica (null = vigente) |
| `creado_por` | `ObjectId` | `NN, FK` | → `User._id` |
| `creado_en` | `DateTime` | `NN, IMMUT` | |

**Índices:**
- `{ moneda_origen: 1, moneda_destino: 1, vigente_hasta: 1 }` — Buscar tasa vigente
- `{ vigente_desde: -1 }` — Histórico

---

## 20. AuditLog (Registro de Auditoría)

Registro append-only de acciones administrativas.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `timestamp` | `DateTime` | `NN, IMMUT, IDX` | Momento de la acción |
| `usuario_id` | `ObjectId` | `NN, FK, IDX, IMMUT` | → `User._id` |
| `usuario_email` | `String` | `NN, IMMUT` | Email desnormalizado para consulta rápida |
| `rol` | `String` | `NN, IMMUT` | Rol del usuario al momento |
| `ip_address` | `String` | `NN, IMMUT` | IP de origen |
| `user_agent` | `String` | `NN, IMMUT` | Navegador/dispositivo |
| `accion` | `Enum` | `NN, IDX, IMMUT` | `CREATE`, `UPDATE`, `DELETE`, `CANCEL`, `OVERRIDE` |
| `entidad` | `String` | `NN, IDX, IMMUT` | Nombre del modelo afectado |
| `entidad_id` | `String` | `NN, IDX, IMMUT` | ID del recurso afectado |
| `cambios` | `Array<{ campo, valor_anterior, valor_nuevo }>` | `IMMUT` | Diff de los cambios |
| `motivo` | `String` | `NN, IMMUT` | Razón del cambio (obligatorio) |

**Índices:**
- `{ timestamp: -1 }` — Consulta cronológica
- `{ usuario_id: 1, timestamp: -1 }` — Acciones de un usuario
- `{ entidad: 1, entidad_id: 1, timestamp: -1 }` — Historial de un recurso

**⚠️ REGLA CRÍTICA:** Esta colección NO permite operaciones `update` ni `delete`. Solo `insert` y `find`.

---

## 21. Tax (Impuesto)

Configuración de impuestos aplicables.

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `_id` | `ObjectId` | `PK` | Identificador único |
| `nombre` | `String` | `NN` | "IVA", "Impuesto al Valor Agregado" |
| `codigo` | `String` | `NN, UQ` | `IVA_16` |
| `porcentaje` | `Decimal128` | `NN` | 16.00 |
| `aplica_a` | `Enum` | `NN` | `TODOS`, `POR_EVENTO`, `POR_FAMILIA` |
| `evento_ids` | `ObjectId[]?` | | Solo si `aplica_a = POR_EVENTO` |
| `fare_family_ids` | `ObjectId[]?` | | Solo si `aplica_a = POR_FAMILIA` |
| `activo` | `Boolean` | `NN` | Si el impuesto está vigente |
| `creado_en` | `DateTime` | `NN, IMMUT` | |

---

## Resumen de Colecciones

| # | Colección | Capa | Registros estimados | Mutabilidad |
|---|-----------|------|-------------------|-------------|
| 1 | `FareFamily` | Producto | ~10 | Mutable |
| 2 | `FareBasis` | Producto | ~50 | Mutable |
| 3 | `Override` | Producto | ~100/año | Mutable (estado) |
| 4 | `Event` | Temporal | ~500/año | Mutable |
| 5 | `Location` | Inventario | ~50,000 | Mutable (activo) |
| 6 | `TimeSlot` | Temporal | ~5,000/año | Mutable (estado) |
| 7 | `PricePlan` | Temporal | ~500/año | Mutable |
| 8 | `BlackoutDate` | Temporal | ~200/año | Mutable |
| 9 | `InventoryBucket` | Inventario | ~2,000/año | Mutable (vendidos) |
| 10 | `Fence` | Filtros | ~1,000 | Mutable |
| 11 | `Membership` | Filtros | ~10,000 | Mutable |
| 12 | `PurchaseOrder` | Órdenes | ~100,000/año | Mutable (estado) |
| 13 | `Booking` | Órdenes | ~150,000/año | Mutable (estado) |
| 14 | `LineItem` | Órdenes | ~400,000/año | Mutable (estado) |
| 15 | `BundleRule` | Órdenes | ~20 | Mutable |
| 16 | `Adjustment` | Órdenes | ~50,000/año | Mutable (estado) |
| 17 | `Snapshot` | Integridad | ~150,000/año | **INMUTABLE** |
| 18 | `SoftLock` | Integridad | ~200,000/año | Mutable (estado, TTL) |
| 19 | `ExchangeRate` | Integridad | ~365/año | Solo insertar |
| 20 | `AuditLog` | Integridad | ~500,000/año | **INMUTABLE** |
| 21 | `Tax` | Integridad | ~5 | Mutable |

---

> **Siguiente:** [Diagramas de Relaciones →](./10-diagramas-tecnicos.md)
