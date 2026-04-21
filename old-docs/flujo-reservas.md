# Flujo de Reservas — Rutaca API

Documentación técnica del flujo completo de una reserva de vuelo, desde la solicitud del frontend hasta la emisión del tiquete, describiendo la integración entre **KIU** (sistema externo GDS) y la **API interna** (Node/TypeScript + MongoDB).

---

## Responsabilidades por sistema

| Responsabilidad | KIU (GDS externo) | API Interna (MongoDB) |
|---|---|---|
| Disponibilidad de vuelos | ✅ Fuente de verdad | ❌ No almacena |
| Creación del PNR (booking) | ✅ Genera el PNR | 🔄 Persiste el PNR en `Reservation` |
| Estado de la reserva | ✅ Estado real del PNR | ✅ Estado operacional (`reservationStatus`) |
| Emisión de tiquetes | ✅ Genera números de tiquete | 🔄 Guarda los ticket numbers en `Reservation` |
| Cancelación de reservas | ✅ Cancela el PNR | 🔄 Actualiza `reservationStatus = expired` |
| Registro de pagos | ❌ Sin intervención | ✅ Modelo `Order` |
| Envío de emails | ❌ Sin intervención | ✅ Servicio interno |
| Expiración automática | ❌ Sin intervención | ✅ Cron jobs |
| Consulta admin de reservas | ❌ No se consulta | ✅ `reservationModel.aggregate(...)` |

---

## Modelos internos relevantes

### `Reservation`
```
pnr                  String (único, indexado)
reservationStatus    "pending_issue" | "issued" | "expired"
expirationDate       Date
passengers[]         { nombre, doc, passengerReferenceKey, ticketNumber }
tickets[]            { name, lastName, passengerReferenceKey, ticketNumber }
segments             { outgoing, inbound? }
allSegments[]
price                { totalAmount, currency }
routeId              → Route
user                 → User (opcional, guest)
source               "web" | otros
emergencyContact
publicToken          String (acceso público sin auth)
paymentStatus        "pending" | ...
```

### `Order`
```
reservationId    → Reservation
payment          { method, orderId, paymentId, cardDetails? }
paymentInfo      { email, nombre, ... }
amount           Number (precio base)
totalAmount      Number (con fee)
fee              Number
currency         "USD" | "VES"
status           "approved" | ...
user             → User
dollarPrice      Number (para pagos en VES)
```

---

## 1. Flujo de Creación de Reserva

```mermaid
sequenceDiagram
    participant FE as Frontend (Next.js)
    participant API as API Interna
    participant KIU as KIU (GDS)
    participant DB as MongoDB

    FE->>API: POST /api/v1/booking (pasajeros, segmentos, moneda)
    API->>API: Validar schema (Zod addBookingSchema)
    API->>API: formatBookingBody() — adaptar payload a formato KIU
    API->>KIU: POST kiuBookingEndpoint (XML/JSON)
    KIU-->>API: PNR + segmentos + tickets stub + expirationDate

    API->>API: verifyThatReservationIsNotInWaitlist()
    alt tiene segmentos en waitlist
        API-->>FE: Error 400 "Tarifa no disponible" (WAITLIST)
    end

    API->>API: formatAddBookingResponse() — extraer pnr, tickets, segments, price
    API->>DB: findRouteByAirportCodes() → routeId
    API->>DB: Reservation.create({ pnr, reservationStatus: "pending_issue", ... })
    DB-->>API: newReservationData
    API-->>FE: Reservation creada (pnr, publicToken, expirationDate, ...)
```

> **Estado resultante en DB:** `reservationStatus = "pending_issue"`
> KIU ya tiene el PNR activo y mantiene el asiento bloqueado hasta la expiración.

---

## 2. Flujo de Pago y Emisión de Tiquetes

La emisión de tiquetes siempre termina en `issueTicket2()`, sin importar el método de pago. El flujo interno es el mismo; lo que varía es **cómo se dispara**.

