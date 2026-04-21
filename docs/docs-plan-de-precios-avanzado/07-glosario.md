# 📖 Glosario General — Diccionario de Términos del Sistema

> **Propósito:** Referencia rápida de todos los términos técnicos y de negocio utilizados en la Arquitectura de Precios y Reservas Avanzadas. Organizado alfabéticamente.

---

## A

### ACID
Acrónimo de **Atomicidad, Consistencia, Aislamiento y Durabilidad**. Conjunto de propiedades que garantizan que las transacciones de base de datos se ejecuten de forma confiable. En el motor de precios, significa que una compra de múltiples asientos es "todo o nada": si falla uno, se revierten todos.  
📍 *Capa 5: Órdenes y Empaquetado*

### Adjustment (Ajuste)
Registro contable que modifica el subtotal de un Booking. Puede ser un descuento (valor negativo) o un recargo (valor positivo). Siempre se asocia a un Booking, nunca directamente a un Line Item. Permite rastrear el origen exacto de cada descuento.  
📍 *Capa 5: Órdenes y Empaquetado*

### Aforo Físico
Capacidad real e inmutable de un espacio. El número literal de sillas, metros cuadrados o puestos que tiene un lugar. No puede cambiarse con software.  
📍 *Capa 3: Inventario y Capacidad*

### Aforo Lógico
Interpretación del sistema sobre cómo se vende el espacio físico. Permite que múltiples promociones "compitan" por el mismo aforo físico a través de Buckets.  
📍 *Capa 3: Inventario y Capacidad*

### Audit Log (Registro de Auditoría)
Registro append-only que documenta quién cambió qué configuración, cuándo y por qué. Vigila las acciones de los empleados y administradores. Nunca se modifica ni se elimina.  
📍 *Capa 6: Integridad Financiera*

---

## B

### Blackout Date (Fecha Restringida)
Día específico dentro del período de vigencia de un Plan de Precio donde el plan se desactiva automáticamente. Usado para proteger ingresos en días de alta demanda (feriados, eventos premium).  
📍 *Capa 2: Temporal*

### Booking (Reserva)
Segundo nivel en la jerarquía de la orden. Agrupa los Line Items (tickets individuales) correspondientes a un evento específico dentro de una Purchase Order. Puede tener Adjustments asociados (descuentos de Bundle).  
📍 *Capa 5: Órdenes y Empaquetado*

### Bucket (Cubeta de Inventario)
Límite lógico que segmenta un espacio físico en porciones con precios diferentes. De 100 sillas, se asignan X al "Bucket Promo" y Y al "Bucket Regular". Cuando un Bucket se agota, el sistema automáticamente ofrece el siguiente.  
📍 *Capa 3: Inventario y Capacidad*

### Bundle (Combo/Paquete Dinámico)
Regla de inteligencia en el carrito que detecta patrones de compra y aplica descuentos automáticamente. NO es un producto estático: se activa y desactiva dinámicamente según el contenido del carrito.  
📍 *Capa 5: Órdenes y Empaquetado*

---

## C

### Commit
Acción de base de datos que confirma permanentemente una transacción. Una vez hecho el Commit, los cambios son duraderos y recuperables incluso ante fallas. Opuesto de Rollback.  
📍 *Capa 5: Órdenes y Empaquetado*

### Continuidad de Asiento (Seating Continuity)
Regla que aplica en reservas multidía. Define si el cliente debe sentarse en la misma silla todos los días (**Fijo**), puede cambiar cada día (**Variable**) o el sistema intenta mantener la misma silla pero con flexibilidad (**Preferente**).  
📍 *Capa 3: Inventario y Capacidad*

---

## E

### Early Bird (Compra Anticipada)
Tipo de Plan de Precio con una Ventana de Venta que cierra con antelación al evento. Ofrece precios más bajos a cambio de la certeza de venta temprana.  
📍 *Capa 2: Temporal*

### Exchange Rate (Tasa de Cambio)
Factor de conversión entre la moneda base (ej. USD) y la moneda de cobro (ej. VES). Se actualiza dinámicamente y se congela en el Snapshot al momento del pago.  
📍 *Capa 6: Integridad Financiera*

---

## F

### Fare Basis (ADN del Ticket)
Código alfanumérico corto que resume todas las reglas aplicables a un boleto. Estructura: `[FAMILIA]-[TIPO]-[RESTRICCIÓN]` (ej. `VIP-PROMO-7D`). Permite identificar las reglas de un ticket sin consultar la base de datos.  
📍 *Capa 1: Producto*

### Fare Family (Familia de Tarifa)
Contenedor que agrupa un conjunto de reglas y beneficios: si permite reembolsos, cambios, servicios extra, etc. Es la identidad comercial del producto. Análogo a "Clase Económica" vs "Primera Clase" en una aerolínea.  
📍 *Capa 1: Producto*

### Fence (Valla)
Condición estricta que un usuario debe cumplir para que el sistema le muestre un Plan de Precio. Tipos: geográfica, dispositivo, temporal, canal, segmento, cantidad, edad. Las Vallas de un mismo plan se combinan con AND.  
📍 *Capa 4: Filtros y Decisión*

---

## H

### Hash de Integridad
Valor criptográfico (ej. SHA-256) calculado sobre el contenido de un Snapshot. Permite verificar que el documento no ha sido alterado después de su creación.  
📍 *Capa 6: Integridad Financiera*

---

## L

### Last Minute (Último Minuto)
Tipo de Plan de Precio con una Ventana de Venta que abre cerca del evento. Típicamente tiene el precio más alto, ya que el cliente tiene urgencia.  
📍 *Capa 2: Temporal*

