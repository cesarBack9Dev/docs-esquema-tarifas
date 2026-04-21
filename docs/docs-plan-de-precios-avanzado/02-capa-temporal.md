# ⏱️ Capa 2: Capa Temporal — La Gestión del Tiempo

> **Pregunta que responde esta capa:** *"¿Cuándo se puede comprar, cuándo se puede usar y cuándo el sistema debe apagarse automáticamente?"*

---

## 📌 Resumen Ejecutivo

En los servicios y eventos, el inventario es **efímero**. Un asiento vacío hoy es dinero que no se puede recuperar mañana. Por eso, el tiempo se administra con extrema precisión a través de cinco mecanismos: el **Plan de Precio** (activador comercial), la **Ventana de Venta** (cuándo se puede comprar), la **Fecha de Uso** (cuándo se usa), la **Ranura de Tiempo** (la división mínima del recurso) y las **Fechas Restringidas** (cuándo se apaga todo).

---

## 2.1 Plan de Precio

### ¿Qué es?

El **Plan de Precio** es el **"interruptor comercial"** del sistema. Toma una *Familia de Tarifa* (definida en la Capa 1), le asigna un **valor monetario** y la **enciende** durante un período específico.

> 🎯 **Analogía:** La Familia de Tarifa es la "receta" del platillo (qué incluye, cómo se prepara). El Plan de Precio es ponerlo en el menú del restaurante con un precio y decir: "Este platillo estará disponible del lunes al viernes de esta semana".

### Atributos de un Plan de Precio

| Atributo | Descripción | Ejemplo |
|----------|-------------|---------|
| `nombre` | Nombre comercial visible | "Promo Día del Padre", "Tarifa Early Bird" |
| `codigo` | Identificador interno | `PP-EARLY-2026-Q2` |
| `fare_family_id` | Familia de Tarifa que hereda | FK → `FAM-VIP-003` |
| `precio_base` | Valor en moneda dura | `50.00 USD` |
| `moneda_base` | Moneda de referencia | `USD` |
| `ventana_venta_inicio` | Cuándo empieza la venta | `2026-03-01T00:00:00Z` |
| `ventana_venta_fin` | Cuándo termina la venta | `2026-04-15T23:59:59Z` |
| `fecha_uso_inicio` | Primer día de uso válido | `2026-05-01` |
| `fecha_uso_fin` | Último día de uso válido | `2026-05-31` |
| `prioridad` | Orden de evaluación (menor = primero) | `1`, `5`, `10` |
| `activo` | Si el plan está encendido | `true` / `false` |

### Ejemplo Práctico: Congreso de Tecnología

```
┌───────────────────────────────────────────────────────────────────┐
│                      PLANES DE PRECIO                             │
│                  Congreso TechSummit 2026                          │
├───────────────┬───────────────────┬───────────────────────────────┤
│   EARLY BIRD  │    REGULAR        │         LAST MINUTE           │
├───────────────┼───────────────────┼───────────────────────────────┤
│ 💰 $30 USD    │ 💰 $50 USD        │ 💰 $75 USD                    │
│ 📅 Venta:     │ 📅 Venta:         │ 📅 Venta:                     │
│   Ene 1 -     │   Mar 1 -         │   Abr 16 -                    │
│   Feb 28      │   Abr 15          │   May 1  (día del evento)     │
│ 👨‍👩‍👧‍👦 Familia:  │ 👨‍👩‍👧‍👦 Familia:      │ 👨‍👩‍👧‍👦 Familia:                   │
│   Estándar    │   Estándar        │   Estándar                    │
│ 🏷️ Fare Basis:│ 🏷️ Fare Basis:    │ 🏷️ Fare Basis:                │
│   STD-EARLY   │   STD-REG-0D      │   STD-LAST-0D                 │
│   -30D        │                   │                               │
└───────────────┴───────────────────┴───────────────────────────────┘
```

### La Relación Plan → Familia

```
  Familia de Tarifa: "Estándar"
  (Reglas fijas: reembolso parcial, 1 cambio, WiFi incluido)
         │
         ├──▶ Plan "Early Bird"    →  $30 USD  (Ene-Feb)
         ├──▶ Plan "Regular"       →  $50 USD  (Mar-Abr)
         └──▶ Plan "Last Minute"   →  $75 USD  (Abr-May)

  ✅ UNA Familia, TRES precios diferentes según el momento de compra.
  ❌ Sin duplicar reglas. Sin crear Familias nuevas.
```

