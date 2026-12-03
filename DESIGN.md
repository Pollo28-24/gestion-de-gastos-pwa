---
name: Gestión de Gastos — MisGastos
description: Sistema visual en modo Operate (claro y oscuro automático según prefers-color-scheme) para registrar movimientos financieros offline con claridad inmediata.
---

# Design System: Gestión de Gastos (`MisGastos`)

## Overview

**Modo Impeccable:** `Operate` — la interfaz desaparece detrás de la tarea diaria de registrar ingresos/gastos y vigilar el consumo del presupuesto con un vistazo.

**Principios visuales:**
- Superficies planas delimitadas por bordes `1px` y contraste tonal limpio, sin sombras pesadas ni ornamentos.
- Tema **claro y oscuro automático** mediante tokens CSS adaptativos a `prefers-color-scheme` (sin selector manual).
- Cero tonos violeta o lavanda en toda la aplicación.
- Cifras financieras siempre en `font-variant-numeric: tabular-nums` para alineación estable.

## Color Tokens

### Light (`@media (prefers-color-scheme: light)` / default)
- `--color-canvas`: `#F8FAFC` (lienzo principal)
- `--color-surface`: `#FFFFFF` (tarjetas, cabecera, formulario)
- `--color-panel`: `#F1F5F9` (superficie secundaria / filtros / estados vacíos)
- `--color-line`: `#E2E8F0` (bordes 1px)
- `--color-line-strong`: `#CBD5E1` (bordes de inputs y controles)
- `--color-text`: `#0F172A` (texto principal, contraste `> 15:1`)
- `--color-muted`: `#475569` (metadatos y subtítulos, contraste `> 7:1`)

### Dark (`@media (prefers-color-scheme: dark)`)
- `--color-canvas`: `#090F1A` (lienzo oscuro grafito)
- `--color-surface`: `#111827` (tarjetas, cabecera, formulario)
- `--color-panel`: `#1E293B` (superficie secundaria / controles)
- `--color-line`: `#1F2937` (bordes 1px)
- `--color-line-strong`: `#334155` (bordes de inputs y hover)
- `--color-text`: `#F8FAFC` (texto principal)
- `--color-muted`: `#94A3B8` (metadatos y subtítulos)

### Semantic Accents (Light / Dark)
- **Esmeralda (Positivo / Ingreso / Presupuesto / En línea / Acción primaria):**
  - `--color-emerald`: `#059669` / dark `#10B981`
  - `--color-emerald-hover`: `#047857` / dark `#059669`
  - `--color-emerald-soft`: `#ECFDF5` / dark `#064E3B`
  - `--color-emerald-ink`: `#065F46` / dark `#A7F3D0`
  - Botón CTA (`--color-btn-emerald` / `--color-btn-emerald-fg`): `#047857` con `#FFFFFF` (`5.48:1`) en claro; `#10B981` con `#090F1A` (`8.7:1`) en oscuro
- **Ámbar (Gasto / Advertencia >= 80% / Modo Offline):**
  - `--color-amber`: `#D97706` / dark `#F59E0B`
  - `--color-amber-soft`: `#FFFBEB` / dark `#451A03`
  - `--color-amber-ink`: `#92400E` / dark `#FDE68A`
  - Botón CTA (`--color-btn-amber` / `--color-btn-amber-fg`): `#B45309` con `#FFFFFF` (`5.02:1`) en claro; `#F59E0B` con `#090F1A` (`9.6:1`) en oscuro
- **Rojo (Eliminación / Exceso >= 100% / Error):**
  - `--color-danger`: `#DC2626` / dark `#EF4444`
  - `--color-danger-soft`: `#FEF2F2` / dark `#450A0A`
  - `--color-danger-ink`: `#991B1B` / dark `#FECACA`

## Typography

