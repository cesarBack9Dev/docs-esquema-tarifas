# Documentación: Flujo del Home — rutaca-web

> Análisis arquitectónico completo del landing principal (`/`) de la aplicación Next.js 14 (App Router), incluyendo el CMS (estelarcms / Strapi), helpers, constants y componentes.

---

## 1. Visión general de la arquitectura

```mermaid
graph TB
    subgraph Browser["🌐 Browser"]
        User["Usuario"]
    end

    subgraph NextJS["Next.js 14 App Router (rutaca-web)"]
        MW["middleware.ts\n(protección de rutas)"]
        RootLayout["app/layout.tsx\n(RootLayout)"]
        UserLayout["app/(user)/layout.tsx\n(UserLayout)"]
        Page["app/(user)/page.tsx\n(Home — Server Component)"]
    end

    subgraph Helpers["Helpers"]
        getToken["helpers/getToken.ts"]
        getJwtData["helpers/getJwtData.ts"]
        getHomeData["app/requests/home/getHomeData.ts"]
        fetchPublicData["helpers/fetchPublicData.ts"]
    end

    subgraph Constants["Constants"]
        Endpoints["constants/endpoints/strapiEndpoints.ts"]
        EnvCMS["NEXT_PUBLIC_CMS_URL\n(.env)"]
    end

    subgraph CMS["Strapi CMS (estelarcms)"]
        WebLanding["SingleType: web-landing"]
    end

    User --> MW
    MW --> RootLayout
    RootLayout --> UserLayout
    UserLayout --> Page
    Page --> getToken
    Page --> getHomeData
    getHomeData --> fetchPublicData
    fetchPublicData --> Endpoints
    Endpoints --> EnvCMS
    fetchPublicData -->|HTTP GET| CMS
    CMS -->|JSON Response| fetchPublicData
    fetchPublicData --> getHomeData
    getHomeData --> Page
```

---

## 2. Estructura de rutas y layouts

```mermaid
graph TD
    AppRoot["app/layout.tsx\nRootLayout\n(Header + Footer + ToastProvider)"]
    UserGroup["app/(user)/layout.tsx\nUserLayout\n(SimlaScript)"]
    HomePage["app/(user)/page.tsx\nHome — ruta: /"]
    KBGroup["app/(user)/(knowledge-base)/layout.tsx\nKnowledgeBaseLayout\n(LandingMainHero + Breadcrumbs)"]
    AuthGroup["app/(user)/auth/layout.tsx\nAuthLayout"]
    DashLayout["app/(user)/dashboard/layout.tsx\nDashboardLayout"]
    AdminLayout["app/admin/layout.tsx\nAdminLayout"]

    AppRoot --> UserGroup
    AppRoot --> AdminLayout
    UserGroup --> HomePage
    UserGroup --> KBGroup
    UserGroup --> AuthGroup
    UserGroup --> DashLayout

    style HomePage fill:#4ade80,color:#000
```

> **Nota:** Los nombres entre paréntesis como `(user)` son route groups de Next.js — organizan el código sin añadir ese nombre a la URL.

---

## 3. Protección de rutas (Middleware)

```mermaid
flowchart TD
    Request["Petición HTTP"]
    MatcherCheck{"¿URL está en matcher?\n/disponibilidad, /profile,\n/admin, /office, /dashboard,\n/transacciones..."}
    GetJwt["getJwtData()\n→ lee cookie 'token'\n→ verifyJwt con JWT_SECRET"]
    HasToken{"¿Token válido?"}
    IsAdmin{"¿Ruta /admin?"}
    IsAdminRole{"role === 'admin'?"}
    IsOffice{"¿Ruta /office?"}
    IsOfficeRole{"role === 'office_user'?"}
    Allow["✅ Continúa a la página"]
    RedirectLogin["🔄 Redirect → /auth/login"]
    RedirectHome["🔄 Redirect → /"]
    ErrorCatch["catch(error)\n→ Redirect → /"]

    Request --> MatcherCheck
    MatcherCheck -- No --> Allow
    MatcherCheck -- Sí --> GetJwt
    GetJwt --> HasToken
    HasToken -- No --> RedirectLogin
    HasToken -- Sí --> IsAdmin
    IsAdmin -- Sí --> IsAdminRole
    IsAdminRole -- No --> RedirectLogin
    IsAdminRole -- Sí --> Allow
    IsAdmin -- No --> IsOffice
    IsOffice -- Sí --> IsOfficeRole
    IsOfficeRole -- No --> RedirectLogin
    IsOfficeRole -- Sí --> Allow
    IsOffice -- No --> Allow
    GetJwt --> ErrorCatch
    ErrorCatch --> RedirectHome
```

