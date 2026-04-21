# 📚 Documentación Completa: Arquitectura de Precios y Reservas Avanzadas

> **Versión:** 1.0  
> **Fecha:** 18 de Abril de 2026  
> **Propósito:** Guía conceptual exhaustiva para comprender, implementar y operar un motor de precios de clase empresarial.

---

## 🎯 ¿Qué es este sistema?

Es un **motor de precios empresarial** diseñado para negocios que venden **servicios o espacios físicos** (asientos, salones, salas de conferencias, etc.) y necesitan:

- Aplicar **promociones dinámicas** que se activan y desactivan solas
- Controlar **quién ve qué precio** según reglas de acceso
- Cobrar en **múltiples monedas** sin perder integridad contable
- Mantener un **registro auditable** e inmutable de cada transacción

---

## 🗂️ Índice de Módulos

La documentación está organizada en **6 capas lógicas**, cada una en su propio archivo:

| #  | Módulo | Archivo | Descripción |
|----|--------|---------|-------------|
| 1  | **Capa de Producto** | [01-capa-de-producto.md](./01-capa-de-producto.md) | La identidad de lo que se vende: Familias de Tarifa, Fare Basis y Condiciones Especiales |
| 2  | **Capa Temporal** | [02-capa-temporal.md](./02-capa-temporal.md) | La gestión del tiempo: Planes de Precio, Ventanas de Venta, Slots y Blackout Dates |
| 3  | **Capa de Inventario y Capacidad** | [03-capa-inventario-capacidad.md](./03-capa-inventario-capacidad.md) | La gestión del espacio: Buckets, Aforo Lógico vs. Físico y Continuidad de Asiento |
| 4  | **Capa de Filtros y Decisión** | [04-capa-filtros-decision.md](./04-capa-filtros-decision.md) | El control de acceso: Vallas, Membresías y Prioridad |
| 5  | **Capa de Órdenes y Empaquetado** | [05-capa-ordenes-empaquetado.md](./05-capa-ordenes-empaquetado.md) | La transacción: Jerarquía de Orden, Bundles y Transacciones ACID |
| 6  | **Capa de Integridad Financiera** | [06-capa-integridad-financiera.md](./06-capa-integridad-financiera.md) | La verdad histórica: Multimoneda, Snapshots, Soft Locks y Auditoría |
| 7  | **Glosario General** | [07-glosario.md](./07-glosario.md) | Diccionario completo de todos los términos técnicos del sistema |
| 8  | **Flujo Completo E2E** | [08-flujo-completo-e2e.md](./08-flujo-completo-e2e.md) | Recorrido paso a paso de una compra desde la búsqueda hasta el recibo |
| 9  | **Modelos de Base de Datos** | [09-modelos-base-de-datos.md](./09-modelos-base-de-datos.md) | Definición técnica de las 21 colecciones: campos, tipos, índices y restricciones |
| 10 | **Diagramas Técnicos** | [10-diagramas-tecnicos.md](./10-diagramas-tecnicos.md) | 12 diagramas Mermaid: ERD, flujos, estados, secuencias y clases de servicios |

---

## 🏗️ Visión Arquitectónica General

```
┌─────────────────────────────────────────────────────────────────┐
│                    MOTOR DE PRECIOS AVANZADO                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────┐   ┌──────────┐   ┌──────────────────┐            │
│  │ CAPA 1   │   │ CAPA 2   │   │     CAPA 3       │            │
│  │ Producto │──▶│ Temporal  │──▶│ Inventario/Cap.  │            │
│  │          │   │          │   │                  │            │
│  │ • Familia│   │ • Plan   │   │ • Buckets        │            │
│  │ • Fare   │   │ • Window │   │ • Aforo          │            │
│  │ • Override│   │ • Slot   │   │ • Continuidad    │            │
│  └──────────┘   └──────────┘   └──────────────────┘            │
│       │              │                   │                       │
│       ▼              ▼                   ▼                       │
│  ┌──────────────────────────────────────────────────┐           │
│  │              CAPA 4: FILTROS Y DECISIÓN           │           │
│  │   Vallas · Membresías · Prioridad/Especificidad   │           │
│  └──────────────────────────────────────────────────┘           │
│                          │                                       │
│                          ▼                                       │
│  ┌──────────────────────────────────────────────────┐           │
│  │           CAPA 5: ÓRDENES Y EMPAQUETADO           │           │
│  │   PO · Booking · Line Item · Bundles · ACID       │           │
│  └──────────────────────────────────────────────────┘           │
│                          │                                       │
│                          ▼                                       │
│  ┌──────────────────────────────────────────────────┐           │
│  │       CAPA 6: INTEGRIDAD FINANCIERA Y AUDITORÍA   │           │
│  │   Multimoneda · Snapshot · Soft Lock · Audit Log  │           │
│  └──────────────────────────────────────────────────┘           │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔑 Principios de Diseño del Sistema

1. **Flexibilidad sin caos:** El sistema permite miles de combinaciones de precios sin crear miles de productos distintos.
2. **Integridad ante todo:** Ninguna transacción queda a medias. Todo es "todo o nada" (ACID).
3. **Trazabilidad total:** Cada precio, cada cambio y cada decisión queda registrada para auditoría.
4. **Separación de responsabilidades:** Cada capa tiene una función única y bien definida.
5. **Protección contra la inflación:** Los precios base viven en moneda dura; la conversión es dinámica.

---

## 📖 ¿Cómo leer esta documentación?

- **Si eres nuevo en el sistema:** Lee los documentos en orden numérico (01 → 08).
- **Si buscas un concepto específico:** Consulta el [Glosario](./07-glosario.md).
- **Si quieres ver un ejemplo completo:** Ve directo al [Flujo E2E](./08-flujo-completo-e2e.md).
- **Si eres desarrollador:** Cada documento incluye secciones de "Implicaciones Técnicas" con pseudocódigo y modelos de datos sugeridos.
