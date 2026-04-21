# 🚧 Capa 4: Filtros y Decisión — El Control de Acceso

> **Pregunta que responde esta capa:** *"¿Quién puede ver qué precio y qué pasa cuando un usuario califica para varios descuentos a la vez?"*

---

## 📌 Resumen Ejecutivo

No todos los precios están disponibles para todo el mundo. El sistema necesita **"porteros"** inteligentes para decidir qué mostrar a cada usuario. Esta capa implementa tres mecanismos: las **Vallas** (condiciones que el usuario debe cumplir), las **Membresías** (llaves maestras que saltan vallas) y la **Prioridad/Especificidad** (arbitraje cuando hay conflictos).

---

## 4.1 Vallas (Fences)

### ¿Qué es?

Una **Valla** es una **condición estricta** que el usuario debe cumplir para que el sistema le muestre un Plan de Precio. Si no la cumple, el plan simplemente **no aparece** — como si no existiera.

> 🎯 **Analogía:** Piensa en un club nocturno con varias entradas. La puerta principal cobra $20, pero hay una puerta lateral que cobra $10 si traes una invitación especial. La "invitación" es la Valla: sin ella, la puerta lateral es invisible para ti.

### Tipos de Vallas

| Tipo | Condición que evalúa | Ejemplo |
|------|---------------------|---------|
| **Geográfica** | País o región del usuario | "Solo visible desde Venezuela" |
| **Dispositivo** | Plataforma de acceso | "Solo visible en la App móvil" |
| **Temporal** | Antelación mínima de compra | "Debe comprar con 15+ días de antelación" |
| **Canal** | Origen de la compra | "Solo disponible por API de partners" |
| **Segmento** | Grupo comercial del usuario | "Solo para clientes corporativos" |
| **Cantidad** | Número mínimo de tickets | "Mínimo 5 boletos (compra grupal)" |
| **Edad** | Rango etario del asistente | "Solo para menores de 12 años" |

### Ejemplo Práctico: Plan con Múltiples Vallas

```
  PLAN: "Promo App Móvil Venezuela" — $25 USD
  
  ┌────────────────────────────────────────────────┐
  │                  VALLAS DEL PLAN                │
  │                                                 │
  │  ┌──────────┐  ┌──────────┐  ┌──────────────┐ │
  │  │ VALLA 1  │  │ VALLA 2  │  │   VALLA 3    │ │
  │  │Geographic│  │ Device   │  │   Temporal   │ │
  │  │          │  │          │  │              │ │
  │  │ País =   │  │ Canal =  │  │ Antelación ≥ │ │
  │  │ "VE"     │  │ "MOBILE" │  │  7 días      │ │
  │  └──────────┘  └──────────┘  └──────────────┘ │
  │                                                 │
  │  ⚠️ El usuario debe cumplir TODAS las vallas   │
  │     para que este plan aparezca en la búsqueda  │
  └────────────────────────────────────────────────┘
```

### Flujo de Evaluación de Vallas

```
  Usuario solicita ver precios disponibles
         │
         ▼
  ┌─────────────────────────────────────────┐
  │ Para CADA Plan de Precio activo:        │
  │                                          │
  │  1. ¿Está dentro de la Ventana de Venta?│
  │     → NO → Descartar                    │
  │                                          │
  │  2. ¿Es Blackout Date?                  │
  │     → SÍ → Descartar                    │
  │                                          │
  │  3. ¿El Bucket tiene cupos?             │
  │     → NO → Descartar                    │
  │                                          │
  │  4. Para CADA Valla del plan:           │
  │     ┌───────────────────────────┐        │
  │     │ ¿Usuario cumple VALLA 1? │        │
  │     │   SÍ → Continúa          │        │
  │     │   NO → Descartar plan    │        │
  │     │                          │        │
  │     │ ¿Usuario cumple VALLA 2? │        │
  │     │   SÍ → Continúa          │        │
  │     │   NO → Descartar plan    │        │
  │     │                          │        │
  │     │ ... (todas deben pasar)  │        │
  │     └───────────────────────────┘        │
  │                                          │
  │  5. ✅ Plan visible para el usuario      │
  └─────────────────────────────────────────┘
```

### Operadores Lógicos

Las vallas dentro de un mismo plan se combinan con **AND** (todas deben cumplirse). Para ofrecer alternativas (OR), se crean planes separados:

```
  PLAN A: Valla(país=VE) AND Valla(canal=MOBILE)
  → Solo usuarios venezolanos en la app

  PLAN B: Valla(país=CO) AND Valla(canal=MOBILE)  
  → Solo usuarios colombianos en la app

  El usuario ve el Plan A O el Plan B (nunca ambos).
  Resultado efectivo: OR entre países, AND dentro de cada plan.
```

---

## 4.2 Membresía

### ¿Qué es?

La **Membresía** es un **atributo del perfil del usuario** que funciona como una **"llave maestra"**. Permite que ciertos usuarios salten Vallas específicas y accedan a precios ocultos al público general.

