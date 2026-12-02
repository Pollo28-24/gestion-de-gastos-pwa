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

- **UI / Display Font:** `Plus Jakarta Sans` (`next/font/google`, pesos `500`, `600`, `700`) — legibilidad limpia en números y etiquetas operativas.
- **Mono / Cifras auxiliares:** `tabular-nums` en montos, porcentajes y fechas.
- **Escala fija:**
  - Saldo protagonista: `1.875rem`–`2.25rem` (`700`, `tracking-tight`, `tabular-nums`)
  - Títulos de sección (`h2`): `1.0625rem` (`700`)
  - Cuerpo e inputs: `1rem` (`16px` mínimo en `<input>` / `<select>` para prevenir zoom forzado en iOS Safari)
  - Etiquetas / metadatos: `0.8125rem` (`13px` piso mínimo legible)

## Layout & Touch Ergonomics

- Contenedor centrado `max-w-3xl` (`768px`) con padding `px-4 sm:px-6`.
- Todos los botones, enlaces, chips y acciones de fila mantienen altura táctil mínima `min-h-11` (`44px`).
- Flujo vertical de lectura:
  1. Cabecera fija (`ConnectionBadge`, `NotificationToggle`, `InstallPrompt`).
  2. Resumen financiero (`Saldo Disponible` + `Presupuesto`, `Ingresos`, `Egresos` + barra de consumo con marcadores `80%` y `100%`).
  3. Captura rápida de movimiento (crear o editar inline sin cambiar de página).
  4. Historial de movimientos con filtros y edición/eliminación directa.

## Feedback & Motion

- **Toasts (`3000 ms` exactos):** esquina inferior derecha en escritorio (`sm:bottom-6 sm:right-6`) y ancho completo inferior en móvil, `aria-live="polite"`, `pointer-events-none` en contenedor, `pointer-events-auto` en tarjeta, botón **Deshacer** cuando se elimina un movimiento y pausa al hover/focus.
- **Transiciones:** `150ms–200ms` para feedback de estado; bajo `prefers-reduced-motion: reduce`, se eliminan desplazamientos manteniendo cambios de color, foco y visibilidad intactos.