### Line Item (Renglón)
Tercer y último nivel en la jerarquía de la orden. Representa la unidad mínima de compra: UN asiento + UN Plan de Precio. Cada Line Item es independiente y puede tener reglas distintas (adulto, niño, senior).  
📍 *Capa 5: Órdenes y Empaquetado*

---

## M

### Membership (Membresía)
Atributo del perfil del usuario que funciona como "llave maestra" para saltar ciertas Vallas. Tiene niveles jerárquicos (Bronce, Plata, Oro, Diamante) con beneficios acumulativos.  
📍 *Capa 4: Filtros y Decisión*

### Moneda Base
Moneda estable (ej. USD) en la que se definen los precios internos del sistema. Protege contra inflación y volatilidad. Los precios base nunca se almacenan en moneda local.  
📍 *Capa 6: Integridad Financiera*

### Moneda de Cobro
Moneda local (ej. VES, COP) en la que se cobra efectivamente al cliente. El monto se calcula multiplicando el precio base por la tasa de cambio vigente.  
📍 *Capa 6: Integridad Financiera*

---

## O

### Overbooking (Sobreventa)
Práctica deliberada de asignar más cupos lógicos (Buckets) que sillas físicas, apostando a que no todos los compradores se presentarán. Requiere activación explícita (`allow_overbooking: true`) y un límite máximo configurable.  
📍 *Capa 3: Inventario y Capacidad*

### Override (Condición Especial)
Excepción temporal y controlada a las reglas de una Familia de Tarifa. Permite modificar un comportamiento por evento o por rango de fechas sin crear una Familia nueva. Tiene un ciclo de vida definido: Borrador → Activo → Expirado → Archivado.  
📍 *Capa 1: Producto*

---

## P

### Price Plan (Plan de Precio)
El "interruptor comercial" del sistema. Toma una Familia de Tarifa, le asigna un valor monetario y la activa durante un período de tiempo. Es la entidad central que conecta Producto + Precio + Tiempo.  
📍 *Capa 2: Temporal*

### Priority (Prioridad)
Rango numérico asignado a un Plan de Precio (menor = mayor prioridad). Se usa para resolver conflictos cuando un usuario califica para múltiples planes simultáneamente.  
📍 *Capa 4: Filtros y Decisión*

### Purchase Order (PO - Orden de Compra)
Primer y más alto nivel en la jerarquía de la orden. Representa todo lo que el cliente pagará en una sola transacción bancaria. Contiene uno o más Bookings.  
📍 *Capa 5: Órdenes y Empaquetado*

---

## R

### Revenue Management
Estrategia comercial de maximizar ingresos vendiendo el mismo recurso a diferentes precios según el momento de compra y la demanda. Los Buckets y las Ventanas de Venta son las herramientas principales.  
📍 *Capas 2 y 3*

### Rollback
Acción de base de datos que revierte una transacción incompleta o fallida. Todos los cambios parciales se deshacen como si nunca hubieran ocurrido. Opuesto de Commit.  
📍 *Capa 5: Órdenes y Empaquetado*

---

## S

### Sales Window (Ventana de Venta)
Período exacto `[inicio, fin]` durante el cual un Plan de Precio está disponible para compra. Es independiente de la Fecha de Uso. Se abre y cierra automáticamente.  
📍 *Capa 2: Temporal*

### Snapshot (Captura)
Documento JSON inmutable generado al momento del pago. Congela el estado completo de la transacción: precio, tasa, reglas, bundles, impuestos. Nunca se modifica y sirve como evidencia para auditorías y reclamos.  
📍 *Capa 6: Integridad Financiera*

### Soft Lock (Bloqueo Suave)
Bloqueo temporal de un asiento mientras el usuario está en el proceso de checkout. Dura un tiempo configurable (ej. 15 minutos). Si expira sin pago, el asiento se libera automáticamente.  
📍 *Capa 6: Integridad Financiera*

### Specificity (Especificidad)
Criterio de desempate cuando dos planes tienen la misma Prioridad. Gana el plan con más Vallas (más específico), bajo la lógica de que una regla más detallada es más relevante para ese usuario.  
📍 *Capa 4: Filtros y Decisión*

---

## T

### Time Slot (Ranura de Tiempo)
Unidad mínima en la que se divide un recurso o espacio para su venta. Permite que el mismo salón se venda a tres clientes diferentes en un mismo día (Slot Mañana, Slot Tarde, Slot Noche).  
📍 *Capa 2: Temporal*

### Travel/Event Date (Fecha de Uso)
Fecha en la que el cliente físicamente asistirá al evento o usará el espacio. Es completamente independiente de la Ventana de Venta. Se puede comprar en enero para un evento en mayo.  
📍 *Capa 2: Temporal*

---

## Referencia Rápida de Capas

| Capa | Nombre | Pregunta que responde |
|------|--------|----------------------|
| 1 | **Producto** | ¿Qué estoy vendiendo y bajo qué reglas? |
| 2 | **Temporal** | ¿Cuándo se puede comprar y cuándo se usa? |
| 3 | **Inventario** | ¿Cómo vendo el mismo espacio a distintos precios? |
| 4 | **Filtros** | ¿Quién puede ver qué precio? |
| 5 | **Órdenes** | ¿Cómo se estructura la transacción? |
| 6 | **Integridad** | ¿Cómo garantizo que todo sea rastreable? |

---

> **Anterior:** [← Capa 6: Integridad Financiera](./06-capa-integridad-financiera.md)  
> **Siguiente:** [Flujo Completo E2E →](./08-flujo-completo-e2e.md)