> 🎯 **Analogía:** En un aeropuerto, la puerta del lounge VIP tiene una valla: "Solo pasajeros de Primera Clase". Pero si tienes una tarjeta de membresía del programa de viajero frecuente (ej. "Socio Oro"), esa tarjeta funciona como llave maestra que te deja pasar aunque tu boleto sea de clase económica.

### Niveles de Membresía

```
  ┌──────────────────────────────────────────────────────┐
  │               JERARQUÍA DE MEMBRESÍAS                 │
  ├──────────────────────────────────────────────────────┤
  │                                                       │
  │   🥉 BRONCE (Nivel 1)                                │
  │   • Acceso a precios "Early Bird" sin valla temporal  │
  │   • 5% de descuento adicional                         │
  │                                                       │
  │   🥈 PLATA (Nivel 2)                                  │
  │   • Todo lo de Bronce +                               │
  │   • Acceso a Bucket "Reservado Socios"                │
  │   • 10% de descuento adicional                        │
  │                                                       │
  │   🥇 ORO (Nivel 3)                                    │
  │   • Todo lo de Plata +                                │
  │   • Salta vallas geográficas y de dispositivo         │
  │   • 15% de descuento adicional                        │
  │   • Prioridad de asiento                              │
  │                                                       │
  │   💎 DIAMANTE (Nivel 4)                               │
  │   • Todo lo de Oro +                                  │
  │   • Salta TODAS las vallas                            │
  │   • 25% de descuento adicional                        │
  │   • Asiento fijo garantizado                          │
  │   • Acceso a eventos exclusivos                       │
  └──────────────────────────────────────────────────────┘
```

### Cómo Interactúan Membresía y Vallas

```
  Plan: "Descuento Corporativo" — $40 USD
  Vallas: [canal=API_PARTNERS, segmento=CORPORATIVO]

  ┌─────────────────────────────────────────────────┐
  │ CASO 1: Usuario normal, sin membresía           │
  │                                                  │
  │   Valla "canal=API_PARTNERS" → ❌ FALLA          │
  │   Resultado: Plan INVISIBLE                      │
  ├─────────────────────────────────────────────────┤
  │ CASO 2: Usuario con membresía "ORO"             │
  │                                                  │
  │   Valla "canal=API_PARTNERS" → Membresía ORO    │
  │   salta vallas de canal → ✅ PASA                │
  │                                                  │
  │   Valla "segmento=CORPORATIVO" → Membresía ORO  │
  │   NO salta vallas de segmento → ❌ FALLA          │
  │   Resultado: Plan INVISIBLE                      │
  ├─────────────────────────────────────────────────┤
  │ CASO 3: Usuario con membresía "DIAMANTE"        │
  │                                                  │
  │   Valla "canal=API_PARTNERS" → 💎 SALTA TODO     │
  │   Valla "segmento=CORPORATIVO" → 💎 SALTA TODO   │
  │   Resultado: Plan VISIBLE ✅                      │
  └─────────────────────────────────────────────────┘
```

---

## 4.3 Prioridad y Especificidad

### ¿Qué es?

Cuando un usuario cumple las condiciones para **dos o más planes** simultáneamente, el sistema necesita una regla para decidir cuál aplicar. Esto se resuelve con dos conceptos complementarios: **Prioridad** (rango numérico) y **Especificidad** (grado de precisión de las vallas).

> 🎯 **Analogía:** En CSS (diseño web), si dos reglas aplican al mismo elemento, gana la más específica. Si ambas tienen la misma especificidad, gana la que tiene mayor prioridad. El motor de precios funciona igual.

### Reglas de Resolución

```
  El usuario califica para 3 planes simultáneamente:

  ┌────────────────────────────────────────────────────────┐
  │ Plan A: "Descuento Estudiante"                         │
  │   Prioridad: 5                                         │
  │   Vallas: [edad < 25, segmento = ESTUDIANTE]           │
  │   Precio: $20 USD                                      │
  ├────────────────────────────────────────────────────────┤
  │ Plan B: "Promo de Verano"                              │
  │   Prioridad: 10                                        │
  │   Vallas: [ninguna — abierto a todos]                  │
  │   Precio: $35 USD                                      │
  ├────────────────────────────────────────────────────────┤
  │ Plan C: "Estudiante + App Móvil de Verano"             │
  │   Prioridad: 5                                         │
  │   Vallas: [edad < 25, segmento = ESTUDIANTE,           │
  │            canal = MOBILE]                              │
  │   Precio: $15 USD                                      │
  └────────────────────────────────────────────────────────┘
```

### Algoritmo de Resolución

```
  PASO 1: Filtrar por elegibilidad
  ──────────────────────────────
  → Plan A: ✅ (cumple edad y segmento)
  → Plan B: ✅ (sin vallas, todos califican)
  → Plan C: ✅ (cumple edad, segmento Y está en mobile)

  PASO 2: Ordenar por Prioridad (menor número = mayor prioridad)
  ──────────────────────────────
  → Plan A: Prioridad 5  ─┐
  → Plan C: Prioridad 5  ─┤── Empate en prioridad
  → Plan B: Prioridad 10 ─┘── Eliminado (menor prioridad)

  PASO 3: Desempatar por Especificidad (más vallas = más específico)
  ──────────────────────────────
  → Plan A: 2 vallas
  → Plan C: 3 vallas  ← 🏆 GANADOR (más específico)

  RESULTADO: El sistema aplica el Plan C ($15 USD)
```

