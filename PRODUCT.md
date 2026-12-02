# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4 (`@theme`), Vitest, despliegue en Vercel con HTTPS.

## Users

Estudiantes y personas cotidianas que necesitan registrar gastos diarios (transporte, alimentos, copias, materiales escolares) e ingresos en movilidad, sin cuentas, sin inicio de sesión y sin depender de conexión a internet.

## Product Purpose

Cartera digital personal instalable como PWA que funciona 100% offline sobre `localStorage`, calcula en tiempo real saldo disponible, ingresos, egresos y consumo presupuestal, brinda retroalimentación inmediata vía Toasts de 3 segundos y dispara alertas nativas mediante Service Worker al alcanzar o superar el 80% del presupuesto límite.

## Positioning

Control financiero personal instantáneo y privado en el dispositivo: cero registros bancarios, cero fricción de autenticación, operación intacta en modo avión y alertas proactivas antes de agotar el presupuesto.

## Operating Context

- Uso rápido con una sola mano en móvil (320px–390px) y escritorio bajo luz diurna o nocturna (tema claro/oscuro automático según `prefers-color-scheme`).
- Persistencia 100% local en `localStorage` (`gastos_pwa:state:v1`) con montos almacenados en centavos enteros para precisión exacta en MXN.
- Fórmula de Saldo Disponible confirmada: `Presupuesto límite + Total Ingresos - Total Egresos`.
- Barra de consumo y umbrales de alerta (`80%` y `100%`) calculados sobre `Total Egresos / Presupuesto límite`.
- Eliminación directa de movimientos con Toast rojo y acción de `Deshacer` durante `3000 ms`.
- Botón `InstallPrompt` visible cuando la app no está en `display-mode: standalone`: usa `beforeinstallprompt` si el navegador lo emite o muestra instrucciones manuales (incluida guía para Safari iOS) en caso contrario.

## Capabilities and Constraints

- CRUD local completo de movimientos (`Concepto`, `Monto`, `Tipo: Ingreso | Gasto`, `Categoría`) y configuración de presupuesto límite (inicial `$2,000.00 MXN`).
- Toasts flotantes no bloqueantes (`aria-live="polite"`, desaparición automática exacta a `3000 ms`, esmeralda para acciones positivas y ámbar/rojo para gastos o eliminaciones).
- Notificaciones nativas vía `Notification API` + `ServiceWorkerRegistration.showNotification` disparadas desde el Service Worker al alcanzar `>= 80%` y `>= 100%`, con deduplicación por umbral y degradación sin bloqueos si el permiso es denegado.
- Manifiesto PWA completo con iconos PNG `any` (`72x72` a `512x512`), `maskable` (`192x192`, `512x512`) y `apple-touch-icon.png` (`180x180`).
- Indicador de conectividad reactivo (`En línea` / `Modo Offline`).

## Brand Commitments

- Nombre completo: **Gestión de Gastos**
- Nombre corto (`short_name`): **MisGastos**
- Identidad visual propia basada en cartera geométrica minimalista en grafito (`#0F172A`) y esmeralda (`#059669` / `#10B981`), sin tonos violeta ni lavanda.

## Evidence on Hand

- Requerimientos completos validados en [`tercer parcial.png`](./tercer%20parcial.png).
- Especificación técnica aprobada en [`PROJECT_SPEC.md`](./PROJECT_SPEC.md).
- Suite de 11 iconos PNG propios generados en `public/icons/`.

## Product Principles

1. **Velocidad operativa primero:** registrar un gasto diario debe tomar menos de 5 segundos sin modales innecesarios ni pantallas intermedias.
2. **Offline por diseño:** toda la operación financiera vive en la ruta raíz `/` sobre datos locales para garantizar continuidad total en modo avión.
3. **Retroalimentación inmediata y legible:** cada acción produce confirmación visual instantánea (Toast 3s) y las cifras usan `tabular-nums` con contraste WCAG AA/AAA.
4. **Resiliencia ante permisos y fallos:** denegar notificaciones o cambiar de navegador jamás bloquea el uso financiero de la cartera.

## Accessibility & Inclusion

- Contraste mínimo WCAG AA (`>= 4.5:1` texto normal, `>= 3:1` texto grande y controles), objetivos táctiles `>= 44px`, inputs `>= 16px` para evitar auto-zoom en iOS, `skip-link`, `:focus-visible`, `aria-live="polite"` en Toasts y badge de red, y soporte respetuoso de `prefers-reduced-motion`.
