"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { BudgetCard } from "@/components/budget-card";
import { CategoryBreakdown } from "@/components/category-breakdown";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ConnectionBadge } from "@/components/connection-badge";
import { DataTools } from "@/components/data-tools";
import { InstallPrompt } from "@/components/install-prompt";
import { MovementFilters } from "@/components/movement-filters";
import { MovementForm } from "@/components/movement-form";
import { MovementImpactPreview } from "@/components/movement-impact-preview";
import { MovementList } from "@/components/movement-list";
import {
  NotificationToggle,
  notifyPermissionStatusChange,
  useNotificationPermission,
} from "@/components/notification-toggle";
import { NotificationsPanel } from "@/components/notifications-panel";
import { QuickGuidePanel, QuickGuideToggle } from "@/components/quick-guide";
import { SummaryInsights } from "@/components/summary-insights";
import { SummaryMetrics } from "@/components/summary-metrics";
import { DEFAULT_TOAST_DURATION_MS, useToast } from "@/components/toast-provider";
import {
  createSampleMovements,
  parseImportedBackupJson,
  serializeMovementsToCsv,
  serializeStateToJson,
} from "@/lib/backup";
import { getCategoryById, isCategoryMatchingType } from "@/lib/categories";
import {
  addMovementToState,
  calculateCategoryBreakdown,
  calculateFinanceSummary,
  calculatePeriodInsights,
  evaluateThresholdNotification,
  projectMovementImpact,
  removeMovementFromState,
  replaceMovementsInState,
  restoreMovementInState,
  sortMovements,
  updateBudgetLimitInState,
  updateMovementInState,
} from "@/lib/finance";
import { formatCurrency } from "@/lib/format";
import {
  dispatchBudgetAlertViaServiceWorker,
  dispatchTestAlertViaServiceWorker,
  getNotificationPermissionStatus,
  isNotificationSupported,
  requestBudgetPermission,
} from "@/lib/notifications";
import {
  DEFAULT_APP_STATE,
  DEFAULT_BUDGET_LIMIT_CENTS,
  generateMovementId,
  getServerStorageSnapshot,
  getStorageSnapshot,
  subscribeStorage,
  writeStorageState,
} from "@/lib/storage";
import type {
  AppSection,
  FinanceSummary,
  Movement,
  MovementDraft,
  MovementFilterCategory,
  MovementFilterType,
  MovementSortOrder,
  MovementType,
  PersistedAppState,
} from "@/lib/types";