### ¿Por qué es importante?

Sin Planes de Precio, tendrías dos malas opciones:
1. **Un solo precio fijo** → No puedes incentivar la compra anticipada.
2. **Crear Familias nuevas por cada variación temporal** → Explosión combinatoria (3 familias × 4 períodos = 12 familias innecesarias).

Con Planes de Precio: **3 familias + 12 planes reutilizables = máxima flexibilidad con mínima complejidad.**

---

## 2.2 Ventana de Venta (Sales Window)

### ¿Qué es?

La **Ventana de Venta** es el **período exacto** durante el cual un Plan de Precio está disponible para que el cliente lo compre. Es un rango `[inicio, fin]` con precisión de segundos.

> 🎯 **Analogía:** Es como la ventana de inscripción de una universidad. Puedes inscribirte del 1 al 15 de marzo. El 16 de marzo la ventana se cierra y ya no puedes inscribirte, aunque el semestre empiece el 1 de abril.

### Reglas de la Ventana de Venta

| Regla | Descripción |
|-------|-------------|
| **Apertura automática** | El sistema activa el plan exactamente en `ventana_venta_inicio` sin intervención humana |
| **Cierre automático** | El sistema desactiva el plan en `ventana_venta_fin`, aunque queden cupos |
| **No retroactiva** | Si un cliente compró durante la ventana, su compra permanece válida aunque la ventana cierre |
| **Puede solaparse** | Dos planes de la misma Familia pueden tener ventanas que se solapan. El campo `prioridad` resuelve conflictos |

### Ejemplo Visual: Línea de Tiempo

```
                    VENTANAS DE VENTA
  ────────────────────────────────────────────────────▶ Tiempo
  
  Ene 1          Feb 28    Mar 1          Abr 15   Abr 16    May 1
   │               │        │               │       │          │
   │◄─── EARLY ───▶│        │               │       │          │
   │    BIRD       │        │               │       │          │
   │   ($30)       │        │◄── REGULAR ──▶│       │          │
                             │    ($50)      │       │          │
                                             │       │◄─ LAST ─▶│
                                                      │  MINUTE │
                                                      │  ($75)  │
                                                                │
                                                       🎉 EVENTO
                                                       May 1
```

---

## 2.3 Fecha de Uso (Travel/Event Date)

### ¿Qué es?

La **Fecha de Uso** es la fecha en la que el cliente **físicamente asistirá** al evento o **usará** el espacio reservado. Es completamente independiente de la Ventana de Venta.

> 🎯 **Analogía:** Puedes comprar un boleto de avión en enero (Ventana de Venta) para volar en mayo (Fecha de Uso). Son dos fechas independientes.

### ¿Por qué separarlas?

| Escenario | Ventana de Venta | Fecha de Uso | Diferencia |
|-----------|-----------------|--------------|------------|
| Compra anticipada | Enero 2026 | Mayo 2026 | 4 meses |
| Compra en el momento | Mayo 1, 8:00 AM | Mayo 1, 10:00 AM | 2 horas |
| Reserva para tercero | Marzo 2026 (lo compra el padre) | Junio 2026 (lo usa el hijo) | 3 meses |

### Validaciones del Sistema

```
  Al momento de la compra, el sistema verifica:

  ┌──────────────────────────────────────────────────┐
  │ 1. ¿Hoy está dentro de la Ventana de Venta?     │
  │    → Si NO → Rechaza: "Plan no disponible"       │
  │                                                   │
  │ 2. ¿La Fecha de Uso seleccionada es válida?      │
  │    → Si está fuera del rango → Rechaza            │
  │                                                   │
  │ 3. ¿La Fecha de Uso es un Blackout Date?         │
  │    → Si SÍ → Rechaza: "Fecha no disponible"      │
  │                                                   │
  │ 4. ¿Hay disponibilidad en el Bucket para         │
  │    esa fecha?                                     │
  │    → Si NO → Rechaza: "Agotado"                  │
  └──────────────────────────────────────────────────┘
```

---

## 2.4 Ranura de Tiempo (Time Slot)

### ¿Qué es?

La **Ranura de Tiempo** (o *Time Slot*) es la **unidad mínima** en la que se divide un recurso o espacio para su venta. En lugar de bloquear un salón "todo el lunes", el sistema lo fragmenta en franjas horarias independientes.