**Archivos involucrados:**
| Archivo | Rol |
|---|---|
| `src/middleware.ts` | Guard principal de rutas |
| `src/helpers/getToken.ts` | Lee cookie `token` del cookieStore |
| `src/helpers/getJwtData.ts` | Verifica y decodifica el JWT |

---

## 4. Flujo de datos del Home

```mermaid
sequenceDiagram
    participant P as page.tsx (Home)
    participant GHD as getHomeData.ts
    participant FPD as fetchPublicData.ts
    participant E as strapiEndpoints.ts
    participant CMS as Strapi CMS

    P->>GHD: await getHomeData()
    GHD->>E: importa strapiHomeTexts
    Note over E: Construye URL:<br/>${NEXT_PUBLIC_CMS_URL}/web-landing<br/>?populate[0]=destination_items.image<br/>&populate[1]=home_carousel_items.image<br/>&populate[2]=main_link.image<br/>&populate[3]=home_sliders.image<br/>&populate[4]=home_links.image<br/>&populate[5]=link_items.image
    GHD->>FPD: fetchPublicData<HomeResponse>(strapiHomeTexts)
    FPD->>CMS: fetch(url, { method:"GET", cache:"no-cache" })
    CMS-->>FPD: JSON { data: { id, attributes: {...} } }
    FPD-->>GHD: json as HomeResponse
    GHD-->>P: HomeResponse
    Note over P: Desestructura data.data.attributes:<br/>home_carousel_items, home_links,<br/>destination_items, home_sliders, main_link
```

---

## 5. Estructura del JSON de respuesta (HomeResponse)

```mermaid
graph LR
    Root["HomeResponse.data.attributes"]
    Root --> HomeHeadline["homeHeadline: string"]
    Root --> HomeSubHeadline["homeSubHeadline: string"]
    Root --> CarouselItems["home_carousel_items { data[] }"]
    Root --> HomeLinks["home_links { data[] }"]
    Root --> DestItems["destination_items { data[] }"]
    Root --> HomeSliders["home_sliders { data[] }"]
    Root --> MainLink["main_link { data }"]
    Root --> LinkItems["link_items { data[] }"]

    CarouselItems --> CI_Item["{ id, attributes:\n title, text,\n subtitle,\n image.data.attributes.url }"]
    HomeLinks --> HL_Item["{ id, attributes:\n title, buttonText,\n url, image... }"]
    DestItems --> DI_Item["{ id, attributes:\n title, airportCode,\n isInternational, image... }"]
    HomeSliders --> HS_Item["{ id, attributes:\n image.data.attributes.url }"]
    MainLink --> ML_Item["{ id, attributes:\n text, url, title,\n buttonText, image... }"]

    style Root fill:#3b82f6,color:#fff
```

**Ejemplo de `home_carousel_items.data[0]`:**
```json
{
  "id": 10,
  "attributes": {
    "title": "Viaja a Margarita",
    "subtitle": "Isla de sol",
    "text": "Vuelos desde $99",
    "image": {
      "data": {
        "id": 55,
        "attributes": {
          "url": "https://cms.example.com/uploads/margarita.jpg"
        }
      }
    }
  }
}
```

---

## 6. Árbol de componentes del Home

