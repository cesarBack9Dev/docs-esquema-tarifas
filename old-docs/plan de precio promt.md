# Manual Conceptual: Arquitectura de Precios y Reservas Avanzadas

Este documento describe la lógica de negocio detrás de un motor de precios de clase empresarial. El objetivo de esta arquitectura es permitir que un negocio venda servicios o espacios físicos (como asientos o salones) con la máxima flexibilidad posible: aplicando promociones dinámicas, restricciones de acceso y cobros en múltiples monedas, sin perder la integridad contable.

Para entender el sistema, lo dividimos en 6 "capas" lógicas:

---

## 1. Capa de Producto (La Identidad de lo que se Vende)

Antes de ponerle precio a algo, el sistema necesita saber qué nivel de servicio está ofreciendo. En lugar de tener miles de tickets distintos, agrupamos las características en "Familias".

* **Familia de Tarifa (Fare Family):** Es la identidad comercial del producto. Define las "reglas del juego" y los beneficios que recibe el cliente. Por ejemplo, una Familia "Básica" no permite reembolsos y no incluye servicios extra, mientras que una Familia "VIP" permite cambios de fecha ilimitados y accesos exclusivos. 
* **Fare Basis (El ADN del Ticket):** Es un código alfanumérico corto (ej. `VIP-PROMO-7D`) que resume todas las reglas de la Familia. Su propósito es la eficiencia: permite que el sistema y los administradores sepan exactamente qué restricciones aplican a un boleto con solo leer el código, sin tener que buscar en la base de datos cada vez.
* **Condiciones Especiales (Overrides):** Son excepciones a la regla. Si una Familia "Básica" prohíbe los reembolsos, pero por una ley gubernamental o un evento especial debes permitirlos solo por esta semana, creas una *Condición Especial*. Esto evita que tengas que crear una Familia nueva desde cero solo para un caso aislado.

---

## 2. Capa Temporal (La Gestión del Tiempo)

En los servicios y eventos, el inventario es efímero. Un asiento vacío hoy es dinero que no se puede recuperar mañana. Por eso, el tiempo se administra con extrema precisión.

* **Plan de Precio:** Es el "activador" comercial. Un Plan de Precio toma una *Familia*, le asigna un valor monetario (ej. $50) y la enciende durante un tiempo específico.
* **Ventana de Venta (Sales Window):** Es el periodo en el que el cliente puede *comprar* el plan. Por ejemplo, una promoción "Early Bird" (Compra Anticipada) tiene una ventana de venta que cierra un mes antes del evento, obligando a los usuarios a comprar rápido.
* **Fecha de Uso (Travel/Event Date):** Es la fecha en la que el cliente físicamente asistirá al evento o usará el salón. Es distinta a la Ventana de Venta (puedo comprar en enero para un evento en mayo).
* **Ranura de Tiempo (Time Slot):** Es la unidad mínima en la que se divide el recurso. En lugar de bloquear un salón "todo el lunes", el sistema lo divide en *Slots* (ej. Slot Mañana: 8am-12pm). Esto permite vender el mismo espacio físico a tres clientes diferentes en el mismo día sin que sus reservas choquen.
* **Fechas Restringidas (Blackout Dates):** Son "puntos ciegos" dentro de un plan activo. Si tienes un "Plan Anual de Descuento", puedes agregar los días feriados como *Blackout Dates* para que el sistema apague automáticamente el descuento en los días de mayor demanda, protegiendo tus ganancias.

---

## 3. Capa de Inventario y Capacidad (La Gestión del Espacio)

Esta capa resuelve el problema de cómo vender el mismo espacio físico a diferentes precios según la demanda.

* **Cubetas de Inventario (Buckets):** Es el concepto más importante para maximizar ganancias. Un *Bucket* es un límite lógico sobre el espacio físico. Si tienes un salón con 100 asientos físicos, no los vendes todos al precio promocional. Creas un *Bucket Promo* con 20 cupos y un *Bucket Regular* con 80 cupos. Cuando los 20 cupos Promo se acaban, el sistema automáticamente solo ofrece el Regular, que es más caro.
* **Aforo Lógico vs. Físico:** El aforo físico es inmutable (el salón tiene 4 paredes). El aforo lógico es cómo el sistema lo interpreta para vender. Varias promociones pueden "competir" simultáneamente por el mismo aforo físico hasta que este se llene.
* **Continuidad de Asiento (Seating Continuity):** En reservas que duran varios días (ej. un congreso de 3 días), es una regla que define si el cliente está obligado a sentarse en la misma silla todos los días (*Asiento Fijo*) o si el sistema le permite elegir una silla distinta cada día (*Asiento Variable*).

