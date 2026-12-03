"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BudgetCard } from "@/components/budget-card";
import { CategoryBreakdown } from "@/components/category-breakdown";
import { ConnectionBadge } from "@/components/connection-badge";
import { DataTools } from "@/components/data-tools";
import { Header } from "@/components/header";
import { InstallPrompt } from "@/components/install-prompt";
import { MovementFilters } from "@/components/movement-filters";
import { MovementForm } from "@/components/movement-form";
import { MovementList } from "@/components/movement-list";
import {
  NotificationToggle,
  notifyPermissionStatusChange,
} from "@/components/notification-toggle";
import { QuickGuidePanel, QuickGuideToggle } from "@/components/quick-guide";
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
  evaluateThresholdNotification,
  removeMovementFromState,
  replaceMovementsInState,
  restoreMovementInState,
  updateBudgetLimitInState,
  updateMovementInState,
} from "@/lib/finance";
import { formatCurrency } from "@/lib/format";
import {
  dispatchBudgetAlertViaServiceWorker,
  getNotificationPermissionStatus,
  isNotificationSupported,
  requestBudgetPermission,
} from "@/lib/notifications";
import {
  generateMovementId,
  getServerStorageSnapshot,
  getStorageSnapshot,
  subscribeStorage,
  writeStorageState,
} from "@/lib/storage";
import type {
  FinanceSummary,
  Movement,
  MovementDraft,
  MovementFilterCategory,
  MovementFilterType,
  PersistedAppState,
} from "@/lib/types";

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

  const [showGuide, setShowGuide] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [recentMovementId, setRecentMovementId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<MovementFilterType>("all");
  const [filterCategory, setFilterCategory] = useState<MovementFilterCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const formSectionRef = useRef<HTMLDivElement>(null);
  const recentTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (recentTimerRef.current) clearTimeout(recentTimerRef.current);
    };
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

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(state.movements, state.budget.limitCents),
    [state.movements, state.budget.limitCents],
  );

  const editingMovement = useMemo(
    () => state.movements.find((item) => item.id === editingId) ?? null,
    [state.movements, editingId],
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
    return state.movements.filter((item) => {
      if (filterType !== "all" && item.type !== filterType) return false;
      if (filterCategory !== "all" && item.category !== filterCategory) return false;
      if (!query) return true;
      const categoryLabel = getCategoryById(item.category).label;
      return normalizeSearch(`${item.concept} ${categoryLabel}`).includes(query);
    });
  }, [state.movements, filterType, filterCategory, searchQuery]);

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

      if (targetId) {
        setEditingId(null);
      } else {
        markRecentMovement(nextId);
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
    [markRecentMovement, persistAndEvaluateAlerts, showToast],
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

    let permission = getNotificationPermissionStatus();
    if (permission === "default") {
      permission = await requestBudgetPermission();
      notifyPermissionStatusChange();
    }

    const current = getStorageSnapshot();

    if (permission === "denied") {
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

    if (permission !== "granted") {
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

  const handleStartEdit = useCallback((movement: Movement) => {
    setEditingId(movement.id);
    formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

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

  const handleSelectBreakdownCategory = useCallback((category: MovementFilterCategory) => {
    setFilterCategory(category);
    if (category !== "all") {
      setFilterType("expense");
    }
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilterType("all");
    setFilterCategory("all");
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
      description: "Ya puedes editarlos, eliminarlos o probar las alertas.",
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

        persistAndEvaluateAlerts(result.state);
        setEditingId(null);
        setFilterType("all");
        setFilterCategory("all");
        setSearchQuery("");

        showToast({
          tone: "success",
          durationMs: DEFAULT_TOAST_DURATION_MS,
          dedupeKey: "import:json",
          title: "Respaldo restaurado",
          description: `${result.importedMovements} movimientos cargados en este dispositivo.`,
        });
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
    [persistAndEvaluateAlerts, showToast],
  );

  const handleClearMovements = useCallback(() => {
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

  return (
    <>
      <Header
        actions={
          <>
            <ConnectionBadge />
            <NotificationToggle
              alertsEnabled={state.notifications.enabled}
              onActivateClick={handleActivateAlerts}
            />
            <InstallPrompt />
          </>
        }
      />

      <main
        id="contenido-principal"
        className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-6 sm:px-6 sm:py-8"
      >
        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text">
              Gestión de Gastos
            </h1>
            <p className="text-sm text-muted">Cartera personal offline</p>
          </div>
          <QuickGuideToggle
            open={showGuide}
            onToggle={() => setShowGuide((prev) => !prev)}
          />
          {showGuide ? (
            <QuickGuidePanel
              hasMovements={state.movements.length > 0}
              onClose={() => setShowGuide(false)}
              onLoadSample={handleLoadSampleMovements}
            />
          ) : null}
        </div>

        <SummaryMetrics summary={summary} />

        <BudgetCard summary={summary} onUpdateBudget={handleUpdateBudget} />

        <CategoryBreakdown
          items={categoryBreakdown}
          activeCategory={filterCategory}
          onSelectCategory={handleSelectBreakdownCategory}
        />

        <div ref={formSectionRef}>
          <MovementForm
            key={editingMovement?.id ?? "new"}
            editingMovement={editingMovement}
            onSave={handleSaveMovement}
            onCancelEdit={() => setEditingId(null)}
          />
        </div>

        <section aria-label="Historial de movimientos" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-text">Historial de movimientos</h2>
          </div>

          <MovementFilters
            filterType={filterType}
            onFilterTypeChange={handleFilterTypeChange}
            filterCategory={filterCategory}
            onFilterCategoryChange={setFilterCategory}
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
        </section>

        <DataTools
          hasMovements={state.movements.length > 0}
          onExportCsv={handleExportCsv}
          onExportJson={handleExportJson}
          onImportJsonFile={(file) => {
            void handleImportJsonFile(file);
          }}
          onClearMovements={handleClearMovements}
        />
      </main>
    </>
  );
}
