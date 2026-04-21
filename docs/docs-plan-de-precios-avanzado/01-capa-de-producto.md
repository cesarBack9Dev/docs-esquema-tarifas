# 🏷️ Capa 1: Capa de Producto — La Identidad de lo que se Vende

> **Pregunta que responde esta capa:** *"¿Qué estoy vendiendo exactamente y bajo qué reglas?"*

---

## 📌 Resumen Ejecutivo

Antes de asignar un **precio** a cualquier servicio o espacio, el sistema necesita definir **qué nivel de servicio** está ofreciendo. En lugar de crear miles de tickets con configuraciones individuales, esta capa agrupa las características en **"Familias"**, les asigna un código rápido de identificación (**Fare Basis**) y permite excepciones controladas (**Overrides**).

---

## 1.1 Familia de Tarifa (Fare Family)

### ¿Qué es?

La **Familia de Tarifa** es la **identidad comercial** de un producto. Es un contenedor que agrupa un conjunto de **reglas** y **beneficios** que definen la experiencia del cliente.

> 🎯 **Analogía:** Piensa en una Familia como una "clase de boleto de avión". Existe la clase Económica, la Ejecutiva y la Primera Clase. Cada una tiene reglas distintas sobre equipaje, comida y flexibilidad de cambios. La silla del avión es la misma, pero la **experiencia** y las **reglas** cambian.

### Atributos de una Familia de Tarifa

| Atributo | Descripción | Ejemplo |
|----------|------------|---------|
| `nombre` | Nombre comercial visible al cliente | "Básica", "Estándar", "VIP", "Premium" |
| `codigo` | Identificador interno único | `FAM-BAS-001`, `FAM-VIP-003` |
| `descripcion` | Texto descriptivo para el cliente | "Acceso general sin servicios extras" |
| `permite_reembolso` | Si el boleto es reembolsable | `true` / `false` |
| `permite_cambio_fecha` | Si se puede cambiar la fecha | `true` / `false` |
| `limite_cambios` | Cantidad máxima de cambios permitidos | `0`, `1`, `ilimitado` |
| `incluye_servicios_extra` | Si incluye beneficios adicionales | `true` / `false` |
| `servicios_incluidos` | Lista de beneficios concretos | `["wifi", "estacionamiento", "lounge"]` |
| `penalidad_cancelacion` | Porcentaje o monto de penalidad | `100%`, `50%`, `$0` |
| `prioridad_abordaje` | Orden de ingreso al evento/salón | `1` (primero) → `5` (último) |

### Ejemplo Práctico: Centro de Convenciones

```
┌─────────────────────────────────────────────────────────────────┐
│                    FAMILIAS DE TARIFA                            │
├─────────────┬──────────────────┬────────────────────────────────┤
│   BÁSICA    │    ESTÁNDAR      │           VIP                  │
├─────────────┼──────────────────┼────────────────────────────────┤
│ ❌ Sin       │ ✅ Reembolso     │ ✅ Reembolso total             │
│   reembolso │   parcial (50%)  │                                │
│ ❌ Sin       │ ✅ 1 cambio de   │ ✅ Cambios ilimitados          │
│   cambios   │   fecha gratis   │                                │
│ ❌ Sin extras│ ✅ WiFi incluido │ ✅ WiFi + Lounge + Parking     │
│ 🚪 Entrada  │ 🚪 Entrada       │ 🚪 Entrada prioritaria        │
│   general   │   general        │   (primero en la fila)         │
│             │                  │ 🎁 Kit de bienvenida           │
└─────────────┴──────────────────┴────────────────────────────────┘
```

### ¿Por qué es importante?

Sin Familias de Tarifa, cada ticket sería una configuración individual:
- **Sin familias:** 500 eventos × 3 niveles de servicio × 4 variaciones = **6,000 productos** que mantener.
- **Con familias:** 3 Familias reutilizables que se aplican a cualquier evento = **3 configuraciones** que mantener.

### Implicaciones Técnicas

```
// Modelo de datos sugerido
FareFamily {
  id: UUID
  nombre: String
  codigo: String (único)
  descripcion: String
  reglas: {
    permite_reembolso: Boolean
    permite_cambio_fecha: Boolean
    limite_cambios: Number | "ilimitado"
    penalidad_cancelacion: Decimal
    prioridad_abordaje: Number
  }
  servicios_incluidos: String[]
  activa: Boolean
  creado_en: DateTime
  actualizado_en: DateTime
}
```

---

## 1.2 Fare Basis (El ADN del Ticket)

### ¿Qué es?