```mermaid
graph TD
    Page["page.tsx (Home)\n[Server Component]"]
    Hero["LandingMainHero\n[Server Component]\nrecibe: homeCarouselItems, isLogged"]
    Destinations["TravelDestinationsSlider\nrecibe: title, data[]"]
    MainLink["MainLandingLinkItem\nrecibe: url, text, title, buttonText, image"]
    Slider["HomeContentSlider\nrecibe: itemsData[]"]
    Links["LandingLinkItemsContainer\nrecibe: data[]"]
    Contact["ContactFormSection"]
    Popup["AnnouncementPopUp"]

    subgraph HeroInternals["Internos de LandingMainHero"]
        Container["LandingMainHeroContainer\n[Client Component]\nrecibe: images[]"]
        HeroClient["LandingMainHeroClient\n[Client Component]\nrecibe: homeCarouselItems, buttonLink, buttonText"]
        Booking["BookingFormContainer"]
    end

    Page --> Hero
    Page --> Destinations
    Page --> MainLink
    Page --> Slider
    Page --> Links
    Page --> Contact
    Page --> Popup
    Hero --> Container
    Hero --> HeroClient
    Hero --> Booking

    style Container fill:#f59e0b,color:#000
    style HeroClient fill:#f59e0b,color:#000
```

---

## 7. Funcionamiento interno del Carrusel (Hero)

```mermaid
sequenceDiagram
    participant LC as LandingMainHeroContainer (Client)
    participant LHC as LandingMainHeroClient (Client)
    participant UI as useInterval hook
    participant DOM as DOM

    Note over LC,LHC: Ambos reciben homeCarouselItems[]<br/>y mantienen su propio currentIndex (useState)
    LC->>UI: useInterval(cb, 8000ms)
    LHC->>UI: useInterval(cb, 8000ms)
    loop Cada 8 segundos
        UI->>LC: setCurrentIndex(nextIndex)
        LC->>DOM: opacity-100 en imagen[currentIndex]<br/>opacity-0 en el resto
        UI->>LHC: setCurrentIndex(nextIndex)
        LHC->>DOM: Render subtitle/title/text[currentIndex]\n(motion.div con framer-motion)
    end

    Note over LC,LHC: ⚠️ Los índices son independientes<br/>— pueden desincronizarse
```

### Lógica de ciclo en `LandingMainHeroContainer`
```mermaid
flowchart LR
    S0["índice=0\n(imagen 0)"] -->|8s| S1["índice=1\n(imagen 1)"]
    S1 -->|8s| S2["índice=2\n(imagen 2)"]
    S2 -->|8s| SN["..."]
    SN -->|"índice === maxIndex"| S0
```

**Transición CSS aplicada:**
```
transition-opacity duration-1000 ease-in-out
opacity-100  ← imagen activa
opacity-0    ← imágenes inactivas
```

---

## 8. Estructura del CMS (estelarcms / Strapi)

```mermaid
erDiagram
    WEB_LANDING ||--o{ HOME_CAROUSEL_ITEM : "home_carousel_items (oneToMany)"
    WEB_LANDING ||--o{ HOME_SLIDER : "home_sliders (oneToMany)"
    WEB_LANDING ||--o{ DESTINATION_ITEM : "destination_items (oneToMany)"
    WEB_LANDING ||--o{ HOME_LINK : "home_links (oneToMany)"
    WEB_LANDING ||--|| HOME_LINK : "main_link (oneToOne)"

    WEB_LANDING {
        string homeHeadline
        text homeSubHeadline
    }

    HOME_CAROUSEL_ITEM {
        string title
        string subtitle
        text text
        media image
    }

    HOME_SLIDER {
        media image
    }

    DESTINATION_ITEM {
        string title
        string airportCode
        boolean isInternational
        media image
    }

    HOME_LINK {
        string title
        string buttonText
        string url
        text text
        media image
    }
```

### Tipos de content-type en Strapi
| Content-Type | Kind | Descripción |
|---|---|---|
| `web-landing` | **SingleType** | Registro único que centraliza todo el contenido del Home |
| `home-carousel-item` | CollectionType | Slides del carrusel del hero (imagen + título + texto) |
| `home-slider` | CollectionType | Imágenes adicionales del slider secundario |
| `destination-item` | CollectionType | Destinos disponibles (ciudad + IATA + imagen) |
| `home-link` | CollectionType | Cards de links (shared entre `home_links` y `main_link`) |

