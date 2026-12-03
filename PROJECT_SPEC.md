# PROJECT_SPEC.md — PWA "Gestión de Gastos" (Next.js)

> **Estado:** Especificación APROBADA (en ejecución por fases).  
> **Fuente de verdad funcional:** [`tercer parcial.png`](./tercer%20parcial.png)  
> **Decisiones confirmadas:** Ver Sección 13 (aprobadas por el usuario el 2026-12-02).

---

## 1. Resumen del proyecto

### Contexto y situación actual
Muchas personas enfrentan dificultades para administrar sus gastos diarios (transporte, alimentos, copias, materiales escolares) porque las aplicaciones bancarias tradicionales requieren conexión constante a internet, exigen procesos largos de inicio de sesión y no ofrecen alertas inmediatas sobre sus límites de gasto semanal o mensual.

### Problema y propósito
Desarrollar una **Progressive Web App (PWA)** que funcione como una **cartera digital personal**, capaz de operar **100% sin conexión a internet** y alertar proactivamente al usuario cuando su consumo alcance o supere el umbral crítico de su presupuesto.

### Objetivo del proyecto
Construir, compilar y desplegar sobre HTTPS una PWA en **Next.js** que permita configurar un presupuesto límite y registrar ingresos y gastos locales con persistencia duradera en `localStorage`, brindando retroalimentación visual inmediata mediante **Toasts internos**, indicador reactivo de conectividad, botón de instalación personalizado (`InstallPrompt`) y **notificaciones nativas del sistema vía Service Worker** al llegar o superar el 80% del presupuesto.

---

## 2. Hallazgos de la investigación

### 2.1 Inventario de skills encontradas en el equipo

Se escanearon las rutas globales de usuario (`~/.agents/skills`, `~/.claude/skills`, `~/.cursor/skills`, `~/.cursor/skills-cursor`, `~/.copilot/skills`, `~/.config/opencode/skills`, `~/.gemini/config/skills`, `~/.gemini/config/plugins`, `~/.gemini/antigravity/builtin/skills`, `~/.trae/skills`, `~/.trae/builtin_skills`, caches de plugins) y directorios de proyectos previos en `C:\Uni_Ar`.

> Nota: Varias skills globales están sincronizadas en múltiples carpetas (`.agents`, `.claude`, `.cursor`, `.copilot`, `.config/opencode`) por la configuración de ecosistema del usuario; se listan por su ruta canónica principal y sus espejos detectados.

#### A. Skills relevantes y cómo se aplicarán

| Skill | Ruta principal (y espejos) | Descripción breve | Cómo se usará en este proyecto |
|---|---|---|---|
| **impeccable** (`v4.9.0`) | `C:\Users\maelu\.agents\skills\impeccable\SKILL.md` *(espejos en `.claude\skills`, `.cursor\skills`, `.gemini\config\skills`)* | Sistema completo de diseño UI/UX con modos (`Operate`, `Persuade`, `Read`, `Experience`) y referencias `shape`, `init`, `craft-floor`, `audit`, `harden`, `polish`, `document`. | Se usará en modo **`Operate`** (app utilitaria). Guiará la creación de `PRODUCT.md` y `DESIGN.md`, jerarquía visual minimalista, paleta de alto contraste WCAG AA/AAA, objetivos táctiles `>= 44px`, manejo de casos límite (`harden`) y auditoría técnica (`audit`) + pulido final (`polish`). |
| **design-taste-frontend** (*Taste Skill `2.5.1`*) | `C:\Uni_Ar\Mary_Estadias Enero-febrero 2027\Frontend\.agents\skills\design-taste-frontend\SKILL.md` *(también en `punto de venta Truper\.agent\skills\design-taste-frontend\SKILL.md`)* | Skill frontend anti-"AI slop" (`Leonxlnx/taste-skill`) enfocada en webs profesionales, tipografía, espaciado, tap-targets, contraste y verificación en Chrome headless. | **Uso parcial y adaptado:** se adoptan sus reglas transversales de calidad (cero violeta/lavanda, tap targets `>= 44px`, márgenes simétricos, prueba visual en 390px y 320px, cero placeholders genéricos). Se descarta su estructura rígida de landing multi-sección porque no aplica a una app financiera de una sola vista operativa. |
| **sdd-tasks** (y suite **SDD**: `sdd-init`, `sdd-explore`, `sdd-propose`, `sdd-spec`, `sdd-design`, `sdd-apply`, `sdd-verify`, `sdd-archive`) | `C:\Users\maelu\.agents\skills\sdd-tasks\SKILL.md` *(espejos en `.claude`, `.cursor`, `.copilot`, `.config\opencode`)* | Metodología Spec-Driven Development para descomponer cambios en tareas atómicas, ordenadas por dependencias y verificables por archivo. | **Aclaración:** al mencionar *"Task Skill"* en el equipo coexisten `sdd-tasks` y `design-taste-frontend` (*Taste Skill*). Se usará `sdd-tasks` para estructurar el plan por fases de la sección 9 (tareas pequeñas, rutas concretas y criterio de verificación por fase). |
| **react-best-practices** | `C:\Users\maelu\.gemini\config\plugins\vercel-plugin\skills\react-best-practices\SKILL.md` | 70 reglas de Vercel para rendimiento React/Next.js en 8 categorías (`async-`, `bundle-`, `server-`, `client-`, `rerender-`, `rendering-`, `js-`, `advanced-`). | Se aplicarán `client-localstorage-schema` (versionado y minimalismo), `client-event-listeners` (listeners globales limpios), `rerender-derived-state-no-effect` (totales derivados en render, no en `useEffect`), `bundle-barrel-imports` y `rendering-conditional-render`. |
| **deployments-cicd** | `C:\Users\maelu\.gemini\config\plugins\vercel-plugin\skills\deployments-cicd\SKILL.md` | Guía de despliegue, previews, producción, inspección y solución de errores comunes en Vercel. | Guiará la configuración de `vercel.json`, `.vercelignore`, build check previo y checklist de despliegue HTTPS en Vercel (sección 12). |
| **verification** | `C:\Users\maelu\.gemini\config\plugins\vercel-plugin\skills\verification\SKILL.md` | Protocolo de verificación end-to-end (*browser → API/SW → storage → UI*) con evidencia observable. | Guiará la validación integral de flujo completo antes de dar por terminado el proyecto (secciones 10 y 11). |
| **TRAE-code-review** / **judgment-day** | `C:\Users\maelu\.trae\builtin_skills\TRAE-code-review\SKILL.md` y `C:\Users\maelu\.agents\skills\judgment-day\SKILL.md` | Revisión estructurada de diffs, calidad, corrección y revisión adversarial paralela. | Referencia de checklist de revisión de código antes de finalizar el proyecto. |

#### B. Skills encontradas y descartadas explícitamente