> 🎯 **Analogía:** Es como un estacionamiento por horas. No alquilas "el estacionamiento todo el día". Compras el Slot de 8:00-10:00 AM. Cuando tú te vas, otra persona puede comprar el Slot de 10:00-12:00 PM. Mismo espacio físico, tres clientes diferentes en un día.

### Atributos de un Time Slot

| Atributo | Descripción | Ejemplo |
|----------|-------------|---------|
| `evento_id` | Evento al que pertenece | FK → `EVT-042` |
| `fecha` | Día del slot | `2026-05-15` |
| `hora_inicio` | Inicio de la franja | `08:00` |
| `hora_fin` | Fin de la franja | `12:00` |
| `duracion_minutos` | Duración total | `240` |
| `capacidad_maxima` | Cupos disponibles para este slot | `100` |
| `estado` | Estado operativo | `DISPONIBLE`, `LLENO`, `BLOQUEADO` |

### Ejemplo Práctico: Salón de Eventos

```
  LUNES 15 de Mayo — Salón Principal (100 sillas)

  ┌────────────────┬────────────────┬────────────────┐
  │   SLOT MAÑANA  │   SLOT TARDE   │   SLOT NOCHE   │
  │   8:00 - 12:00 │  14:00 - 18:00 │  19:00 - 23:00 │
  ├────────────────┼────────────────┼────────────────┤
  │ 👔 Conferencia │ 🎓 Taller      │ 🎉 Gala de     │
  │    Corporativa │    Práctico    │    Premiación   │
  │ 🪑 80/100 vendidos│ 🪑 45/100  │ 🪑 100/100     │
  │                │    vendidos    │    AGOTADO      │
  │ 💰 $50/asiento │ 💰 $35/asiento │ 💰 $120/asiento│
  └────────────────┴────────────────┴────────────────┘

  ✅ Mismo salón, mismo día, TRES eventos con precios independientes.
  ✅ El sistema gestiona la capacidad de cada Slot por separado.
```

### Beneficios del Modelo de Slots

| Sin Slots | Con Slots |
|-----------|-----------|
| "Salón reservado todo el lunes" → 1 ingreso | 3 eventos diferentes → 3 ingresos |
| Subutilización del espacio | Maximización del uso por hora |
| Un solo precio para todo el día | Precio diferenciado por demanda horaria |

---

## 2.5 Fechas Restringidas (Blackout Dates)

### ¿Qué es?

Las **Fechas Restringidas** son **"puntos ciegos"** dentro de un Plan de Precio activo. Son días específicos donde el plan se **apaga automáticamente**, aunque la Ventana de Venta siga abierta.

> 🎯 **Analogía:** Tienes un pase anual de gimnasio con descuento. El pase dice: "Válido todo el año, EXCEPTO feriados nacionales y la primera semana de enero". Esos días restringidos son los Blackout Dates.

### ¿Cuándo se usan?

| Situación | Blackout Date |
|-----------|--------------|
| Plan de descuento anual + días feriados de alta demanda | Los feriados son Blackout: el descuento se apaga esos días |
| Promoción de verano + fecha de un evento especial | El día del evento especial es Blackout: se vende a precio premium |
| Tarifa corporativa + fin de semana | Sábados y domingos son Blackout: la tarifa corporativa solo aplica entre semana |

### Ejemplo Visual: Plan Anual con Blackouts

```
  PLAN: "Descuento Anual 20%" — Activo todo 2026

  Ene   Feb   Mar   Abr   May   Jun   Jul   Ago   Sep   Oct   Nov   Dic
  ┌─────┬─────┬─────┬─────┬─────┬─────┬─────┬─────┬─────┬─────┬─────┬─────┐
  │ ██  │     │     │ ███ │ █   │     │ █   │     │     │     │     │ ████│
  └─────┴─────┴─────┴─────┴─────┴─────┴─────┴─────┴─────┴─────┴─────┴─────┘
    ▲                  ▲     ▲           ▲                              ▲
    │                  │     │           │                              │
  Año Nuevo       Semana    Día del   Independencia               Navidad
  (1-2 Ene)       Santa    Trabajador  (5 Jul)                   (24-31 Dic)

  ██ = BLACKOUT (descuento APAGADO, se cobra precio regular)
  ░░ = ACTIVO (descuento del 20% aplicado)
```