El **Fare Basis** es un **código alfanumérico corto** que resume, de forma compacta, todas las reglas aplicables a un boleto específico. Es el "ADN" de cada ticket: un código que, al leerse, revela instantáneamente qué familia, qué restricciones y qué condiciones tiene.

> 🎯 **Analogía:** Piensa en el código de barras de un producto de supermercado. No necesitas abrir la caja de cereal para saber qué contiene: escaneas el código y toda la información aparece. El Fare Basis funciona igual para los tickets.

### Estructura del Código

Un Fare Basis sigue una convención de nomenclatura que codifica múltiples dimensiones de información:

```
[FAMILIA]-[PROMOCIÓN]-[RESTRICCIÓN TEMPORAL]

Ejemplos:
  VIP-PROMO-7D     → Familia VIP, con Promoción, requiere compra con 7 Días de antelación
  BAS-REG-0D       → Familia Básica, tarifa Regular, sin restricción temporal
  STD-EARLY-30D    → Familia Estándar, Early Bird, requiere compra con 30 Días de antelación
  VIP-CORP-0D      → Familia VIP, tarifa Corporativa, sin restricción temporal
```

### Desglose Detallado

| Segmento | Significado | Valores Posibles |
|----------|------------|-----------------|
| **Familia** | Nivel de servicio | `BAS`, `STD`, `VIP`, `PREM` |
| **Tipo de Precio** | Naturaleza comercial | `REG` (Regular), `PROMO` (Promocional), `EARLY` (Anticipada), `CORP` (Corporativa), `STUD` (Estudiante) |
| **Restricción Temporal** | Días de antelación requeridos | `0D` (sin restricción), `7D`, `15D`, `30D`, `60D` |

### Flujo de Uso del Fare Basis

```
┌──────────┐    ┌───────────────┐    ┌──────────────────┐
│ Cliente   │    │   Sistema     │    │  Administrador   │
│ compra    │───▶│   genera el   │───▶│  lee el código   │
│ un ticket │    │   Fare Basis  │    │  y sabe todo     │
└──────────┘    │ VIP-PROMO-7D  │    │  sin buscar en   │
                └───────────────┘    │  la base de datos │
                                     └──────────────────┘
```

### ¿Para qué sirve en la práctica?

1. **Búsqueda rápida:** Un agente de soporte ve el código `VIP-PROMO-7D` en el ticket del cliente y sabe inmediatamente que es un ticket VIP comprado en promoción con 7 días de anticipación.
2. **Agrupación de reportes:** El equipo de finanzas puede agrupar las ventas por Fare Basis para ver qué tipo de ticket genera más ingresos.
3. **Integración con terceros:** Si el sistema se conecta con plataformas externas (contabilidad, analytics), el Fare Basis actúa como un identificador universal compacto.
4. **Debugging:** Al investigar un problema técnico, el Fare Basis proporciona contexto inmediato sobre las reglas que deberían aplicarse.

### Implicaciones Técnicas

```
// Modelo de datos sugerido
FareBasis {
  id: UUID
  codigo: String (único, max 20 caracteres)
  fare_family_id: UUID (FK → FareFamily)
  tipo_precio: Enum ["REGULAR", "PROMOCIONAL", "ANTICIPADA", "CORPORATIVA", "ESTUDIANTE"]
  restriccion_temporal_dias: Number
  descripcion_humana: String  // "VIP con promoción, requiere 7 días"
  activo: Boolean
  creado_en: DateTime
}
```

---

## 1.3 Condiciones Especiales (Overrides)

### ¿Qué es?

Las **Condiciones Especiales** son **excepciones temporales y controladas** a las reglas establecidas por una Familia de Tarifa. Permiten modificar el comportamiento de una Familia sin tener que crear una nueva.

> 🎯 **Analogía:** Imagina que tu empresa tiene una política de "no se aceptan devoluciones" (la regla de la Familia). Pero llega una ley gubernamental que dice: *"durante esta semana, todas las empresas deben aceptar devoluciones gratis"*. En lugar de cambiar toda tu política permanentemente, pones un cartel temporal que dice "Esta semana: devoluciones gratis". Eso es un Override.

### ¿Cuándo se usa?

| Situación | Sin Override | Con Override |
|-----------|-------------|-------------|
| Ley gubernamental obliga reembolsos temporales | Crear una Familia nueva "Básica-Con-Reembolso-Temporal" → duplicación innecesaria | Agregar Override a la Familia "Básica" que permite reembolsos por 7 días |
| Evento especial requiere cambios de fecha gratis | Modificar la Familia original → afecta TODOS los eventos | Override solo para ese evento específico |
| Error operativo requiere compensación | Crear excepciones manuales caso por caso → inconsistencia | Override que aplica un beneficio extra automáticamente |

### Anatomía de un Override