| Categoría / Skills | Rutas donde se detectaron | Motivo de descarte |
|---|---|---|
| **go-testing** | `C:\Users\maelu\.agents\skills\go-testing\SKILL.md` *(y espejos)* | Exclusiva para pruebas en Go y Bubbletea TUI; este proyecto usa TypeScript y Next.js. |
| **reverse-engineer-anything** | `C:\Users\maelu\.agents\skills\reverse-engineer-anything\SKILL.md` *(y `.claude`, `.gemini`, `.trae`)* | Diseñada para ingeniería inversa de binarios o bundles existentes; esta PWA es desarrollo nuevo desde cero. |
| **babysit**, **branch-pr**, **issue-creation** | `C:\Users\maelu\.agents\skills\{babysit,branch-pr,issue-creation}\SKILL.md` | Flujos de PRs, CI y GitHub Issues para equipos; innecesarias para un proyecto individual de parcial (solo útiles si se quisiera abrir PRs). |
| **Meta-skills de IDE/agente** (`create-hook`, `create-rule`, `create-skill`, `create-subagent`, `migrate-to-skills`, `skill-creator`, `skill-registry`, `statusline`, `update-cli-config`, `update-cursor-settings`, `shell`, `find-skills`, `agy-customizations`, `antigravity_guide`, `automation`, `conversations`, `generative_ui`, `mcp-app-development`, `migrate-agent-settings`, `migrate-workflows`, `native_swarm`, `permissioned-github`, `plugin`, `run-workflow`, `swarm_*`, `ui-plugin-navigation`) | `C:\Users\maelu\.agents\skills\*`, `C:\Users\maelu\.cursor\skills-cursor\*`, `C:\Users\maelu\.gemini\config\skills\find-skills`, `C:\Users\maelu\.gemini\antigravity\builtin\skills\*` | Herramientas internas para configurar editores, plugins, agentes o enjambres; no aportan al código de la PWA financiera. |
| **TRAE-debugger**, **TRAE-generate-mini-app** | `C:\Users\maelu\.trae\builtin_skills\*` | `TRAE-debugger` solo aplica ante bugs complejos en runtime que fallen análisis estático; `TRAE-generate-mini-app` es para Taro/WeChat mini-programs. |
| **Skills locales de otros dominios/frameworks** (`real-del-valle-design`, `solar-apiary-design`, `ferreteria-pos-design`, y `.trae\skills\*` de `Nordikos_Grill_House`) | `C:\Uni_Ar\Mary_Estadias Enero-febrero 2027\Frontend\.agent\skills\*`, `C:\Uni_Ar\Proyectos_Personales\punto de venta Truper\.agent\skills\*`, `C:\Uni_Ar\Proyecto_Nordikos\Nordikos_Grill_House\.trae\skills\*` | Están acopladas a Angular 20/21 Zoneless, Spartan UI, Supabase y reglas de marca de apicultura, ferretería o restaurante. |
| **Plugins de Vercel no aplicables** (`ai-sdk`, `ai-gateway`, `auth`, `bootstrap`, `botid`, `build-agents`, `cdn-caching`, `chat-sdk`, `create-a-backend`, `custom-metrics`, `daemons`, `domains`, `env-vars`, `eve`, `flags-sdk`, `is-agentic`, `knowledge-update`, `marketplace`, `microfrontends`, `offload-to-sandbox`, `queues`, `routing-middleware`, `runtime-cache`, `vercel-agent`, `vercel-cli`, `vercel-connect`, `vercel-firewall`, `vercel-flags`, `vercel-functions`, `vercel-sandbox`, `vercel-schedules`, `vercel-services`, `vercel-storage`, `vercel-tracing`, `workflow`, `access-protected-vercel-deployment`) | `C:\Users\maelu\.gemini\config\plugins\vercel-plugin\skills\*` | La app no usa backend, IA generativa, autenticación, colas, cron jobs, microfrontends ni almacenamiento remoto en Vercel; opera 100% offline en el navegador. |
| **Plugins científicos, nube alternativa y terceros** (`chemistry`, `genomics`, `scientific-literature`, `structural-biology`, `science-overview`, `cloudflare` incl. `nextjs-on-cloudflare`, `supabase`, `railway`, `canva`, `android-cli-plugin`, y caches en `.claude\plugins`, `.cursor\plugins\local\postman`, `.codex\plugins`, `.trae\builtin\work`) | `C:\Users\maelu\.gemini\config\plugins\*`, `C:\Users\maelu\.claude\plugins\*`, `C:\Users\maelu\.cursor\plugins\*`, `C:\Users\maelu\.codex\plugins\*`, `C:\Users\maelu\.trae\builtin\*` | Dominios sin relación (bioinformática, química, Canva, Cloudflare Workers, Railway, Supabase, Postman, Zotero, Office). Descartadas porque el despliegue será en Vercel y la persistencia es local. |

---

### 2.2 Análisis de proyectos previos con Next.js en el equipo