---

## 9. Helpers y Constants — Mapa de responsabilidades

```mermaid
graph LR
    subgraph Constants["📦 Constants"]
        SE["strapiEndpoints.ts\n→ define URLs de Strapi"]
        ENV["process.env\nNEXT_PUBLIC_CMS_URL\nSTRAPI_URL\nJWT_SECRET"]
    end

    subgraph Helpers["🔧 Helpers"]
        GT["getToken.ts\n→ lee cookie 'token'"]
        GJD["getJwtData.ts\n→ verifica JWT con jose\n→ retorna Payload (id, role)"]
        FPD["fetchPublicData.ts\n→ fetch genérico público\n→ sin auth header\n→ cache: no-cache"]
        FD["fetchData.ts\n→ fetch con auth\n→ añade Bearer token\n→ necesita needsAuth:true"]
    end

    subgraph Requests["📡 Requests"]
        GHD["app/requests/home/getHomeData.ts\n→ wrapper de fetchPublicData\n→ tipado con HomeResponse"]
    end

    SE --> FPD
    ENV --> SE
    ENV --> GJD
    GT --> GJD
    FPD --> GHD
```

**Diferencias entre `fetchPublicData` vs `fetchData`:**
| | `fetchPublicData.ts` | `fetchData.ts` |
|---|---|---|
| Autenticación | ❌ Sin auth | ✅ Bearer token |
| Uso | Endpoints públicos (CMS) | Endpoints protegidos (API interna) |
| Fuente del token | — | `getToken()` → cookie |

---

## 10. Resumen del flujo completo (end-to-end)

```mermaid
flowchart TD
    A["Usuario accede a /"] --> B["Next.js evalúa middleware.ts"]
    B --> C{"¿/ está en matcher?"}
    C -- No (/ no está en matcher) --> D["Server renderiza page.tsx"]
    D --> E["getToken() — detecta si hay cookie 'token'\n→ pasa isLogged a componentes"]
    D --> F["getHomeData() — fetch a Strapi\nURL: {CMS_URL}/web-landing?populate..."]
    F --> G["Strapi devuelve JSON con\nhome_carousel_items, home_links,\ndestination_items, home_sliders, main_link"]
    G --> H["page.tsx desestructura y formatea\ncada sección en su propio array"]
    H --> I["Renderiza árbol de componentes"]
    I --> J["LandingMainHero\n→ carrusel de imágenes con fade\n→ textos animados (framer-motion)"]
    I --> K["TravelDestinationsSlider\n→ destinos con imagen + IATA"]
    I --> L["MainLandingLinkItem + HomeContentSlider\n→ links e imágenes secundarias"]
    I --> M["LandingLinkItemsContainer\n→ cards de links"]
    I --> N["ContactFormSection"]
    I --> O["AnnouncementPopUp"]
    J --> P["HTML final al browser"]
    K --> P
    L --> P
    M --> P
    N --> P
    O --> P
```

---

## 11. Observaciones y posibles mejoras

| # | Observación | Impacto |
|---|---|---|
| 1 | `buttonLink` y `buttonText` se pasan a `LandingMainHeroClient` pero no se usan (no hay botón renderizado) | CTA faltante |
| 2 | `LandingMainHeroContainer` y `LandingMainHeroClient` mantienen índices independientes (`useInterval` separados) — pueden desincronizarse | Texto puede no corresponder a la imagen |
| 3 | Un único `getHomeData()` trae toda la data del home en una sola petición | Bueno para performance, acoplado a un solo endpoint |
| 4 | `fetchPublicData` usa `cache: "no-cache"` + `dynamic = "force-dynamic"` en page.tsx | Siempre pide datos frescos, no aprovecha ISR/caché de Next.js |
| 5 | `home_carousel_items` no está en el `schema.json` del `web-landing` del CMS local — puede ser una colección agregada en producción | Puede causar confusión al levantar el CMS localmente |
| 6 | No hay manejo de errores en `page.tsx` si `getHomeData()` falla | La página entera podría romper; considerar `error.tsx` |