### Lógica de Evaluación

```
  Cuando el usuario intenta comprar:

  ┌─────────────────────────────────────────┐
  │ ¿La fecha de uso seleccionada está en   │
  │ la lista de Blackout Dates del plan?    │
  │                                          │
  │   SÍ → El plan NO aparece en los        │
  │        resultados de búsqueda.           │
  │        El sistema busca el siguiente     │
  │        plan por prioridad.               │
  │                                          │
  │   NO → El plan se muestra y está         │
  │        disponible para compra.           │
  └─────────────────────────────────────────┘
```

### Implicaciones Técnicas

```
// Modelo de datos sugerido para Blackout Dates
BlackoutDate {
  id: UUID
  price_plan_id: UUID (FK → PricePlan)
  fecha: Date              // Día exacto bloqueado
  motivo: String           // "Feriado Nacional", "Evento Premium"
  creado_por: UUID (FK → Usuario)
  creado_en: DateTime
}

// Modelo de datos sugerido para Time Slot
TimeSlot {
  id: UUID
  evento_id: UUID (FK → Event)
  fecha: Date
  hora_inicio: Time
  hora_fin: Time
  duracion_minutos: Number
  capacidad_maxima: Number
  estado: Enum ["DISPONIBLE", "LLENO", "BLOQUEADO"]
  creado_en: DateTime
  actualizado_en: DateTime
}

// Modelo de datos sugerido para Plan de Precio
PricePlan {
  id: UUID
  nombre: String
  codigo: String (único)
  fare_family_id: UUID (FK → FareFamily)
  precio_base: Decimal
  moneda_base: String (ISO 4217)
  ventana_venta_inicio: DateTime
  ventana_venta_fin: DateTime
  fecha_uso_inicio: Date
  fecha_uso_fin: Date
  prioridad: Number
  activo: Boolean
  blackout_dates: BlackoutDate[]
  creado_en: DateTime
  actualizado_en: DateTime
}
```

---

## 🔗 Relación entre los Conceptos de esta Capa

```
┌─────────────────────────────────────────────────────────┐
│                    PLAN DE PRECIO                         │
│     (Activador: Familia + Precio + Tiempo)               │
│                                                          │
│  Ejemplo: "Early Bird Estándar — $30 USD"                │
└────────┬───────────┬──────────────┬──────────────────────┘
         │           │              │
         ▼           ▼              ▼
┌──────────────┐ ┌──────────┐ ┌──────────────────┐
│  VENTANA DE  │ │ FECHA DE │ │ BLACKOUT DATES   │
│    VENTA     │ │   USO    │ │                  │
│              │ │          │ │ "Apagar plan en  │
│ "¿Cuándo se │ │ "¿Cuándo │ │  estos días"     │
│  puede      │ │  se usa  │ │                  │
│  comprar?"  │ │  esto?"  │ │  • Feriados      │
│              │ │          │ │  • Eventos VIP   │
│ Ene 1-Feb 28│ │ May 1-31 │ │  • Mantenimiento │
└──────────────┘ └──────────┘ └──────────────────┘
                      │
                      ▼
              ┌──────────────┐
              │  TIME SLOT   │
              │              │
              │ "¿En qué     │
              │  horario     │
              │  exacto?"    │
              │              │
              │ 8:00 - 12:00 │
              │ 14:00 - 18:00│
              │ 19:00 - 23:00│
              └──────────────┘
```

---

## ✅ Checklist de Comprensión

Antes de pasar a la siguiente capa, asegúrate de poder responder estas preguntas:

- [ ] ¿Puedo explicar la diferencia entre "Ventana de Venta" y "Fecha de Uso" con un ejemplo?
- [ ] ¿Entiendo cómo un solo Plan de Precio conecta una Familia con un precio y un período de tiempo?
- [ ] ¿Puedo describir cómo los Time Slots permiten vender el mismo espacio físico tres veces en un día?
- [ ] ¿Entiendo por qué un Blackout Date apaga un descuento pero no cancela compras ya realizadas?
- [ ] ¿Puedo trazar la línea de tiempo de tres planes (Early Bird → Regular → Last Minute) para un mismo evento?

---

> **Anterior:** [← Capa 1: Capa de Producto](./01-capa-de-producto.md)  
> **Siguiente:** [Capa 3: Inventario y Capacidad →](./03-capa-inventario-capacidad.md)