### 2a. Pago con Stripe

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant Stripe as Stripe API
    participant API as API Interna
    participant KIU as KIU (GDS)
    participant DB as MongoDB

    FE->>Stripe: Procesar tarjeta (Stripe SDK)
    Stripe-->>FE: paymentId confirmado

    FE->>API: POST /api/v1/stripe/pay { pnr, paymentId }
    API->>Stripe: verifyStripePayment(paymentId)
    Stripe-->>API: { amount, description, cardDetails }
    API->>DB: findAndValidateBooking(pnr, amount) → Reservation
    API->>DB: checkIfPaymentWithSameIdExistsInReservation()

    alt pago duplicado o ya emitido
        API-->>FE: { message: "OK" } (idempotente)
    end

    API->>DB: orderModel.create({ payment, reservationId, status: "approved", ... })
    API->>API: issueTicket2({ pnr, paymentMethod: "stripe" })
    Note over API: ver flujo issueTicket2 más abajo
    API-->>FE: { message: "OK" }
```

### 2b. Pago con Payhub / Credicard / Bancamiga (Webhook)

```mermaid
sequenceDiagram
    participant Payhub as Payhub Gateway
    participant API as API Interna
    participant DB as MongoDB

    Payhub->>API: POST webhook { event, data: { pnr, amount, gateway, orderId, id } }

    alt event = "transaction.pending"
        API-->>Payhub: { message: "OK" } (sin procesar)
    end

    API->>DB: findReservationByPnr(pnr)
    API->>API: getBsReservationPrice(pnr) — precio en Bs
    API->>API: Validar que paidAmount >= priceInBs
    API->>DB: orderModel.create({ payment: { method, orderId, paymentId }, ... })
    API->>API: issueTicket2({ pnr, paymentMethod: "credicard" })
```

### 2c. Pago manual desde Admin Panel

```mermaid
sequenceDiagram
    participant Admin as Admin Panel
    participant API as API Interna
    participant DB as MongoDB

    Admin->>API: POST /api/v1/orders/admin { pnr, paymentMethod, data }
    API->>DB: reservationModel.findOne({ pnr })

    alt paymentMethod = "stripe"
        API->>API: getPnrStripeInfo(pnr) — busca pago existente en Stripe
        API->>API: PayFlightWithStripe({ pnr, paymentId })
    else paymentMethod = "p2p"
        API->>API: buyReservationWithP2P({ bank, phone, reference, pnr })
    end
```

---

## 3. Flujo Interno de `issueTicket2` (emitir tiquete)

Este es el servicio central que comunica la aprobación del pago hacia KIU y actualiza el estado final de la reserva.

```mermaid
sequenceDiagram
    participant SVC as issueTicket2()
    participant DB as MongoDB
    participant KIU as KIU (GDS)
    participant Mail as Servicio Email

    SVC->>DB: findReservationByPnr(pnr)
    SVC->>DB: getApprovedReservationPaymentData(reservationId) → paymentId
    SVC->>KIU: getBookingInfo(pnr) → pnrVersion, datos actuales
    SVC->>KIU: getKiuBookingPrice(pnr, pnrVersion, isVes) → pricing
    SVC->>SVC: formatIssueTicketBody({ pnr, pnrVersion, paymentId, paymentMethod, ... })
    SVC->>KIU: POST kiuIssueTicketEndpoint (body formateado)

    alt KIU responde error
        SVC->>Mail: Enviar email de error a soporte
        SVC-->>caller: throw "Error de servidor de Kiu"
    end

    KIU-->>SVC: { tickets_list: [{ ticket_number, passenger_reference_associated }] }

    SVC->>DB: setReservationAsIssued(_id, ticketList)
    Note over DB: bulkWrite:<br/>· tickets[].ticketNumber por passengerReferenceKey<br/>· passengers[].ticketNumber por passengerReferenceKey<br/>· reservationStatus = "issued"

    SVC->>Mail: handleSendTicketsEmail({ passengers, segments, pnr })
    Mail-->>SVC: Email enviado al pasajero