- **UI / Display Font:** `Plus Jakarta Sans` (`@fontsource-variable/plus-jakarta-sans` WOFF2 local vía `next/font/local`, pesos `400–800`) — render 100% offline sin depender de descargas externas en build o runtime.
- **Mono / Cifras auxiliares:** `tabular-nums` en montos, porcentajes y fechas.
- **Escala fija:**
  - Saldo protagonista: `1.875rem`–`2.25rem` (`700`, `tracking-tight`, `tabular-nums`)
  - Títulos de sección (`h2`): `1.0625rem` (`700`)
  - Cuerpo e inputs: `1rem` (`16px` mínimo en `<input>` / `<select>` para prevenir zoom forzado en iOS Safari)
  - Etiquetas / metadatos: `0.8125rem` (`13px` piso mínimo legible)

## Layout & Touch Ergonomics

- Contenedor centrado `max-w-3xl` (`768px`) con padding `px-4 sm:px-6`.
- Todos los botones, enlaces, chips rápidos y acciones de fila mantienen tamaño táctil mínimo `44×44px` (`min-h-11`, `min-w-11`).
- Flujo vertical de lectura:
  1. Cabecera fija (`ConnectionBadge`, `NotificationToggle`, `InstallPrompt`).
  2. Título + guía interactiva (`QuickGuideToggle` / `QuickGuidePanel` flotante anclado sin CLS) y resumen financiero (`Saldo Disponible` + `Presupuesto`, `Ingresos`, `Egresos`).
  3. Presupuesto límite (barra GPU `scaleX` con marcadores `80%` y `100%`) + desglose interactivo de gastos por categoría (`CategoryBreakdown`).
  4. Captura rápida de movimiento (`MovementForm` con chips de monto rápido `$50/$100/$200/$500`, crear o editar inline).
  5. Historial de movimientos con filtros por tipo, categoría y búsqueda + bloque offline de exportación/respaldo CSV y JSON (`DataTools`).

## Feedback & Motion

- **Modo Operate / Tesis de movimiento:** cada transición confirma acción, jerarquía o estado en `110ms–320ms` usando únicamente propiedades compuestas en GPU (`transform`, `opacity`, `clip-path`, `color`, `background-color`, `border-color`), sin animar geometrías de flujo (`width`, `height`, `top`, `left`) ni generar desplazamiento de layout.
- **Momento focal:** las barras de progreso (`BudgetCard` y `CategoryBreakdown`) animan mediante `transform: scaleX(...)` con `origin-left` en `320ms cubic-bezier(0.16, 1, 0.3, 1)`, mientras paneles flotantes (`QuickGuidePanel`, `InstallPrompt`) usan revelación por cortina sólida `.motion-curtain-in` (`clip-path: inset(...)` + `translateY(-4px)` en `210ms`) para evitar sangrado visual sobre cifras subyacentes.
- **Continuidad de lista sin replay:** únicamente elementos recién creados o restaurados animan con `.motion-item-in` (`220ms cubic-bezier(0.16, 1, 0.3, 1)`).
- **Hover seguro y micro-interacción:** el área interactiva nunca huye bajo el puntero (`.motion-glyph-parent:hover .motion-glyph-child` solo desplaza el icono interno bajo `@media (hover: hover) and (pointer: fine)`), y `.motion-press` responde con `scale(0.985)` en `110ms`.
- **Toasts (`3000 ms` exactos):** esquina inferior derecha en escritorio (`sm:bottom-6 sm:right-6`) y ancho completo inferior en móvil (`200ms` entrada / `160ms` salida), `aria-live="polite"`, botón **Deshacer** al eliminar movimiento o vaciar historial, y pausa al hover/focus.
- **`prefers-reduced-motion: reduce`:** elimina desplazamientos espaciales (`translateY`, `scale`) y desactiva la cortina espacial `.motion-curtain-in` (aparición opaca inmediata para evitar transparencias sobre cifras subyacentes), conservando transiciones de color/opacidad en controles y notificaciones (`120ms–150ms`) para confirmar el estado.