type ConfirmActionState =
  | { kind: "clear-history"; count: number }
  | { kind: "reset-app"; count: number }
  | {
      kind: "import-overwrite";
      nextState: PersistedAppState;
      importedMovements: number;
      currentCount: number;
    };

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExpenseTrackerApp() {
  const state = useSyncExternalStore(
    subscribeStorage,
    getStorageSnapshot,
    getServerStorageSnapshot,
  );
  const { showToast } = useToast();
  const { permission } = useNotificationPermission();

  const [activeSection, setActiveSection] = useState<AppSection>("resumen");
  const [showGuide, setShowGuide] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [recentMovementId, setRecentMovementId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<MovementFilterType>("all");
  const [filterCategory, setFilterCategory] = useState<MovementFilterCategory>("all");
  const [sortOrder, setSortOrder] = useState<MovementSortOrder>("recent");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmState, setConfirmState] = useState<ConfirmActionState | null>(null);
  const [draftPreview, setDraftPreview] = useState<{
    type: MovementType;
    amountCents: number | null;
  }>({ type: "expense", amountCents: null });

  const recentTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (recentTimerRef.current) clearTimeout(recentTimerRef.current);
    };
  }, []);

  const navigateToSection = useCallback((section: AppSection) => {
    setActiveSection(section);
    setShowGuide(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const markRecentMovement = useCallback((id: string) => {
    if (recentTimerRef.current) clearTimeout(recentTimerRef.current);
    setRecentMovementId(id);
    recentTimerRef.current = setTimeout(() => {
      setRecentMovementId((current) => (current === id ? null : current));
    }, 450);
  }, []);

  const summary = useMemo(
    () => calculateFinanceSummary(state.movements, state.budget.limitCents),
    [state.movements, state.budget.limitCents],
  );

  const insights = useMemo(
    () => calculatePeriodInsights(state.movements, state.budget.limitCents),
    [state.movements, state.budget.limitCents],
  );

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(state.movements, state.budget.limitCents),
    [state.movements, state.budget.limitCents],
  );

  const editingMovement = useMemo(
    () => state.movements.find((item) => item.id === editingId) ?? null,
    [state.movements, editingId],
  );

  const impactProjection = useMemo(
    () =>
      projectMovementImpact(
        state.movements,
        state.budget.limitCents,
        editingMovement && draftPreview.amountCents === null
          ? editingMovement.type
          : draftPreview.type,
        draftPreview.amountCents ?? 0,
        editingMovement?.id ?? null,
      ),
    [state.movements, state.budget.limitCents, draftPreview, editingMovement],
  );

  const counts = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const item of state.movements) {
      if (item.type === "income") income += 1;
      else expense += 1;
    }
    return {
      all: state.movements.length,
      income,
      expense,
    };
  }, [state.movements]);

  const filteredMovements = useMemo(() => {
    const query = normalizeSearch(searchQuery);
    const filtered = state.movements.filter((item) => {
      if (filterType !== "all" && item.type !== filterType) return false;
      if (filterCategory !== "all" && item.category !== filterCategory) return false;
      if (!query) return true;
      const categoryLabel = getCategoryById(item.category).label;
      return normalizeSearch(`${item.concept} ${categoryLabel}`).includes(query);
    });
    return sortMovements(filtered, sortOrder);
  }, [state.movements, filterType, filterCategory, sortOrder, searchQuery]);

  const filteredNetCents = useMemo(() => {
    let net = 0;
    for (const item of filteredMovements) {
      net += item.type === "income" ? item.amountCents : -item.amountCents;
    }
    return net;
  }, [filteredMovements]);

  const persistAndEvaluateAlerts = useCallback(
    (candidateState: PersistedAppState): FinanceSummary => {
      const nextSummary = calculateFinanceSummary(
        candidateState.movements,
        candidateState.budget.limitCents,
      );

      const canNotify =
        candidateState.notifications.enabled &&
        getNotificationPermissionStatus() === "granted";

      if (!canNotify) {
        writeStorageState(candidateState);
        return nextSummary;
      }

      const evaluation = evaluateThresholdNotification(
        candidateState.notifications.lastNotifiedThreshold,
        nextSummary,
      );

      const stateWithThreshold: PersistedAppState = {
        ...candidateState,
        notifications: {
          ...candidateState.notifications,
          lastNotifiedThreshold: evaluation.nextNotifiedThreshold,
        },
      };

      writeStorageState(stateWithThreshold);

      if (evaluation.shouldNotify && evaluation.triggeredThreshold !== null) {
        void dispatchBudgetAlertViaServiceWorker(
          evaluation.triggeredThreshold,
          nextSummary,
        );
      }

      return nextSummary;
    },
    [],
  );

  const handleSaveMovement = useCallback(
    (draft: MovementDraft, targetId: string | null) => {
      const current = getStorageSnapshot();
      const nowIso = new Date().toISOString();
      const nextId = targetId ?? generateMovementId();

      const nextState = targetId
        ? updateMovementInState(current, targetId, draft, nowIso)
        : addMovementToState(current, draft, nextId, nowIso);

      const nextSummary = persistAndEvaluateAlerts(nextState);
      markRecentMovement(nextId);

      if (targetId) {
        setEditingId(null);
        setDraftPreview({ type: "expense", amountCents: null });
        navigateToSection("movimientos");
      } else {
        setDraftPreview({ type: draft.type, amountCents: null });
      }

      if (draft.type === "income") {
        showToast({
          tone: "success",
          durationMs: DEFAULT_TOAST_DURATION_MS,
          title: targetId ? "Ingreso actualizado" : "Ingreso registrado",
          description: `${draft.concept} · +${formatCurrency(draft.amountCents)}`,
        });
      } else {
        const exceeded = nextSummary.alertLevel === "exceeded";
        showToast({
          tone: exceeded ? "danger" : "warning",
          durationMs: DEFAULT_TOAST_DURATION_MS,
          title: targetId
            ? "Gasto actualizado"
            : exceeded
              ? "Gasto registrado · Límite superado"
              : "Gasto registrado",
          description: `${draft.concept} · −${formatCurrency(draft.amountCents)}`,
        });
      }
    },
    [markRecentMovement, navigateToSection, persistAndEvaluateAlerts, showToast],
  );

  const handleDeleteMovement = useCallback(
    (id: string) => {
      const current = getStorageSnapshot();
      const { nextState, removed, index } = removeMovementFromState(current, id);
      if (!removed) return;

      persistAndEvaluateAlerts(nextState);
      if (editingId === id) {
        setEditingId(null);
      }

      showToast({
        tone: "danger",
        icon: "trash",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: `delete:${removed.id}`,
        title: "Movimiento eliminado",
        description: `${removed.concept} · ${formatCurrency(removed.amountCents)}`,
        action: {
          label: "Deshacer",
          onClick: () => {
            const latest = getStorageSnapshot();
            const restored = restoreMovementInState(latest, removed, index);
            persistAndEvaluateAlerts(restored);
            markRecentMovement(removed.id);
            showToast({
              tone: "success",
              durationMs: DEFAULT_TOAST_DURATION_MS,
              dedupeKey: `delete:${removed.id}`,
              title: "Movimiento restaurado",
              description: removed.concept,
            });
          },
        },
      });
    },
    [editingId, markRecentMovement, persistAndEvaluateAlerts, showToast],
  );

  const handleUpdateBudget = useCallback(
    (limitCents: number) => {
      const current = getStorageSnapshot();
      const nextState = updateBudgetLimitInState(current, limitCents);
      persistAndEvaluateAlerts(nextState);

      showToast({
        tone: "success",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: "budget:update",
        title: "Presupuesto actualizado",
        description: `Nuevo límite: ${formatCurrency(limitCents)}`,
      });
    },
    [persistAndEvaluateAlerts, showToast],
  );

  const handleActivateAlerts = useCallback(async () => {
    if (!isNotificationSupported()) {
      showToast({
        tone: "warning",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: "alerts:toggle",
        title: "Notificaciones no disponibles",
        description:
          "Tu navegador no soporta Notification API en esta vista; la app sigue funcionando normal.",
      });
      return;
    }

    let nextPermission = getNotificationPermissionStatus();
    if (nextPermission === "default") {
      nextPermission = await requestBudgetPermission();
      notifyPermissionStatusChange();
    }

    const current = getStorageSnapshot();

    if (nextPermission === "denied") {
      writeStorageState({
        ...current,
        notifications: { enabled: false, lastNotifiedThreshold: null },
      });
      showToast({
        tone: "warning",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: "alerts:toggle",
        title: "Permiso de notificaciones denegado",
        description: "Puedes habilitarlas en la configuración del navegador; la app sigue activa.",
      });
      return;
    }

    if (nextPermission !== "granted") {
      showToast({
        tone: "warning",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: "alerts:toggle",
        title: "Permiso pendiente",
        description: "Autoriza las notificaciones para recibir alertas al llegar al 80%.",
      });
      return;
    }

    const nextEnabled = !current.notifications.enabled;
    if (nextEnabled) {
      persistAndEvaluateAlerts({
        ...current,
        notifications: {
          enabled: true,
          lastNotifiedThreshold: null,
        },
      });
      showToast({
        tone: "success",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: "alerts:toggle",
        title: "Alertas de presupuesto activadas",
        description: "El Service Worker te avisará al alcanzar el 80% y 100%.",
      });
    } else {
      writeStorageState({
        ...current,
        notifications: {
          enabled: false,
          lastNotifiedThreshold: null,
        },
      });
      showToast({
        tone: "warning",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: "alerts:toggle",
        title: "Alertas de presupuesto pausadas",
        description: "Puedes reactivarlas cuando quieras desde la barra superior.",
      });
    }
  }, [persistAndEvaluateAlerts, showToast]);

  const handleSendTestAlert = useCallback(async () => {
    const result = await dispatchTestAlertViaServiceWorker(summary);
    if (result.dispatched) {
      showToast({
        tone: "success",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: "alerts:test",
        title: "Notificación de prueba enviada",
        description: "Revisa el centro de notificaciones de tu dispositivo.",
      });
    } else {
      showToast({
        tone: "warning",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: "alerts:test",
        title: "Service Worker aún inactivo",
        description: "La notificación nativa requiere el build de producción activo.",
      });
    }
  }, [showToast, summary]);

  const handleStartEdit = useCallback(
    (movement: Movement) => {
      setEditingId(movement.id);
      setDraftPreview({ type: movement.type, amountCents: movement.amountCents });
      navigateToSection("registrar");
    },
    [navigateToSection],
  );

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setDraftPreview({ type: "expense", amountCents: null });
    navigateToSection("movimientos");
  }, [navigateToSection]);

  const handleFilterTypeChange = useCallback(
    (nextType: MovementFilterType) => {
      setFilterType(nextType);
      if (
        filterCategory !== "all" &&
        nextType !== "all" &&
        !isCategoryMatchingType(filterCategory, nextType)
      ) {
        setFilterCategory("all");
      }
    },
    [filterCategory],
  );

  const handleSelectBreakdownCategory = useCallback(
    (category: MovementFilterCategory) => {
      setFilterCategory(category);
      if (category !== "all") {
        setFilterType("expense");
        navigateToSection("movimientos");
      }
    },
    [navigateToSection],
  );

  const handleResetFilters = useCallback(() => {
    setFilterType("all");
    setFilterCategory("all");
    setSortOrder("recent");
    setSearchQuery("");
  }, []);

  const handleLoadSampleMovements = useCallback(() => {
    const current = getStorageSnapshot();
    const samples = createSampleMovements();
    const nextState = replaceMovementsInState(current, [
      ...samples,
      ...current.movements,
    ]);
    persistAndEvaluateAlerts(nextState);
    if (samples[0]) {
      markRecentMovement(samples[0].id);
    }
    showToast({
      tone: "success",
      durationMs: DEFAULT_TOAST_DURATION_MS,
      dedupeKey: "sample:load",
      title: "Movimientos de ejemplo cargados",
      description: "Ya puedes explorar categorías, filtros y editar libremente.",
    });
  }, [markRecentMovement, persistAndEvaluateAlerts, showToast]);

  const handleExportCsv = useCallback(() => {
    const current = getStorageSnapshot();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `misgastos-${dateStamp}.csv`,
      serializeMovementsToCsv(current.movements),
      "text/csv;charset=utf-8",
    );
    showToast({
      tone: "success",
      durationMs: DEFAULT_TOAST_DURATION_MS,
      dedupeKey: "export:csv",
      title: "Historial exportado en CSV",
      description: "Archivo listo para Excel o Google Sheets sin conexión.",
    });
  }, [showToast]);

  const handleExportJson = useCallback(() => {
    const current = getStorageSnapshot();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `misgastos-respaldo-${dateStamp}.json`,
      serializeStateToJson(current),
      "application/json;charset=utf-8",
    );
    showToast({
      tone: "success",
      durationMs: DEFAULT_TOAST_DURATION_MS,
      dedupeKey: "export:json",
      title: "Respaldo JSON generado",
      description: "Guárdalo para restaurar presupuesto y movimientos luego.",
    });
  }, [showToast]);

  const applyImportedState = useCallback(
    (nextState: PersistedAppState, importedMovements: number) => {
      persistAndEvaluateAlerts(nextState);
      setEditingId(null);
      handleResetFilters();
      showToast({
        tone: "success",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: "import:json",
        title: "Respaldo restaurado",
        description: `${importedMovements} movimientos cargados en este dispositivo.`,
      });
    },
    [handleResetFilters, persistAndEvaluateAlerts, showToast],
  );

  const handleImportJsonFile = useCallback(
    async (file: File) => {
      const current = getStorageSnapshot();
      try {
        const text = await file.text();
        const result = parseImportedBackupJson(text, current.notifications);
        if (!result.ok) {
          showToast({
            tone: "danger",
            durationMs: DEFAULT_TOAST_DURATION_MS,
            dedupeKey: "import:json",
            title: "No se pudo importar el respaldo",
            description: result.error,
          });
          return;
        }

        const hasExistingData =
          current.movements.length > 0 ||
          current.budget.limitCents !== DEFAULT_BUDGET_LIMIT_CENTS;

        if (hasExistingData) {
          setConfirmState({
            kind: "import-overwrite",
            nextState: result.state,
            importedMovements: result.importedMovements,
            currentCount: current.movements.length,
          });
          return;
        }

        applyImportedState(result.state, result.importedMovements);
      } catch {
        showToast({
          tone: "danger",
          durationMs: DEFAULT_TOAST_DURATION_MS,
          dedupeKey: "import:json",
          title: "Error al leer el archivo",
          description: "Verifica que sea un respaldo JSON válido.",
        });
      }
    },
    [applyImportedState, showToast],
  );

  const executeClearMovements = useCallback(() => {
    const current = getStorageSnapshot();
    if (current.movements.length === 0) return;

    const previousMovements = current.movements;
    const clearedState = replaceMovementsInState(current, []);
    persistAndEvaluateAlerts(clearedState);
    setEditingId(null);

    showToast({
      tone: "danger",
      icon: "trash",
      durationMs: DEFAULT_TOAST_DURATION_MS,
      dedupeKey: "history:clear",
      title: "Historial vaciado",
      description: `Se retiraron ${previousMovements.length} movimientos (presupuesto intacto).`,
      action: {
        label: "Deshacer",
        onClick: () => {
          const latest = getStorageSnapshot();
          persistAndEvaluateAlerts(
            replaceMovementsInState(latest, previousMovements),
          );
          showToast({
            tone: "success",
            durationMs: DEFAULT_TOAST_DURATION_MS,
            dedupeKey: "history:clear",
            title: "Historial restaurado",
            description: `${previousMovements.length} movimientos recuperados.`,
          });
        },
      },
    });
  }, [persistAndEvaluateAlerts, showToast]);

  const executeResetApp = useCallback(() => {
    writeStorageState({
      ...DEFAULT_APP_STATE,
      budget: {
        ...DEFAULT_APP_STATE.budget,
        updatedAt: new Date().toISOString(),
      },
    });
    setEditingId(null);
    setDraftPreview({ type: "expense", amountCents: null });
    handleResetFilters();

    showToast({
      tone: "warning",
      durationMs: DEFAULT_TOAST_DURATION_MS,
      dedupeKey: "app:reset",
      title: "Aplicación restablecida",
      description: "Presupuesto en $2,000.00 MXN e historial vacío.",
    });
  }, [handleResetFilters, showToast]);

  const handleConfirmDialogAccept = useCallback(() => {
    if (!confirmState) return;
    const currentAction = confirmState;
    setConfirmState(null);

    if (currentAction.kind === "clear-history") {
      executeClearMovements();
    } else if (currentAction.kind === "reset-app") {
      executeResetApp();
    } else if (currentAction.kind === "import-overwrite") {
      applyImportedState(currentAction.nextState, currentAction.importedMovements);
    }
  }, [applyImportedState, confirmState, executeClearMovements, executeResetApp]);

  const confirmCopy = useMemo(() => {
    if (!confirmState) return null;
    if (confirmState.kind === "clear-history") {
      return {
        title: "¿Vaciar todo el historial?",
        description: `Se retirarán ${confirmState.count} movimientos guardados en este dispositivo. Tu presupuesto límite (${formatCurrency(summary.budgetLimitCents)}) se mantendrá intacto.`,
        confirmLabel: "Sí, vaciar historial",
        tone: "danger" as const,
      };
    }
    if (confirmState.kind === "reset-app") {
      return {
        title: "¿Restablecer toda la aplicación?",
        description: `Se eliminarán ${confirmState.count} movimientos, se restaurará el presupuesto inicial de $2,000.00 MXN y se pausarán las alertas. Esta acción no se puede deshacer.`,
        confirmLabel: "Sí, restablecer todo",
        tone: "danger" as const,
      };
    }
    return {
      title: "¿Reemplazar datos actuales con el respaldo?",
      description: `Actualmente tienes ${confirmState.currentCount} movimientos registrados. Al importar el respaldo JSON se reemplazarán por ${confirmState.importedMovements} movimientos y el presupuesto del archivo.`,
      confirmLabel: "Sí, importar y reemplazar",
      tone: "emerald" as const,
    };
  }, [confirmState, summary.budgetLimitCents]);

  return (
    <AppShell
      activeSection={activeSection}
      onSelectSection={navigateToSection}
      movementCount={state.movements.length}
      isEditingMovement={Boolean(editingMovement)}
      summary={summary}
      headerActions={
        <>
          <ConnectionBadge />
          <NotificationToggle
            alertsEnabled={state.notifications.enabled}
            onActivateClick={handleActivateAlerts}
          />
          <InstallPrompt />
        </>
      }
    >
      {activeSection === "resumen" ? (
        <div className="space-y-5">
          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-text">
                Resumen financiero
              </h1>
              <p className="text-sm text-muted">
                Gestión de Gastos · Cartera personal offline
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <QuickGuideToggle
                open={showGuide}
                onToggle={() => setShowGuide((prev) => !prev)}
              />
              <button
                type="button"
                onClick={() => navigateToSection("registrar")}
                data-testid="quick-new-movement-button"
                className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-btn-emerald px-4 py-2 text-[13px] font-semibold text-btn-emerald-fg hover:bg-btn-emerald-hover"
              >
                <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
                <span>Nuevo movimiento</span>
              </button>
            </div>

            {showGuide ? (
              <QuickGuidePanel
                hasMovements={state.movements.length > 0}
                onClose={() => setShowGuide(false)}
                onLoadSample={handleLoadSampleMovements}
              />
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:items-start">
            <div className="space-y-5 xl:col-span-7">
              <SummaryMetrics summary={summary} />
              <BudgetCard summary={summary} onUpdateBudget={handleUpdateBudget} />
              <SummaryInsights
                insights={insights}
                recentMovements={state.movements.slice(0, 5)}
                onGoToRegister={() => navigateToSection("registrar")}
                onGoToHistory={() => navigateToSection("movimientos")}
                onLoadSample={handleLoadSampleMovements}
              />
            </div>

            <div className="space-y-5 xl:col-span-5">
              <CategoryBreakdown
                items={categoryBreakdown}
                activeCategory={filterCategory}
                onSelectCategory={handleSelectBreakdownCategory}
              />

              {categoryBreakdown.length === 0 ? (
                <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
                  <h2 className="text-base font-bold text-text">Gastos por categoría</h2>
                  <p className="mt-1.5 text-sm text-muted">
                    Aquí verás cómo se distribuyen tus egresos por categoría en cuanto registres tu primer gasto.
                  </p>
                </section>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {activeSection === "registrar" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-text">
                {editingMovement ? "Editar movimiento" : "Registrar movimiento"}
              </h1>
              <p className="text-sm text-muted">
                Captura ingresos o gastos al instante; todo se guarda en este dispositivo sin conexión.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigateToSection("resumen")}
              className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold text-text hover:bg-panel"
            >
              <ArrowLeft className="size-4" strokeWidth={2} aria-hidden="true" />
              <span>Volver al resumen</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <MovementForm
                key={editingMovement?.id ?? "new"}
                editingMovement={editingMovement}
                onSave={handleSaveMovement}
                onCancelEdit={handleCancelEdit}
                onDraftPreviewChange={setDraftPreview}
              />
            </div>

            <div className="lg:col-span-5">
              <MovementImpactPreview
                projection={impactProjection}
                budgetLimitCents={state.budget.limitCents}
                draftType={
                  editingMovement && draftPreview.amountCents === null
                    ? editingMovement.type
                    : draftPreview.type
                }
                hasValidAmount={Boolean(draftPreview.amountCents && draftPreview.amountCents > 0)}
              />
            </div>
          </div>
        </div>
      ) : null}

      {activeSection === "movimientos" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-text">
                Historial de movimientos
              </h1>
              <p className="text-sm text-muted">
                Busca, filtra por tipo o categoría y edita o elimina registros con deshacer en 3 segundos.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigateToSection("registrar")}
              className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-btn-emerald px-4 py-2 text-[13px] font-semibold text-btn-emerald-fg hover:bg-btn-emerald-hover"
            >
              <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
              <span>Nuevo movimiento</span>
            </button>
          </div>

          <MovementFilters
            filterType={filterType}
            onFilterTypeChange={handleFilterTypeChange}
            filterCategory={filterCategory}
            onFilterCategoryChange={setFilterCategory}
            sortOrder={sortOrder}
            onSortOrderChange={setSortOrder}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            counts={counts}
            totalCount={state.movements.length}
            filteredCount={filteredMovements.length}
            filteredNetCents={filteredNetCents}
            onResetFilters={handleResetFilters}
          />

          <MovementList
            movements={filteredMovements}
            totalCount={state.movements.length}
            editingId={editingId}
            recentMovementId={recentMovementId}
            onEdit={handleStartEdit}
            onDelete={handleDeleteMovement}
            onResetFilters={handleResetFilters}
            onLoadSample={handleLoadSampleMovements}
          />
        </div>
      ) : null}

      {activeSection === "presupuesto" ? (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text">
              Presupuesto, alertas y respaldo
            </h1>
            <p className="text-sm text-muted">
              Ajusta tu límite mensual, gestiona notificaciones del Service Worker y exporta o restaura tus datos locales.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            <div className="space-y-5 lg:col-span-6">
              <BudgetCard
                summary={summary}
                onUpdateBudget={handleUpdateBudget}
                showQuickPresets
              />
              <NotificationsPanel
                permission={permission}
                alertsEnabled={state.notifications.enabled}
                lastNotifiedThreshold={state.notifications.lastNotifiedThreshold}
                onToggleAlerts={handleActivateAlerts}
                onSendTestAlert={handleSendTestAlert}
              />
            </div>

            <div className="space-y-5 lg:col-span-6">
              <DataTools
                hasMovements={state.movements.length > 0}
                onExportCsv={handleExportCsv}
                onExportJson={handleExportJson}
                onImportJsonFile={(file) => {
                  void handleImportJsonFile(file);
                }}
                onRequestClearMovements={() =>
                  setConfirmState({
                    kind: "clear-history",
                    count: state.movements.length,
                  })
                }
                onRequestResetApp={() =>
                  setConfirmState({
                    kind: "reset-app",
                    count: state.movements.length,
                  })
                }
              />
            </div>
          </div>
        </div>
      ) : null}

      {confirmCopy ? (
        <ConfirmDialog
          open={Boolean(confirmState)}
          title={confirmCopy.title}
          description={confirmCopy.description}
          confirmLabel={confirmCopy.confirmLabel}
          tone={confirmCopy.tone}
          onConfirm={handleConfirmDialogAccept}
          onCancel={() => setConfirmState(null)}
        />
      ) : null}
    </AppShell>
  );
}