```
┌─────────────────────────────────────────────┐
│            CONDICIÓN ESPECIAL               │
├─────────────────────────────────────────────┤
│                                             │
│  📋 Familia afectada:  "Básica"             │
│  🔧 Regla modificada:  permite_reembolso    │
│  📝 Valor original:    false                │
│  ✅ Nuevo valor:        true                 │
│  📅 Inicio:            2026-04-18           │
│  📅 Fin:               2026-04-25           │
│  🎯 Alcance:           Solo evento #EVT-042 │
│  📜 Motivo:            "Ley gubernamental   │
│                         N° 12345"           │
│  👤 Creado por:         admin@empresa.com    │
│                                             │
└─────────────────────────────────────────────┘
```

### Reglas de Precedencia de Overrides

Cuando existen múltiples Overrides activos simultáneamente, el sistema necesita reglas claras para decidir cuál aplicar:

```
Orden de precedencia (de mayor a menor):

  1️⃣  Override por EVENTO ESPECÍFICO + FAMILIA ESPECÍFICA
       → "Para el evento #042, la Familia Básica permite reembolsos"
       
  2️⃣  Override por EVENTO ESPECÍFICO (todas las familias)
       → "Para el evento #042, TODAS las familias permiten reembolsos"
       
  3️⃣  Override por RANGO DE FECHAS + FAMILIA ESPECÍFICA
       → "Del 18 al 25 de abril, la Familia Básica permite reembolsos"
       
  4️⃣  Override GLOBAL por RANGO DE FECHAS
       → "Del 18 al 25 de abril, TODAS las familias permiten reembolsos"
       
  5️⃣  Sin Override → Se aplica la regla original de la Familia
```

### Ciclo de Vida de un Override

```
  CREACIÓN          ACTIVACIÓN           EXPIRACIÓN         ARCHIVO
     │                  │                    │                  │
     ▼                  ▼                    ▼                  ▼
 ┌────────┐       ┌──────────┐        ┌───────────┐     ┌──────────┐
 │BORRADOR│──────▶│  ACTIVO   │───────▶│  EXPIRADO  │────▶│ARCHIVADO │
 └────────┘       └──────────┘        └───────────┘     └──────────┘
     │                  │
     │            ┌──────────┐
     └───────────▶│ CANCELADO│  (revocado antes de activarse)
                  └──────────┘
```

### Implicaciones Técnicas

```
// Modelo de datos sugerido
Override {
  id: UUID
  fare_family_id: UUID (FK → FareFamily)
  evento_id: UUID | null (FK → Evento, nullable para overrides globales)
  regla_afectada: String  // nombre del atributo a modificar
  valor_original: Any     // valor antes del override
  valor_nuevo: Any        // nuevo valor temporal
  fecha_inicio: DateTime
  fecha_fin: DateTime
  motivo: String
  estado: Enum ["BORRADOR", "ACTIVO", "EXPIRADO", "CANCELADO", "ARCHIVADO"]
  prioridad: Number       // para resolver conflictos
  creado_por: UUID (FK → Usuario)
  creado_en: DateTime
  actualizado_en: DateTime
}
```

---

## 🔗 Relación entre los Conceptos de esta Capa

```
┌─────────────────────────────────┐
│        FARE FAMILY              │
│   (Define reglas y beneficios)  │
│                                 │
│   Ejemplo: "VIP"                │
│   • Reembolso: ✅               │
│   • Cambios: Ilimitados         │
│   • Extras: WiFi + Parking      │
└───────┬───────────┬─────────────┘
        │           │
        ▼           ▼
┌──────────────┐  ┌──────────────────┐
│  FARE BASIS  │  │    OVERRIDE      │
│  (Código ID) │  │  (Excepción)     │
│              │  │                  │
│  VIP-PROMO-7D│  │  "Reembolso =    │
│  VIP-REG-0D  │  │   false" solo    │
│  VIP-CORP-0D │  │   del 1 al 5     │
│              │  │   de mayo        │
└──────────────┘  └──────────────────┘
```

---

## ✅ Checklist de Comprensión

Antes de pasar a la siguiente capa, asegúrate de poder responder estas preguntas:

- [ ] ¿Puedo explicar la diferencia entre una Familia de Tarifa y un producto individual?
- [ ] ¿Puedo decodificar el Fare Basis `STD-EARLY-30D` sin consultar la base de datos?
- [ ] ¿Entiendo por qué un Override es preferible a crear una nueva Familia?
- [ ] ¿Puedo describir qué sucede cuando dos Overrides activos entran en conflicto?

---

> **Siguiente:** [Capa 2: Capa Temporal →](./02-capa-temporal.md)