### Tabla de Resolución

| Paso | Criterio | Descripción |
|------|----------|-------------|
| 1 | **Elegibilidad** | Filtrar los planes cuyas vallas cumple el usuario |
| 2 | **Prioridad** | De los elegibles, seleccionar los de menor número de prioridad |
| 3 | **Especificidad** | Si hay empate en prioridad, gana el que tiene más vallas (más específico) |
| 4 | **Fecha de creación** | Si persiste el empate, gana el plan creado más recientemente |

### Modos de Aplicación

| Modo | Comportamiento | Caso de uso |
|------|---------------|-------------|
| **MEJOR_PRECIO** | De los planes elegibles, aplica el de menor precio | E-commerce estándar: "Siempre el mejor precio para el cliente" |
| **PRIORIDAD_ESTRICTA** | Aplica según el algoritmo de Prioridad + Especificidad descrito arriba | Revenue management: el negocio controla qué plan se muestra |
| **TODOS_VISIBLES** | Muestra todos los planes elegibles y deja que el cliente elija | Marketplace: el cliente compara y decide |

### Implicaciones Técnicas

```
// Modelo de datos sugerido
Fence {
  id: UUID
  price_plan_id: UUID (FK → PricePlan)
  tipo: Enum ["GEOGRAFICA", "DISPOSITIVO", "TEMPORAL",
              "CANAL", "SEGMENTO", "CANTIDAD", "EDAD"]
  operador: Enum ["IGUAL", "NO_IGUAL", "MAYOR_QUE",
                   "MENOR_QUE", "EN_LISTA", "NO_EN_LISTA"]
  valor: String | Number | String[]
  activo: Boolean
  creado_en: DateTime
}

Membership {
  id: UUID
  usuario_id: UUID (FK → User)
  nivel: Enum ["BRONCE", "PLATA", "ORO", "DIAMANTE"]
  vallas_que_salta: String[]  // tipos de valla que ignora
  descuento_adicional_pct: Decimal
  fecha_inicio: Date
  fecha_expiracion: Date | null
  activo: Boolean
  creado_en: DateTime
}

// Configuración del modo de resolución (a nivel de evento o global)
PriceResolutionConfig {
  modo: Enum ["MEJOR_PRECIO", "PRIORIDAD_ESTRICTA", "TODOS_VISIBLES"]
  aplica_a: Enum ["GLOBAL", "POR_EVENTO"]
  evento_id: UUID | null
}
```

---

## 🔗 Relación entre los Conceptos de esta Capa

```
┌─────────────────────────────────────────────────────────┐
│                    PLAN DE PRECIO                        │
│              (viene de la Capa Temporal)                  │
└────────────┬──────────────────────┬──────────────────────┘
             │                      │
             ▼                      ▼
    ┌──────────────┐      ┌──────────────────┐
    │    VALLAS     │      │   PRIORIDAD      │
    │   (Fences)   │      │                  │
    │              │      │ Número: 5        │
    │ • Geográfica │      │ (menor = primero)│
    │ • Dispositivo│      │                  │
    │ • Temporal   │      │ Si hay empate →  │
    │ • Canal      │      │ Especificidad    │
    │ • Segmento   │      │ (más vallas gana)│
    └──────┬───────┘      └──────────────────┘
           │
           │ ¿El usuario cumple?
           │
    ┌──────┴───────┐
    │   MEMBRESÍA  │
    │              │
    │ "Llave       │
    │  maestra"    │
    │  que salta   │
    │  vallas      │
    │  específicas │
    │              │
    │ 🥉 Bronce    │
    │ 🥈 Plata     │
    │ 🥇 Oro       │
    │ 💎 Diamante  │
    └──────────────┘
```

---

## ✅ Checklist de Comprensión

Antes de pasar a la siguiente capa, asegúrate de poder responder estas preguntas:

- [ ] ¿Puedo nombrar al menos 4 tipos diferentes de Vallas?
- [ ] ¿Entiendo por qué las vallas dentro de un plan se combinan con AND?
- [ ] ¿Puedo explicar cómo una Membresía "Oro" salta ciertas vallas pero no todas?
- [ ] ¿Puedo resolver manualmente un conflicto de 3 planes usando Prioridad y Especificidad?
- [ ] ¿Entiendo la diferencia entre los modos MEJOR_PRECIO, PRIORIDAD_ESTRICTA y TODOS_VISIBLES?

---

> **Anterior:** [← Capa 3: Inventario y Capacidad](./03-capa-inventario-capacidad.md)  
> **Siguiente:** [Capa 5: Órdenes y Empaquetado →](./05-capa-ordenes-empaquetado.md)