---

## 4. Capa de Filtros y Decisión (El Control de Acceso)

No todos los precios están disponibles para todo el mundo. El sistema necesita "porteros" para decidir qué mostrar.

* **Vallas (Fences):** Son condiciones estrictas que el usuario debe cumplir para que el sistema le muestre un Plan de Precio. Pueden ser vallas geográficas (solo visible desde Venezuela), de dispositivo (solo visible en la App móvil) o de tiempo (debe comprar con 15 días de antelación).
* **Membresía:** Es un atributo del usuario (ej. "Socio Oro"). Funciona como una "llave maestra" que permite saltar ciertas *Vallas* para acceder a precios ocultos al público general.
* **Prioridad y Especificidad:** Cuando un usuario cumple las condiciones para dos planes diferentes al mismo tiempo (ej. tiene derecho al "Descuento de Estudiante" y al "Descuento de Verano"), el sistema usa la *Prioridad* (un rango numérico) para decidir cuál aplicar automáticamente y evitar conflictos lógicos.

---

## 5. Capa de Órdenes y Empaquetado (La Transacción)

Aquí es donde el cliente interactúa con su "carrito de compras" y el sistema calcula los totales.

* **La Jerarquía de la Orden:**
    1. **Purchase Order (PO):** Es la "cesta" final. Agrupa todo lo que el cliente va a pagar en una sola pasada de tarjeta.
    2. **Reserva (Booking):** Es el "sobre" dentro de la cesta que agrupa los tickets para un evento específico.
    3. **Line Item (Renglón):** Es la unidad mínima (Un Asiento + Un Plan de Precio). Cada boleto es independiente, permitiendo que en un mismo evento vayan un niño y un adulto con reglas distintas.
* **Combos y Paquetes (Bundles):** En lugar de crear un producto estático llamado "Combo Familiar", el *Bundle* es una regla de inteligencia artificial en el carrito. El sistema observa la Reserva y dice: *"Veo que agregaste 2 adultos y 2 niños. Como cumples la regla del Combo Familiar, aplicaré un descuento de $10 al total"*. Si el usuario elimina un niño del carrito, la regla se rompe y el precio vuelve a la normalidad.
* **Transacciones Atómicas (ACID):** Es una medida de seguridad. Si el usuario intenta comprar 5 asientos a la vez, el sistema hace una operación "de todo o nada". Si el asiento número 5 falla (alguien lo compró un segundo antes), el sistema cancela los otros 4 intentos de inmediato. Evita que el cliente compre una experiencia incompleta.

---

## 6. Capa de Integridad Financiera y Auditoría (La Verdad Histórica)

Esta es la capa legal y contable que protege al negocio ante reclamos y auditorías.

* **Lógica Multimoneda:** El sistema define sus precios base en una moneda dura (ej. USD) para protegerse de la inflación, pero calcula y cobra en la moneda local (ej. VES) utilizando una tasa de cambio dinámica que se actualiza constantemente.
* **La Captura (Snapshot):** Cuando el cliente completa el pago, el sistema toma una "fotografía" de la transacción. Este archivo guarda el precio exacto, la tasa de cambio de ese minuto y las reglas de la Familia. Si los precios suben al día siguiente, el *Snapshot* garantiza que el recibo del cliente y la contabilidad del negocio sean inmutables y exactos.
* **Bloqueo Suave (Time Limit / Soft Lock):** Cuando el usuario añade un salón al carrito, el sistema lo bloquea temporalmente (ej. por 15 minutos) para que nadie más lo quite mientras busca su tarjeta de crédito. Si el tiempo expira, el sistema libera el salón automáticamente.
* **Registro de Auditoría (Audit Log):** Mientras el *Snapshot* vigila las compras de los clientes, el *Audit Log* vigila a los empleados. Registra qué administrador cambió el precio de un plan o ajustó la tasa de cambio, guardando la fecha y la hora exacta para evitar fraudes internos o errores no rastreables.