Se localizaron e inspeccionaron **dos proyectos previos con Next.js** (ambos PWAs del mismo curso/carpeta `C:\Uni_Ar\DGS-1002\PWA\`), además de configuraciones de Vercel en proyectos vecinos:

1. **`weather-pwa`** (`C:\Uni_Ar\DGS-1002\PWA\weather-pwa`)
   - **Stack:** Next.js `16.4.3`, React `19.3.0`, Tailwind CSS v4 (`@tailwindcss/turbopack`), JavaScript (`.js`/`.jsx`/`.mjs`), ESLint 9.
   - **Estructura:** `app/page.jsx`, `app/layout.js`, `app/manifest.js`, `app/ServiceWorkerRegistration.jsx`, `app/components/InstallPrompt.jsx`, `app/api/weather/route.js`, `lib/service-worker.js`, `lib/weather.js`, `public/icons/`.
   - **Configuración Vercel:** sin `vercel.json`; dependía de `OPENWEATHER_API_KEY` en entorno.

2. **`PWARECETASSIMPLES`** (`C:\Uni_Ar\DGS-1002\PWA\PWARECETASSIMPLES`)
   - **Stack:** Next.js `16.4.6`, React `19.3.1`, TypeScript `^5.9.0` (`strict: true`), Tailwind CSS `4.3.5` (`@tailwindcss/postcss`), `next/font/google`.
   - **Estructura:** separación clara `app/` (rutas, `manifest.ts`, `layout.tsx`, `globals.css`, `offline/page.tsx`, `error.tsx`, `not-found.tsx`), `components/` (componentes modulares de UI y providers), `lib/` (`types.ts`, lógica de datos), `public/sw.js` + `public/icons/`, `PRODUCT.md`, `DESIGN.md`.
   - **Configuración Vercel:** `vercel.json` (`framework: "nextjs"`, `fluid: true`, headers para `/sw.js`, `/manifest.webmanifest` y seguridad básica), `next.config.ts` (duplicando headers PWA para `next start`), `.vercelignore` (excluyendo carpetas de referencia), `metadataBase` automático con `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` y `engines.node: "24.x"`.

*(Nota: también se detectaron apps vanilla JS PWA en `1erpwa` y `APIPokemonanil`, y apps React/Angular como `integradoraUX_UI`, `PROYECTO_OFICIAL`, `punto de venta Truper` y `Nordikos_Grill_House` que confirman tu preferencia por Tailwind v4 `@theme` y diseño guiado por tokens.)*

#### Buenas prácticas observadas (REUTILIZAR)
- **Next.js App Router + TypeScript estricto + Tailwind CSS v4 (`@theme`):** evolución probada de `weather-pwa` hacia `PWARECETASSIMPLES` con `@/*` alias y cero CSS-in-JS.
- **`useSyncExternalStore` para APIs del navegador e hidratación segura:** usado correctamente en `PWARECETASSIMPLES` (`favorites-provider.tsx`, `offline-banner.tsx`, `install-button.tsx`) y parcial en `weather-pwa` (`page.jsx`) para suscribirse a `localStorage`, `navigator.onLine` y `matchMedia("(display-mode: standalone)")` sin errores de SSR/hidratación ni `setState` dentro de `useEffect`.
- **Service Worker estático en `public/sw.js` con cache versionada + headers `no-cache`:** en `PWARECETASSIMPLES`, `Cache-Control: public, max-age=0, must-revalidate` y `Service-Worker-Allowed: /` en `next.config.ts` y `vercel.json` garantizan que actualizaciones del SW lleguen de inmediato en Vercel y en `next start`.
- **Limpieza automática del SW en desarrollo (`NODE_ENV !== "production"`):** en `PWARECETASSIMPLES` (`pwa-register.tsx` + `beforeInteractive` en `layout.tsx`) evitó el bug real de hidratación documentado en su commit `74ab62e` al alternar entre `npm start` y `npm run dev`.
- **Sistema Toast accesible y `ConfirmDialog` (`role="alertdialog"`):** `PWARECETASSIMPLES` ya implementa `aria-live="polite"`, límite de cola, deduplicación, pausa al hover/focus y manejo de foco en modales.
- **Documentación viva (`PRODUCT.md` y `DESIGN.md`):** ayuda a mantener consistencia de color, contraste y tipografía.

#### Problemas, anti-patrones o mejoras detectadas (MEJORAR / NO REPETIR)

| Hallazgo en proyectos previos | Evidencia | Decisión para Gestión de Gastos |
|---|---|---|
| **Registro de SW vía `new URL("../lib/service-worker.js", import.meta.url)`** | `weather-pwa/app/ServiceWorkerRegistration.jsx` | **NO REPETIR.** Dificulta controlar la URL pública `/sw.js` y sus headers `Cache-Control` / `Service-Worker-Allowed`. Usar siempre `public/sw.js` registrado en `"/sw.js"` con `updateViaCache: "none"`. |
| **Opciones experimentales y LAN IP fija en `next.config.mjs`** | `weather-pwa/next.config.mjs` (`cacheComponents`, `partialPrefetching`, `allowedDevOrigins: ["192.168.0.177"]`) | **NO REPETIR.** Rompe portabilidad y estabilidad. Mantener `next.config.ts` limpio y estándar. |
| **JavaScript sin tipos + `app/components/` dentro de `app/` + `localStorage` sin `try/catch` ni validación** | `weather-pwa/app/page.jsx`, `weather-pwa/app/components/InstallPrompt.jsx` | **NO REPETIR.** Se usará TypeScript estricto, separación `app/` vs `components/` vs `lib/`, y lectura/escritura defensiva en `localStorage` con validación de esquema y `try/catch`. |
| **`InstallPrompt` oculta el botón antes de `userChoice` o desaparece sin fallback** | `weather-pwa` llamaba `setIsVisible(false)` antes de `userChoice`; `PWARECETASSIMPLES` devolvía `null` si no llegaba `beforeinstallprompt` fuera de iOS. | **MEJORAR.** Conservar el botón disponible si el usuario descarta el prompt (`outcome === "dismissed"`), detectar `standalone`, mostrar guía para iOS Safari y ofrecer estado/guía clara en navegadores sin `beforeinstallprompt`. |
| **Manifest sin iconos `maskable`** | `PWARECETASSIMPLES/app/manifest.ts` y `weather-pwa/app/manifest.js` solo declaran `purpose: "any"` o lo omiten. | **MEJORAR.** Incluir entradas dedicadas con `purpose: "maskable"` (`192x192` y `512x512`) separadas de las `purpose: "any"` para evitar recortes en Android. |
| **Indicador de red solo visible cuando estás offline** | `PWARECETASSIMPLES/components/offline-banner.tsx` retorna `null` cuando `isOnline === true`. | **MEJORAR.** Mostrar un badge/indicador reactivo visible en ambos estados (**En línea** / **Modo Offline**), como exige el enunciado. |
| **Sin Notification API ni disparos desde SW** | Ausente en ambos proyectos (`PRODUCT.md` de Recetario la difirió). | **NUEVO REQUISITO.** Implementar flujo seguro de `Notification.requestPermission()` + disparo desde el Service Worker (`registration.showNotification`) al alcanzar `>= 80%` del presupuesto. |
| **Toasts a 3.8s y sin tono ámbar específico** | `PWARECETASSIMPLES/components/toast-provider.tsx` (`DEFAULT_DURATION_MS = 3800`, tonos `added/removed/info`). | **MEJORAR.** Ajustar duración por defecto a **`3000ms`** exactos y soportar tonos semánticos `success` (verde/esmeralda), `warning` (ámbar) y `danger` (rojo). |
| **Componente monolítico y ausencia de tests** | `PWARECETASSIMPLES/components/recipe-explorer.tsx` (558 líneas); sin carpeta de tests ni script `test`. | **MEJORAR.** Limitar componentes a `<= 180` líneas, aislar lógica pura en `lib/` y añadir suite de pruebas unitarias con Vitest. |
| **Kill global `* { animation-duration: 0.01ms !important }` en `prefers-reduced-motion`** | `PWARECETASSIMPLES/app/globals.css` líneas 197-204. | **MEJORAR.** Seguir `impeccable/reference/audit.md`: desactivar desplazamientos/animaciones decorativas preservando transiciones de feedback esenciales y cambios de estado visibles. |
| **Advertencia de `next/image` vs Tailwind v4** | Commit `74ab62e` de `PWARECETASSIMPLES` (`width or height modified`). | **PREVENIR.** Para iconos locales pequeños en UI usar SVG inline uniforme; si se usa `<img>` o `<Image>` para el logo de marca, usar `fill` + `sizes` dentro de contenedor `relative` de dimensiones fijas (o dimensiones explícitas consistentes en `width` y `height`). |

---

## 3. Stack tecnológico recomendado y justificado

| Capa | Tecnología elegida | Justificación |
|---|---|---|
| **Framework** | **Next.js 16 (App Router)** + **React 19** | Requisito del proyecto y continuidad con `PWARECETASSIMPLES` / `weather-pwa`. Permite `app/manifest.ts` nativo, optimización de fuentes con `next/font/google`, SSR inicial limpio del App Shell y despliegue inmediato en Vercel. |
| **Lenguaje** | **TypeScript (`strict: true`)** | Evita errores silenciosos en cálculos monetarios, validación de formularios, esquema de `localStorage` y tipado de eventos PWA (`BeforeInstallPromptEvent`). |
| **Estilos y Tipografía** | **Tailwind CSS v4** (`@tailwindcss/postcss`, `@theme`) + `next/font/google` (`Plus Jakarta Sans` o `Inter` / `JetBrains Mono` opcional para cifras) | Cero JS extra en runtime para estilos, tokens semánticos reutilizables para modo claro/oscuro y alineación con el stack habitual del usuario. |
| **Iconografía UI** | **SVG inline limpio o `lucide-react` (imports directos)** | *Tradeoff:* `lucide-react` acelera consistencia visual (~1-2KB tree-shaken al importar íconos individuales sin barrel imports) frente a SVGs inline de cero dependencias. Se recomienda **`lucide-react`** por limpieza de componentes UI y uniformidad de trazo, importando icono por icono o con `optimizePackageImports`. |
| **Toasts internos** | **Provider propio (`ToastProvider` + `useToast`)** | *Tradeoff vs `sonner`:* `sonner` pesa ~5KB y requiere adaptar estilos para cumplir exactamente la paleta esmeralda/ámbar/rojo y `3000ms` estrictos; el provider propio (evolucionando el de `PWARECETASSIMPLES`) pesa `< 3KB`, garantiza `aria-live="polite"`, `3000ms` exactos, cero dependencias externas y total control visual/accesible. |
| **Service Worker y Offline** | **Service Worker nativo (`public/sw.js`)** | *Tradeoff vs `@serwist/next` / `next-pwa`:* los wrappers de Workbox suelen generar conflictos con Turbopack/Next 16 y configuran cachés opacas. Un `sw.js` nativo bien estructurado (~130 líneas) funciona idéntico en Turbopack/Webpack, es fácil de depurar en DevTools y permite manejar directamente `showNotification` y `notificationclick`. |
| **Persistencia local** | **`localStorage` con esquema versionado (`v1`) + `useSyncExternalStore`** | Requisito explícito del enunciado (`localStorage`). Guardar montos en **centavos enteros** evita imprecisiones de punto flotante (`0.1 + 0.2 !== 0.3`). |
| **Testing** | **Vitest** (pruebas unitarias de dominio y storage) + **TypeScript (`tsc --noEmit`)** + **ESLint** | Cubre cálculos, reglas del 80%, deduplicación de notificaciones y recuperación ante JSON corrupto en `localStorage` en milisegundos. |
| **Despliegue** | **Vercel** | HTTPS nativo obligatorio para Service Workers, Notification API y `beforeinstallprompt`, además de soporte nativo Next.js y headers configurables vía `vercel.json`. |

---

## 4. Arquitectura y estructura de carpetas propuesta

Arquitectura **cliente offline-first sobre App Shell único (`/`)**, separando estrictamente **dominio puro (`lib/`)**, **componentes presentacionales/contenedores (`components/`)** y **capa Next.js/PWA (`app/` y `public/`)**:

```text
Gestion de Gastos/
├── app/
│   ├── globals.css                 # Tokens @theme (claro/oscuro), focus-visible, reduced-motion
│   ├── layout.tsx                  # Fuentes, Metadata, Viewport, Providers, skip-link, cleanup dev SW
│   ├── manifest.ts                 # MetadataRoute.Manifest completo (iconos any + maskable)
│   ├── not-found.tsx               # Ruta 404 consistente con el App Shell
│   ├── offline/
│   │   └── page.tsx                # Fallback de navegación si falta caché de una ruta
│   └── page.tsx                    # Entry point: monta el dashboard cliente ExpenseTrackerApp
├── components/
│   ├── budget-card.tsx             # Resumen de presupuesto, barra visual % y edición de límite
│   ├── connection-badge.tsx        # Indicador reactivo "En línea" / "Modo Offline"
│   ├── expense-tracker-app.tsx     # Contenedor principal (orquesta estado + toasts + SW alerts)
│   ├── header.tsx                  # Cabecera minimalista: marca, ConnectionBadge, NotificationToggle, InstallPrompt
│   ├── install-prompt.tsx          # Botón personalizado beforeinstallprompt + guía iOS + fallback manual
│   ├── movement-filters.tsx        # Filtro rápido por tipo (Todos / Ingresos / Gastos) y búsqueda
│   ├── movement-form.tsx           # Formulario unificado para crear/editar movimientos
│   ├── movement-item.tsx           # Fila/tarjeta de movimiento con editar y eliminar directo
│   ├── movement-list.tsx           # Lista de movimientos con estado vacío educativo
│   ├── notification-toggle.tsx     # Botón explícito para activar/verificar alertas nativas
│   ├── pwa-register.tsx            # Registro de /sw.js en producción y limpieza segura en dev
│   ├── summary-metrics.tsx         # Tarjetas KPI: Saldo Disponible, Total Ingresos, Total Egresos
│   └── toast-provider.tsx          # Cola de Toasts flotantes (3000ms, esmeralda/ámbar/rojo, Deshacer, aria-live)
├── lib/
│   ├── categories.ts               # Catálogo fijo de categorías (Transporte, Alimentos, Copias, Materiales, etc.)
│   ├── finance.ts                  # Funciones puras: totales, saldo, %, nivel de alerta (>=80%, >=100%)
│   ├── format.ts                   # Formateo MXN (Intl.NumberFormat es-MX) y fechas legibles
│   ├── notifications.ts            # Wrapper seguro Notification API + envío a Service Worker
│   ├── storage.ts                  # Store externo para useSyncExternalStore + versionado + validación
│   └── types.ts                    # Contratos TypeScript de dominio y persistencia
├── public/
│   ├── icons/
│   │   ├── icon-72x72.png
│   │   ├── icon-96x96.png
│   │   ├── icon-128x128.png
│   │   ├── icon-144x144.png
│   │   ├── icon-152x152.png
│   │   ├── icon-192x192.png
│   │   ├── icon-384x384.png
│   │   ├── icon-512x512.png
│   │   ├── icon-maskable-192x192.png
│   │   ├── icon-maskable-512x512.png
│   │   └── apple-touch-icon.png
│   └── sw.js                       # Service Worker (caché offline + disparo de notificaciones)
├── tests/
│   ├── finance.test.ts
│   ├── notifications.test.ts
│   └── storage.test.ts
├── .gitignore
├── .vercelignore
├── DESIGN.md                       # Generado/alineado con Impeccable antes de la UI
├── PRODUCT.md                      # Contexto del producto (Impeccable)
├── PROJECT_SPEC.md                 # Este documento (fuente única de ejecución)
├── next.config.ts
├── package.json
├── tsconfig.json
└── vercel.json
```

> **Decisión arquitectónica clave para modo avión:** toda la operativa financiera vive en la ruta única `/` renderizada y persistida localmente en cliente tras el primer shell HTML + assets cacheados. De este modo, en modo avión **no existen peticiones RSC de navegación ni llamadas a API** que puedan romperse offline.

---

## 5. Modelo de datos y persistencia (`localStorage`)

### 5.1 Tipos TypeScript (`lib/types.ts`)

```ts
export type MovementType = "income" | "expense";

export type CategoryId =
  | "transporte"
  | "alimentos"
  | "copias"
  | "materiales"
  | "servicios"
  | "salud"
  | "ocio"
  | "otros_gastos"
  | "beca"
  | "mesada"
  | "salario"
  | "venta"
  | "otros_ingresos";

export interface Movement {
  id: string;
  concept: string;
  /** Almacenado en centavos enteros para evitar errores de punto flotante (ej. $150.50 -> 15050). */
  amountCents: number;
  type: MovementType;
  category: CategoryId;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export interface BudgetConfig {
  /** Límite configurado en centavos (ej. $2,000.00 MXN -> 200000). */
  limitCents: number;
  currency: "MXN";
  updatedAt: string;
}

export interface NotificationState {
  /** Preferencia explícita del usuario para recibir alertas de presupuesto. */
  enabled: boolean;
  /** Último umbral notificado (null | 80 | 100) para evitar duplicados en la misma zona. */
  lastNotifiedThreshold: 80 | 100 | null;
}

export interface PersistedAppState {
  version: 1;
  budget: BudgetConfig;
  movements: Movement[];
  notifications: NotificationState;
}

export type BudgetAlertLevel = "normal" | "warning" | "exceeded";

export interface FinanceSummary {
  totalIncomeCents: number;
  totalExpenseCents: number;
  budgetLimitCents: number;
  /** Saldo disponible = Presupuesto límite + Total Ingresos - Total Egresos (Opción A aprobada). */
  availableBalanceCents: number;
  /** Porcentaje real consumido respecto al presupuesto (puede superar 100). */
  consumedPercentage: number;
  /** Porcentaje acotado [0, 100] para ancho visual de barra de progreso. */
  progressWidthPercent: number;
  alertLevel: BudgetAlertLevel;
}
```

### 5.2 Esquema y versionado en `localStorage`

- **Clave única:** `gastos_pwa:state:v1` (siguiendo regla `client-localstorage-schema` de Vercel React Best Practices).
- **Estado por defecto inicial:**
  - `version: 1`
  - `budget.limitCents: 200000` (`$2,000.00 MXN`, valor de referencia del enunciado, editable al instante)
  - `movements: []`
  - `notifications: { enabled: false, lastNotifiedThreshold: null }`
- **Validación y migración:**
  - `parsePersistedState(raw: string | null): PersistedAppState` valida tipos de cada campo; si el JSON está corrupto o pertenece a una versión anterior, ejecuta una función de migración `migrateState` o recupera el valor seguro por defecto sin crashear React.
  - Todas las escrituras van envueltas en `try/catch` (protección contra `QuotaExceededError` o bloqueos de almacenamiento).
  - Sincronización reactiva con `useSyncExternalStore(subscribeStorage, getClientSnapshot, getServerSnapshot)` + listener del evento `storage` para coherencia entre pestañas.

---

## 6. Requerimientos funcionales detallados (Checklist)

### A. Gestión financiera offline (CRUD local)
- [ ] **A1. Configuración de presupuesto límite:** Permitir establecer y actualizar el presupuesto límite en MXN (valor inicial sugerido `$2,000.00 MXN` configurable; validación `> 0`, soporte de decimales hasta 2 dígitos).
- [ ] **A2. Registro de movimientos:** Formulario claro con **Concepto** (texto requerido, máx. 80 caracteres), **Monto** (numérico `> 0`, máx. 2 decimales), **Tipo** (`Ingreso` o `Gasto`) y **Categoría** (lista contextual según tipo, incluyendo explícitamente *Transporte, Alimentos, Copias, Materiales escolares*, etc.).
- [ ] **A3. Edición de movimientos:** Permitir editar cualquiera de los campos de un movimiento existente (Concepto, Monto, Tipo, Categoría) manteniendo su `id` y actualizando `updatedAt`.
- [ ] **A4. Eliminación de movimientos:** Permitir eliminar movimientos individuales de forma directa (sin modal previo) con actualización inmediata de totales, persistencia y **Toast rojo con botón "Deshacer" durante 3 segundos**.
- [ ] **A5. Cálculos automáticos y barra de consumo:** Calcular en tiempo real:
  - Total de Ingresos (`$0.00`)
  - Total de Egresos (`$0.00`)
  - Saldo Disponible (`Presupuesto límite + Total Ingresos - Total Egresos`)
  - Porcentaje de presupuesto consumido (`(totalExpenseCents / budgetLimitCents) * 100`) con barra visual animada y cambio semántico de color (`normal < 80%`, `warning 80%–99.9%`, `exceeded >= 100%`).
- [ ] **A6. Persistencia offline e hidratación segura:** Todos los datos sobreviven al cierre de la app, recarga de página y activación de modo avión. Cero errores de hidratación en SSR (`useSyncExternalStore` con snapshot determinista en servidor).

### B. Toasts internos
- [ ] **B1. Disparadores obligatorios:** Mostrar Toast flotante no bloqueante al:
  1. Registrar un ingreso → tono **verde/esmeralda**.
  2. Agregar un gasto → tono **ámbar** (o **rojo** si el gasto hace superar el 100% del presupuesto o como gasto/advertencia).
  3. Eliminar un movimiento → tono **rojo** (o ámbar/rojo destructivo).
  4. Actualizar el presupuesto → tono **verde/esmeralda** (acción positiva de configuración).
  *(Adicional útil: Toast verde/esmeralda al activar alertas nativas, o ámbar informativo si se deniegan permisos).*
- [ ] **B2. Diferenciación cromática clara y accesible:** Fondos/bordes/insignias con contraste WCAG AA:
  - Positivo (`success`): esmeralda (`#059669` / `#ECFDF5` / tinta `#065F46`).
  - Gasto/Advertencia (`warning`): ámbar (`#D97706` / `#FFFBEB` / tinta `#92400E`).
  - Eliminación/Exceso (`danger`): rojo (`#DC2626` / `#FEF2F2` / tinta `#991B1B`).
- [ ] **B3. Auto-cierre a los 3 segundos sin bloqueo:** Cada Toast desaparece automáticamente tras **`3000ms`**, se renderiza en un contenedor `position: fixed` con `pointer-events-none` en el wrapper (y `pointer-events-auto` solo en la tarjeta), `aria-live="polite"`, sin impedir scroll ni clics en la interfaz, con botón manual de cierre (`>= 44px`) y pausa opcional al enfocar/pasar el puntero.

### C. Notificaciones nativas del sistema (`Notification API` + Service Worker)
- [ ] **C1. Botón explícito para activar alertas:** Control visible en cabecera o barra de presupuesto ("Activar alertas de presupuesto") que muestra el estado actual (`Desactivadas`, `Activas`, `Permiso denegado`, `No compatible`).
- [ ] **C2. Solicitud segura de permisos:** Invocar `Notification.requestPermission()` únicamente desde el clic del usuario (nunca al cargar la página). Validar `"Notification" in window` y `"serviceWorker" in navigator`. Si el usuario deniega (`denied`) o el navegador no lo soporta, la app **sigue operando al 100%** y muestra un mensaje instructivo no bloqueante indicando cómo habilitar permisos en el navegador.
- [ ] **C3. Disparo vía Service Worker al >= 80%:** Cada vez que un movimiento o cambio de presupuesto lleve el porcentaje consumido a **`>= 80%`** (y si `alertsEnabled === true` y `Notification.permission === "granted"`):
  - Enviar notificación a través del Service Worker (`registration.showNotification(...)` desde `navigator.serviceWorker.ready` y/o mensaje `SHOW_BUDGET_ALERT` al SW controlador para que el propio SW ejecute `self.registration.showNotification`).
  - Usar `tag: "budget-threshold-alert"`, `renotify: true`, icono PNG de la app y mensaje claro:
    - Entre `80%` y `99.9%`: *"¡Alerta de presupuesto! Llevas el XX% ($X de $Y)"*.
    - Al `>= 100%`: *"¡Presupuesto superado! Consumiste el XX% ($X de $Y)"*.
- [ ] **C4. Control anti-duplicados inteligente:**
  - Registrar `lastNotifiedThreshold` (`80` al cruzar 80%–99.9%, `100` al cruzar >= 100%).
  - No volver a disparar en cada gasto sucesivo dentro de la misma banda (ej. 82% -> 85%).
  - Permitir re-disparar si: (a) el usuario sube del umbral 80% al 100%, o (b) los gastos bajan por debajo del 80% (por edición, eliminación o aumento de presupuesto) y vuelven a alcanzar >= 80%.
  - Manejar el evento `notificationclick` en `public/sw.js` para abrir o enfocar la ventana de la PWA al tocar la notificación del sistema.

### D. Instalabilidad y despliegue
- [ ] **D1. Manifiesto web completo (`app/manifest.ts`):**
  - `id: "/"`, `name: "Gestión de Gastos"`, `short_name: "MisGastos"`, `description`, `start_url: "/"`, `scope: "/"`, `display: "standalone"`, `orientation: "portrait"`, `lang: "es-MX"`, `theme_color`, `background_color`.
  - Iconos PNG completos: `72x72`, `96x96`, `128x128`, `144x144`, `152x152`, `192x192`, `384x384`, `512x512` con `purpose: "any"`, más `192x192` y `512x512` con `purpose: "maskable"`, y `apple-touch-icon.png` (`180x180`) en `metadata.icons`.
- [ ] **D2. Service Worker 100% offline (`public/sw.js`):**
  - Precache tolerante de `/`, `/offline`, `/manifest.webmanifest` e iconos en `install`.
  - Captura dinámica de chunks `/_next/static/*`, CSS/JS/fuentes locales en `cacheFirst`, y navegación `/` en `networkFirst` con fallback instantáneo a caché (sin perder la app en modo avión) + `stale-while-revalidate` / actualización en segundo plano segura.
  - Limpieza automática de cachés obsoletas en `activate` usando `CACHE_VERSION` + `skipWaiting()` + `clients.claim()`.
  - Desactivado y auto-limpiado en `NODE_ENV !== "production"` para evitar conflictos en `npm run dev`.
- [ ] **D3. Indicador de estado de conexión reactivo:** Badge siempre visible en la interfaz mostrando **`En línea`** (punto/icono verde esmeralda) o **`Modo Offline`** (punto/icono ámbar) suscrito a eventos `online` y `offline` mediante `useSyncExternalStore`.
- [ ] **D4. Botón personalizado de instalación (`InstallPrompt`):**
  - Captura `beforeinstallprompt`, previene el mini-infobar automático y muestra un botón **"Instalar app"** en cabecera/barra superior.
  - Mantiene disponibilidad si el usuario cancela el prompt (`outcome === "dismissed"`).
  - Se oculta automáticamente cuando la app corre en `display-mode: standalone` o `navigator.standalone === true`.
  - Si el navegador aún no dispara `beforeinstallprompt` (iOS Safari, Firefox, Edge/Chrome antes de heurística), muestra un **botón discreto** que abre instrucciones manuales contextuales (incluyendo guía paso a paso de Safari iOS).
- [ ] **D5. Despliegue en Vercel con HTTPS:** Proyecto desplegable sin variables obligatorias, headers correctos para `/sw.js` y `/manifest.webmanifest`, y verificable en móvil real / emulador en modo avión.

---

## 7. Lineamientos de diseño (Impeccable `Operate` + accesibilidad)

- **Principio rector ("Claridad Financiera Instantánea"):** El usuario abre la app en el transporte o escuela para registrar un gasto de \$15 o \$50 en **menos de 5 segundos**. Sin dashboards abrumadores ni decoración innecesaria.
- **Paleta cromática (Cero violetas, modo claro + modo oscuro):**
  - **Modo claro y oscuro automático (`prefers-color-scheme`, sin selector manual):**
    - **Claro:** lienzo piedra neutro (`#F8FAFC`), tarjetas blancas (`#FFFFFF`), bordes sutiles (`#E2E8F0`), tinta principal grafito oscuro (`#0F172A`, contraste `> 15:1`), texto secundario (`#475569`, contraste `> 7:1`).
    - **Oscuro:** fondo grafito profundo (`#0B1120`), tarjetas elevadas (`#111827`), bordes (`#1E293B`), texto (`#F8FAFC`), texto secundario (`#94A3B8`), manteniendo contrastes WCAG AA/AAA y `viewport.themeColor` adaptativo por media query.
  - **Acentos semánticos estrictos:**
    - Positivo / Ingreso / En línea / Acción primaria: **Esmeralda** (`#059669`, hover `#047857`, soft `#ECFDF5` / `#064E3B` en dark).
    - Alerta 80% / Modo Offline / Gasto estándar: **Ámbar** (`#D97706`, soft `#FFFBEB`, tinta `#92400E`).
    - Eliminación / Exceso >= 100%: **Rojo** (`#DC2626`, soft `#FEF2F2`, tinta `#991B1B`).
- **Tipografía y escala legible:**
  - `Plus Jakarta Sans` (o `Inter`) para UI y `tabular-nums` obligatorio en todos los montos, porcentajes y fechas para que los números alineen en columna sin "bailar" al cambiar valores.
  - Tamaño mínimo de lectura `13px` (`0.8125rem`) para metadatos y `16px` mínimo en `<input>` / `<select>` para prevenir el zoom forzado de iOS Safari al enfocar campos.
- **Layout Mobile-First:**
  - Contenedor centrado `max-w-3xl` (o `max-w-4xl`) pensado primero para `320px–390px` (una mano) y limpio en escritorio.
  - Jerarquía vertical clara:
    1. **Header compacto:** Logo + título + `ConnectionBadge` (`En línea` / `Modo Offline`) + `NotificationToggle` + `InstallPrompt`.
    2. **Bloque superior financiero:** Saldo Disponible protagonista + grid de 3 métricas (`Presupuesto`, `Ingresos`, `Egresos`) + barra visual de porcentaje consumido con marcadores visuales del 80% y 100%.
    3. **Acción inmediata de registro:** Formulario rápido visible o toggle directo (`+ Gasto` / `+ Ingreso`) optimizado para capturar Concepto, Monto, Tipo y Categoría con mínimo número de toques.
    4. **Historial de movimientos:** Filtros compactos (`Todos`, `Ingresos`, `Gastos`) + lista cronológica inversa con botones de editar y eliminar `>= 44x44px`.
- **Accesibilidad y Motion:**
  - Skip link `"Saltar al contenido"`, etiquetas `<label>` visibles en cada campo, `:focus-visible` nítido de `2px`, `aria-live="polite"` en Toasts y alertas de presupuesto, `role="alertdialog"` con trampa de foco para confirmaciones.
  - Transiciones breves (`150–220ms` según `impeccable/reference/operate.md`) y soporte `prefers-reduced-motion` que elimina desplazamientos sin anular feedback visual de foco o estado.

---

## 8. Buenas prácticas a seguir y malas prácticas a evitar

### Buenas prácticas a seguir
1. **Cálculos en centavos enteros:** operar siempre con `amountCents` (`Math.round(value * 100)`) y formatear con `Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" })`.
2. **Derivar todo en render (`useMemo` / funciones puras):** nunca duplicar `totalIngresos`, `totalEgresos` o `porcentaje` en `useState` sincronizados con `useEffect`.
3. **Acceso cliente-seguro con `useSyncExternalStore`:** encapsular `localStorage`, `navigator.onLine` y `display-mode: standalone` para cero warnings de hidratación y SSR limpio.
4. **Headers de no-caché para `sw.js` y `manifest.webmanifest`:** replicados en `next.config.ts` y `vercel.json` para evitar versiones fantasma del Service Worker.
5. **Notificación nativa siempre vía `ServiceWorkerRegistration.showNotification`:** garantiza compatibilidad real con Android Chrome PWA instalada y cumple el requerimiento literal del SW.
6. **Pre-cacheo robusto con `Promise.allSettled`:** evitar que un recurso secundario aborte toda la instalación del SW.

### Malas prácticas a evitar
1. **NO** acceder a `window`, `localStorage`, `Notification` o `navigator` durante el render inicial SSR sin guardas o `useSyncExternalStore`.
2. **NO** registrar el Service Worker en desarrollo (`npm run dev`), para evitar cachés cruzadas con Turbopack/HMR.
3. **NO** usar `new Notification()` directo esperando que funcione en Android PWA (lanza `TypeError: Illegal constructor`); delegar siempre al Service Worker.
4. **NO** usar `cacheFirst` sin versionado ni headers `must-revalidate` para `/sw.js` o páginas HTML, ya que deja atrapados a los usuarios en código viejo.
5. **NO** combinar `"any maskable"` en una sola entrada de `icons` dentro de `app/manifest.ts` ni omitir el tamaño `192x192` y `512x512`.
6. **NO** bloquear la app ni lanzar excepciones no capturadas si el usuario rechaza permisos de notificación o está en modo incógnito con `localStorage` restringido.
7. **NO** crear componentes de más de 200 líneas mezclando formulario, lista, storage y lógica de notificaciones.

---

## 9. Plan de implementación por fases (formato SDD Tasks)

### Fase 0: Definición de producto, diseño e iconos
- [x] **0.1** Crear `PRODUCT.md` y `DESIGN.md` en la raíz siguiendo las plantillas de `impeccable` en modo `Operate`.
- [x] **0.2** Definir paleta, tokens semánticos (claro/oscuro) y generar/ubicar la suite completa de iconos PNG en `public/icons/` (`72` a `512` `any`, `192` y `512` `maskable`, `apple-touch-icon.png`).
  - *Criterio de aceptación:* Todos los PNG existen, son válidos y corresponden al tamaño declarado.

### Fase 1: Base Next.js, configuración PWA y modelo de datos
- [x] **1.1** Inicializar proyecto Next.js 16 (App Router, TypeScript `strict: true`, Tailwind v4, ESLint, Vitest) conservando `tercer parcial.png` y `PROJECT_SPEC.md`.
- [x] **1.2** Configurar `next.config.ts`, `vercel.json`, `.vercelignore` y `.gitignore` replicando las cabeceras PWA y de seguridad probadas en `PWARECETASSIMPLES`.
- [x] **1.3** Implementar `lib/types.ts`, `lib/categories.ts` y `lib/format.ts`.
- [x] **1.4** Implementar lógica financiera pura en `lib/finance.ts` (totales, saldo disponible, porcentaje, nivel de alerta, umbral 80%/100%).
- [x] **1.5** Implementar store persistente versionado en `lib/storage.ts` (`gastos_pwa:state:v1`, validación defensiva, `useSyncExternalStore`, `try/catch`).
  - *Criterio de aceptación:* `npm run typecheck` y tests unitarios de `finance.test.ts` + `storage.test.ts` pasan al 100%.

### Fase 2: UI operativa, CRUD local y sistema de Toasts
- [x] **2.1** Configurar `app/globals.css` (tokens `@theme`, `:focus-visible`, `prefers-reduced-motion` respetuoso) y `app/layout.tsx` (fuentes, `Metadata`, `Viewport`, `skip-link`, cleanup dev SW).
- [x] **2.2** Implementar `components/toast-provider.tsx` (duración exacta `3000ms`, tonos esmeralda/ámbar/rojo, `aria-live="polite"`, no bloqueante, botón **Deshacer** al eliminar).
- [x] **2.3** Implementar `components/summary-metrics.tsx` y `components/budget-card.tsx` (barra visual con marcadores 80%/100% y edición inline/modal del presupuesto límite).
- [x] **2.4** Implementar `components/movement-form.tsx` (alta y edición con validación inline), `components/movement-filters.tsx`, `components/movement-item.tsx` y `components/movement-list.tsx`.
- [x] **2.5** Ensamblar `components/expense-tracker-app.tsx` y `app/page.tsx`.
  - *Criterio de aceptación:* CRUD completo funcional, totales exactos, persistencia tras recarga y Toasts verificados en los 4 eventos requeridos.

### Fase 3: Service Worker offline, conectividad, InstallPrompt y Notificaciones nativas
- [x] **3.1** Implementar `app/manifest.ts` y `app/offline/page.tsx` + `app/not-found.tsx`.
- [x] **3.2** Implementar `public/sw.js` (precache del shell `/`, `/offline`, `/manifest.webmanifest`, iconos; cache dinámico `/_next/static/*`; `networkFirst` para navegación; listeners `message` y `notificationclick` para alertas de presupuesto).
- [x] **3.3** Implementar `components/pwa-register.tsx` (registro seguro en prod, actualización controlada, limpieza automática en dev).
- [x] **3.4** Implementar `components/connection-badge.tsx` (reactivo `En línea` / `Modo Offline`) e `InstallPrompt` (`components/install-prompt.tsx`) con `beforeinstallprompt`, `standalone` e iOS guide.
- [x] **3.5** Implementar `lib/notifications.ts` y `components/notification-toggle.tsx` integrados en `expense-tracker-app.tsx` para solicitud segura de permiso, disparo vía Service Worker al alcanzar `>= 80%` y deduplicación de umbral (`tests/notifications.test.ts`).
  - *Criterio de aceptación:* En `npm run build && npm run start`, la app instala, opera offline sin consola con errores y dispara la notificación nativa desde el SW al cruzar el 80%.

### Fase 4: Pruebas, auditoría de calidad y pulido
- [x] **4.1** Ejecutar suite Vitest + `tsc --noEmit` + `eslint` + `npm run build`.
- [x] **4.2** Pasar auditoría `impeccable audit` (accesibilidad, contraste, touch targets `>= 44px`, overflow en `320px`/`390px`) y `harden` (textos largos, montos extremos, permisos denegados).
- [x] **4.3** Ejecutar Lighthouse sobre build de producción (`npm run start`) verificando categorías PWA/Instalabilidad, Performance, Accessibility y Best Practices.

### Fase 5: Despliegue y verificación final
- [x] **5.0 (Plus UX, Analítica y Animaciones):** Incorporar arquitectura multisección (`AppShell` con 4 interfaces: `Resumen`, `Registrar` + simulador en vivo `MovementImpactPreview`, `Movimientos` con filtros completos + ordenamiento, y `Presupuesto y Datos` con `NotificationsPanel`, exportación CSV/JSON, `ConfirmDialog` para vaciar historial / sobrescribir al importar / restablecer todo, guía interactiva `QuickGuidePanel`, y desglose por categoría). Verificado con `impeccable motion-capture` (`disposition: ship`) y 20 pruebas Vitest aprobadas.
- [x] **5.1** Publicar código en GitHub (`Pollo28-24/gestion-de-gastos-pwa`), conectar y desplegar en **Vercel** (`https://gestion-de-gastos-pwa.vercel.app`) y en **Railway** (`https://gestion-de-gastos-pwa-production.up.railway.app`) bajo HTTPS activo verificando `200 OK` en `/`, `/manifest.webmanifest`, `/sw.js`, `/offline` y los 11 íconos PWA.
- [x] **5.2** Ejecutar el guion completo de evaluación (sección 11) sobre el build de producción (`next start` local + Chrome CDP offline + servidor apagado + verificación HTTPS en Vercel/Railway).

---

## 10. Plan de pruebas y validación

### 10.1 Pruebas unitarias automatizadas (Vitest)
- `tests/finance.test.ts`:
  - Suma exacta en centavos (sin errores `0.1 + 0.2`).
  - Cálculo de `consumedPercentage`, `availableBalanceCents` y transición de `alertLevel` (`< 80%`, `80%`, `99.9%`, `100%`, `> 100%`).
  - Caso borde: presupuesto `0` o montos máximos.
- `tests/storage.test.ts`:
  - Lectura de estado inicial por defecto (`$2,000.00 MXN`).
  - Persistencia tras escritura/lectura, manejo de JSON corrupto, esquema inválido o fallo de `localStorage.setItem`.
- `tests/notifications.test.ts`:
  - Evaluación del umbral 80%: dispara cuando pasa `< 80%` → `>= 80%`.
  - No duplica notificación al registrar otro gasto estando ya en `85%`.
  - Re-arma correctamente si se elimina un gasto (baja a `70%`) y luego se registra otro que vuelve a cruzar `80%`.

### 10.2 Validación en DevTools (build de producción `npm run build && npm run start`)
1. **Application → Manifest:** verificar nombre, `start_url: "/"`, `display: "standalone"`, `theme_color` y vista previa de iconos `any` y `maskable` sin advertencias.
2. **Application → Service Workers:** confirmar estado `activated and is running` para `/sw.js`, probar `Update` y verificar en **Cache Storage** las entradas de `gastos-static-*` y `gastos-pages-*`.
3. **Network → Offline:** recargar la app con la casilla **Offline** marcada; verificar que carga completa, `ConnectionBadge` cambia instantáneamente a **"Modo Offline"** y todos los movimientos en **Local Storage** (`gastos_pwa:state:v1`) siguen visibles y editables.
4. **Application / Site Settings → Notifications:** probar los 3 estados: `default`, `granted` (ver notificación real del SO) y `denied` (confirmar que la app sigue funcional y muestra aviso claro).

### 10.3 Lighthouse y dispositivo móvil / emulador
- Ejecutar **Chrome Lighthouse** (Navigation, Mobile) sobre producción y verificar:
  - Instalabilidad PWA válida (Manifest + SW controlando página + respuesta `200` offline).
  - Accessibility `>= 95`, Best Practices `>= 95`, Performance `>= 90`.
- Instalar en dispositivo Android (Chrome) o emulador Android AVD:
  - Verificar icono en pantalla de inicio, apertura sin barra de navegador (`standalone`), activación de **Modo Avión**, registro de movimientos, reinicio de la app y recepción de notificación nativa en la bandeja del sistema.

---

## 11. Guion del entregable de evaluación (paso a paso para la demo)

Este guion cubre exactamente los puntos de la sección **5. Entregables de la Evaluación** del enunciado:

1. **Preparación inicial (con conexión):**
   - Abrir la URL HTTPS desplegada en Vercel desde el dispositivo móvil (o emulador/DevTools).
   - Mostrar el indicador **"En línea"** activo en la cabecera.
   - Pulsar **"Activar alertas de presupuesto"** y conceder el permiso de notificaciones nativas (mostrar que cambia a **"Alertas activas"**).
   - Verificar o configurar el presupuesto límite en **`$2,000.00 MXN`** (aparece Toast verde/esmeralda que se cierra automáticamente a los 3 segundos).
   - Pulsar el botón **"Instalar app"** (`InstallPrompt`) y completar la instalación en pantalla de inicio.

2. **Demo 1 y 4 — App instalada funcionando en Modo Avión + Registro offline:**
   - Activar el **Modo Avión** en el dispositivo (o marcar `Offline` en DevTools).
   - Abrir la PWA **desde el ícono instalado** en la pantalla de inicio (sin barra de navegador).
   - Mostrar que la app abre al instante y que el indicador cambia automáticamente a **"Modo Offline"**.
   - Registrar un **Ingreso** (ej. *"Beca semanal"*, `$500.00`, categoría *Beca*) → observar actualización de totales y **Toast verde/esmeralda** que desaparece a los **3 segundos**.
   - Registrar un **Gasto** (ej. *"Transporte y copias"*, `$450.00`, categoría *Transporte*) → observar actualización inmediata de Saldo Disponible, Total Egresos y barra visual.

3. **Demo 2 — Verificación de Toasts y colores:**
   - Al registrar el gasto, señalar el **Toast ámbar/rojo** flotante no bloqueante y cronometrar que desaparece automáticamente a los **3 segundos** sin interrumpir la interacción.
   - (Opcional) Eliminar un movimiento de prueba para demostrar el Toast rojo de eliminación y la actualización de cifras.

4. **Demo 3 — Provocar notificación nativa vía Service Worker al alcanzar/superar el 80%:**
   - Estando aún **sin conexión** (o en la app instalada), registrar un gasto que lleve el consumo al 80% o más del límite (ej. con `$450.00` acumulados sobre `$2,000.00`, registrar *"Materiales escolares"* por **`$1,200.00`** → Total egresos `$1,650.00` = **`82.5%`**).
   - Mostrar cómo la barra de progreso cambia a estado de advertencia (`>= 80%`) y **aparece la notificación nativa del sistema operativo** disparada por el **Service Worker** (*"¡Alerta de presupuesto! Llevas el 82.5%..."*).
   - (Opcional) Registrar otro gasto adicional que supere el `100%` (ej. `$400.00` → `$2,050.00` = `102.5%`) para demostrar la transición a estado excedido y alerta de límite superado.

5. **Demo final de persistencia:**
   - Cerrar por completo la PWA instalada (manteniendo el **Modo Avión** activo), volver a abrirla desde el ícono y comprobar que el presupuesto, todos los movimientos y los totales calculados siguen **100% intactos**.

---

## 12. Guía de despliegue en Vercel y checklist post-despliegue

### Configuración previa en el repositorio
1. **`vercel.json`:**
   - `"framework": "nextjs"`
   - Headers para `/sw.js`: `Cache-Control: public, max-age=0, must-revalidate` y `Service-Worker-Allowed: /`.
   - Headers para `/manifest.webmanifest`: `Cache-Control: public, max-age=0, must-revalidate` y `Content-Type: application/manifest+json; charset=utf-8`.
   - Headers globales de seguridad (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`).
2. **`.vercelignore`:** excluir `tercer parcial.png` (o archivos de diseño/referencia pesados si no se necesitan en build).
3. **Variables de entorno:** no requiere secretos ni variables obligatorias para operar offline. Se recomienda usar `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` para `metadataBase` automático en `app/layout.tsx` (como en `PWARECETASSIMPLES`).

### Pasos de despliegue
- **Opción A — Integración Git (recomendada):**
  1. Inicializar Git en el proyecto, crear commits convencionales y subir a GitHub.
  2. Importar el repositorio en [vercel.com/new](https://vercel.com/new) (detecta Next.js automáticamente).
  3. Mantener Build Command (`next build`), Install Command (`npm install`) y Output Directory por defecto; ejecutar **Deploy**.
- **Opción B — Desde Vercel CLI:**
  1. Instalar o invocar Vercel CLI (`npm i -g vercel` o `npx vercel`, ya que actualmente no está instalado globalmente en el equipo).
  2. Ejecutar `vercel login`, `vercel link` y `vercel --prod`.

### Checklist de verificación post-despliegue
- [ ] El dominio `https://*.vercel.app` responde con certificado SSL válido (candado HTTPS activo).
- [ ] `GET /manifest.webmanifest` responde `200` con `Content-Type: application/manifest+json`.
- [ ] `GET /sw.js` responde `200` con `Cache-Control: public, max-age=0, must-revalidate` y `Service-Worker-Allowed: /`.
- [ ] Todos los iconos en `/icons/*` responden `200` sin 404 en Network.
- [ ] En navegador móvil o DevTools, Lighthouse confirma instalabilidad PWA sin errores de consola.
- [ ] Al activar Modo Avión tras la primera carga, la app sigue abriendo y ejecutando CRUD completo.

---

## 13. Riesgos y puntos a confirmar contigo

### Riesgos técnicos identificados
1. **iOS Safari y `Notification API` / `beforeinstallprompt`:** Apple no dispara `beforeinstallprompt` y solo expone la Web `Notification API` cuando la PWA **ya está instalada en la pantalla de inicio** (iOS 16.4+). *Mitigación:* el botón `InstallPrompt` detecta iOS Safari y muestra guía visual de instalación; `NotificationToggle` detecta si el API no está disponible en la pestaña actual y explica sin bloquear que la app funciona igual o requiere instalarse primero en iOS.
2. **Notificación en Android Chrome:** en Android, `new Notification()` en la página principal lanza error; es obligatorio usar `ServiceWorkerRegistration.showNotification()`. *Mitigación:* toda notificación nativa se canaliza exclusivamente a través del registro del Service Worker.
3. **Caché obsoleta durante pruebas repetidas:** si el navegador conserva un SW viejo tras re-desplegar, podría servir HTML anterior. *Mitigación:* headers `must-revalidate` en `/sw.js`, versionado estricto `CACHE_VERSION`, `skipWaiting()` + `clients.claim()` y recarga controlada ante `controllerchange`.
4. **Precisión en la definición financiera del Saldo Disponible:** si existen ingresos y presupuesto límite simultáneamente, la fórmula elegida afecta directamente el KPI principal.

### Decisiones confirmadas (2026-12-02)

1. **Fórmula de "Saldo Disponible":** **Opción A aprobada** — `Saldo Disponible = Presupuesto límite + Total Ingresos - Total Egresos`. La barra de consumo y el umbral del `80%` / `100%` se calculan siempre con `Total Egresos / Presupuesto límite`.
2. **Tema visual:** **Claro y oscuro automático** según `prefers-color-scheme` del sistema, **sin selector manual**.
3. **`InstallPrompt` sin `beforeinstallprompt`:** Cuando la app no está instalada (`standalone`) y el navegador aún no dispara `beforeinstallprompt`, se muestra un **botón discreto con instrucciones manuales** (incluida la guía específica de Safari iOS).
4. **Identidad y suite de íconos:** `name: "Gestión de Gastos"`, `short_name: "MisGastos"`. Suite completa de íconos PNG generada en `public/icons/` (incluidos `maskable` y `apple-touch-icon.png`).
5. **Eliminación de movimientos:** **Eliminación directa** sin modal previo, disparando **Toast rojo con botón "Deshacer"** durante **3000 ms exactos**.
6. **Criterio obligatorio de cierre por fase:** Antes de dar por terminada cada fase de código, ejecutar `typecheck`, `lint`, `tests` y `build`, y al final validar el flujo completo de la sección 11 sobre el build de producción.