```

> **Estado resultante en DB:** `reservationStatus = "issued"`, cada ticket y pasajero tiene su `ticketNumber`.

---

## 4. Flujo de Expiración Automática

Existen dos mecanismos complementarios que corren como cron jobs:

```mermaid
flowchart TD
    A[Cron: cada hora] --> B{expireReservationsCron}
    B --> C[setReservationsAsExpired]
    C --> D["reservationModel.updateMany\n{ reservationStatus: pending_issue,\n  expirationDate <= now }\n→ reservationStatus: expired"]

    E[Cron: cancelUnpaidReservations] --> F["Buscar pending_issue\ncon createdAt < 30 min atrás\nSIN orders asociadas"]
    F --> G{¿Hay reservas sin pagar?}
    G -- Sí --> H["cancelBooking(pnr) por cada una"]
    H --> I[Verificar en KIU si tiene tiquetes emitidos]
    I -- Sin tiquetes --> J[kiuCancelBooking — cancela PNR en KIU]
    I -- Con tiquetes --> K[Saltar cancelación en KIU]
    J --> L["reservationModel.updateMany\n→ reservationStatus: expired"]
    G -- No --> M[Finalizar]
```

---

## 5. Flujo de Consulta Admin de Reservas

```mermaid
sequenceDiagram
    participant Admin as Admin Panel (Next.js)
    participant API as API Interna
    participant DB as MongoDB

    Admin->>API: GET /api/v1/users/admin/bookings?page=1&limit=25&...
    API->>API: Validar params (Zod getAdminBookingsSchema)
    API->>DB: reservationModel.aggregate([<br/>  $lookup users,<br/>  $match filtros,<br/>  $sort createdAt desc,<br/>  $lookup orders (status: approved),<br/>  $lookup approvedBy user,<br/>  $project campos relevantes<br/>])
    DB-->>API: Array de reservas (paginado)
    API->>DB: reservationModel.aggregate([ $match, $count ]) → total
    API-->>Admin: { items[], totalPages, total }
```

> **KIU no se consulta en ningún momento.** Toda la data proviene de la colección `reservations` en MongoDB.

---

## 6. Diagrama de Estados de una Reserva

```mermaid
stateDiagram-v2
    [*] --> pending_issue : KiuBooking() crea la reserva\n(POST /api/v1/booking)

    pending_issue --> issued : issueTicket2() exitoso\n(pago aprobado + KIU emite tiquetes)

    pending_issue --> expired : Cron expiración horaria\n(expirationDate <= now)\nO cron cancelación\n(>30 min sin orden de pago)

    issued --> [*] : Estado final (tiquetes emitidos)
    expired --> [*] : Estado final (PNR cancelado en KIU)
```

---

## 7. Métodos de Pago soportados

| Método | Trigger de emisión | Moneda |
|---|---|---|
| Stripe (tarjeta USD) | Llamada directa desde frontend | USD |
| Credicard (Payhub) | Webhook de Payhub | VES |
| Bancamiga TDC (Payhub) | Webhook de Payhub | VES |
| Pago móvil / P2P | Admin manual o webhook BDT | VES |
| Admin manual (Stripe) | Admin Panel → `adminAddOrder` | USD |

Todos los métodos de pago tienen en común que:
1. Crean un documento en la colección `orders` con `status: "approved"`.
2. Llaman a `issueTicket2()` que es quien cierra el ciclo con KIU y actualiza `reservationStatus = "issued"`.

---

## 8. Archivos clave por capa

| Capa | Archivo |
|---|---|
| Creación de reserva (KIU) | `modules/kiu/kiu-services/booking/booking.ts` |
| Service de dominio booking | `modules/booking/booking-services/add-booking.ts` |
| Emisión de tiquete | `modules/booking/booking-services/issue-ticket/issue-ticket2.ts` |
| Actualizar estado a issued | `modules/booking/booking-services/issue-ticket/set-reservation-as-issued.ts` |
| Pago con Stripe | `modules/stripe/stripe-services/pay-flight-with-stripe.ts` |
| Pago con Payhub (webhook) | `modules/payhub/payhub-services/approve-payhub-order-from-webhook.ts` |
| Orden admin manual | `modules/orders/orders-services/admin-add-order.ts` |
| Cancelación de reserva | `modules/booking/booking-services/cancel-booking/cancel-booking.ts` |
| Cron expiración horaria | `modules/scripts/set-reservations-as-expired/expire-reservations-cron.ts` |
| Cron cancelación sin pago | `modules/scripts/cancel-unpaid-reservations-cron/cancel-unnpaid-reservations.ts` |
| Consulta admin reservas | `modules/booking/booking-services/getAdminBookings.ts` |
| Modelo Reservation | `modules/booking/reservation-model/reservation-model.ts` |
| Modelos (índice) | `models/index.ts` |
