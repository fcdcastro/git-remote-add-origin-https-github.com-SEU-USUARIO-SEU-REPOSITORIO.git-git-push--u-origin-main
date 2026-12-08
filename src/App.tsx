import {
  Anchor,
  Download,
  FilePlus2,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AlertsFeed } from './components/AlertsFeed';
import { ContainerDetailDrawer } from './components/ContainerDetailDrawer';
import { ContainerTable } from './components/ContainerTable';
import { DocumentIngestorModal } from './components/DocumentIngestorModal';
import { KpiCards } from './components/KpiCards';
import { RiskProjectionChart } from './components/RiskProjectionChart';
import { SettingsModal } from './components/SettingsModal';
import { createInitialContainers, DEFAULT_SETTINGS } from './data/mockData';
import type {
  AlertItem,
  AppSettings,
  CarrierName,
  ContainerRecord,
  ContainerType,
  ParsedDocumentResult,
  SourceDocument,
} from './types/demurrage';
import {
  calculateContainerMetrics,
  formatISODate,
  formatUsd,
  getDefaultTiers,
} from './utils/demurrageCalculator';

const STORAGE_CONTAINERS_KEY = 'comexguard_containers_v1';
const STORAGE_SETTINGS_KEY = 'comexguard_settings_v1';

export function App() {
  const [containers, setContainers] = useState<ContainerRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONTAINERS_KEY);
      if (saved) return JSON.parse(saved) as ContainerRecord[];
    } catch {
      // ignore parse errors
    }
    return createInitialContainers();
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) return JSON.parse(saved) as AppSettings;
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const [readAlertIds, setReadAlertIds] = useState<Set<string>>(new Set());
  const [selectedContainerId, setSelectedContainerId] = useState<string | null>(null);
  const [isIngestorOpen, setIsIngestorOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_CONTAINERS_KEY, JSON.stringify(containers));
  }, [containers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const itemsWithMetrics = useMemo(() => {
    const todayISO = formatISODate(new Date());
    return containers.map((container) => ({
      container,
      metrics: calculateContainerMetrics(container, settings, todayISO),
    }));
  }, [containers, settings]);

  const alerts: AlertItem[] = useMemo(() => {
    const list: AlertItem[] = [];
    for (const { container, metrics } of itemsWithMetrics) {
      if (container.status === 'returned') continue;
      if (metrics.riskLevel === 'overdue') {
        const id = `alert-${container.id}-overdue-${metrics.overdueDays}`;
        list.push({
          id,
          containerId: container.id,
          containerNumber: container.containerNumber,
          blNumber: container.blNumber,
          carrier: container.carrier,
          severity: 'critical',
          title: `Em Demurrage há ${metrics.overdueDays} dia(s)`,
          description: `BL ${container.blNumber} • Acumulado: ${formatUsd(metrics.accumulatedCostUsd)}. Devolver urgente em ${container.portOfDischarge}.`,
          dailyRiskUsd: metrics.currentDailyRateUsd,
          timestamp: metrics.deadlineDate,
          read: readAlertIds.has(id),
        });
      } else if (metrics.riskLevel === 'critical') {
        const id = `alert-${container.id}-critical-${metrics.daysRemaining}`;
        list.push({
          id,
          containerId: container.id,
          containerNumber: container.containerNumber,
          blNumber: container.blNumber,
          carrier: container.carrier,
          severity: 'critical',
          title:
            metrics.daysRemaining === 0
              ? 'Free Time vence HOJE!'
              : `Free Time vence em ${metrics.daysRemaining} dia(s)`,
          description: `BL ${container.blNumber} • Risco de ${formatUsd(metrics.nextTierRateUsd)}/dia se não devolvido até ${metrics.deadlineDate.split('-').reverse().join('/')}.`,
          dailyRiskUsd: metrics.nextTierRateUsd,
          timestamp: metrics.deadlineDate,
          read: readAlertIds.has(id),
        });
      } else if (metrics.riskLevel === 'warning') {
        const id = `alert-${container.id}-warning-${metrics.daysRemaining}`;
        list.push({
          id,
          containerId: container.id,
          containerNumber: container.containerNumber,
          blNumber: container.blNumber,
          carrier: container.carrier,
          severity: 'warning',
          title: `Vencimento próximo (${metrics.daysRemaining} dias restantes)`,
          description: `BL ${container.blNumber} (${container.portOfDischarge}) • Agendar desova e devolução do vazio.`,
          dailyRiskUsd: metrics.nextTierRateUsd,
          timestamp: metrics.deadlineDate,
          read: readAlertIds.has(id),
        });
      }
    }

    return list.sort((a, b) => {
      if (a.severity !== b.severity) {
        return a.severity === 'critical' ? -1 : 1;
      }
      return b.dailyRiskUsd - a.dailyRiskUsd;
    });
  }, [itemsWithMetrics, readAlertIds]);

  const selectedItem = useMemo(
    () =>
      itemsWithMetrics.find((i) => i.container.id === selectedContainerId) ?? null,
    [itemsWithMetrics, selectedContainerId]
  );

  function handleApplyParsed(payload: {
    parsed: ParsedDocumentResult;
    rawText: string;
    fileName: string;
    carrier: CarrierName;
    blNumber: string;
    vessel: string;
    portOfDischarge: string;
    importer: string;
    ata: string;
    isEta: boolean;
    freeTimeDays: number;
    containers: Array<{ containerNumber: string; containerType: ContainerType }>;
  }) {
    const todayISO = formatISODate(new Date());
    const newDoc: SourceDocument = {
      id: `doc-${Date.now()}`,
      type: payload.parsed.documentType,
      title: payload.fileName,
      receivedAt: todayISO,
      rawText: payload.rawText,
      extractedSummary: payload.parsed.highlights,
    };

    let updatedCount = 0;
    let addedCount = 0;

    setContainers((prev) => {
      const next = [...prev];

      for (const c of payload.containers) {
        const existingIdx = next.findIndex(
          (ex) => ex.containerNumber === c.containerNumber
        );

        if (existingIdx >= 0) {
          const existing = next[existingIdx];
          next[existingIdx] = {
            ...existing,
            carrier: payload.carrier !== 'Outro' ? payload.carrier : existing.carrier,
            blNumber: payload.blNumber || existing.blNumber,
            vessel: payload.vessel !== 'A confirmar' ? payload.vessel : existing.vessel,
            portOfDischarge: payload.portOfDischarge || existing.portOfDischarge,
            importer:
              payload.importer !== 'Importador não informado'
                ? payload.importer
                : existing.importer,
            ata: payload.parsed.ata ? payload.ata : existing.ata,
            isEta: payload.parsed.ata ? payload.isEta : existing.isEta,
            freeTimeDays:
              payload.parsed.freeTimeDays !== null
                ? payload.freeTimeDays
                : existing.freeTimeDays,
            tiers: payload.parsed.tiers ?? existing.tiers,
            sourceDocuments: [newDoc, ...existing.sourceDocuments],
          };
          updatedCount += 1;
        } else {
          const newRecord: ContainerRecord = {
            id: `cnt-${Date.now()}-${c.containerNumber}`,
            containerNumber: c.containerNumber,
            containerType: c.containerType,
            blNumber: payload.blNumber,
            carrier: payload.carrier,
            vessel: payload.vessel,
            portOfDischarge: payload.portOfDischarge,
            importer: payload.importer,
            ata: payload.ata,
            isEta: payload.isEta,
            freeTimeDays: payload.freeTimeDays,
            tiers:
              payload.parsed.tiers ??
              getDefaultTiers(payload.carrier, c.containerType),
            status: 'active',
            sourceDocuments: [newDoc],
          };
          next.unshift(newRecord);
          addedCount += 1;
        }
      }

      return next;
    });

    const parts: string[] = [];
    if (addedCount > 0) parts.push(`${addedCount} adicionado(s)`);
    if (updatedCount > 0) parts.push(`${updatedCount} atualizado(s)`);
    setToastMessage(
      `Documento processado (${payload.blNumber}): ${parts.join(' e ')}.`
    );
  }

  function handleMarkReturned(id: string) {
    const todayISO = formatISODate(new Date());
    setContainers((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status: 'returned', returnedAt: todayISO } : c
      )
    );
    setToastMessage('Devolução de contêiner vazio registrada.');
  }

  function handleReopen(id: string) {
    setContainers((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status: 'active', returnedAt: undefined } : c
      )
    );
  }

  function handleDelete(id: string) {
    setContainers((prev) => prev.filter((c) => c.id !== id));
    if (selectedContainerId === id) setSelectedContainerId(null);
  }

  function handleExportCsv() {
    const header = [
      'Container',
      'Tipo',
      'BL',
      'Armador',
      'Porto',
      'Importador',
      'ATA/ETA',
      'FreeTimeDias',
      'Deadline',
      'Status',
      'RiscoDiarioUSD',
      'AcumuladoUSD',
    ].join(';');

    const rows = itemsWithMetrics.map(({ container, metrics }) =>
      [
        container.containerNumber,
        container.containerType,
        container.blNumber,
        container.carrier,
        container.portOfDischarge,
        `"${container.importer}"`,
        container.ata,
        container.freeTimeDays,
        metrics.deadlineDate,
        metrics.riskLevel,
        metrics.currentDailyRateUsd,
        metrics.accumulatedCostUsd,
      ].join(';')
    );

    const csv = [header, ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `monitor-demurrage-${formatISODate(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Anchor className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                  ComexGuard
                </h1>
                <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  Demurrage AI
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Monitor de Prazos, Free Time & Risco Financeiro Diário
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsIngestorOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Ler BL / E-mail</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Exportar CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              title="Configurações"
              className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 transition hover:bg-slate-800"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {toastMessage && (
          <div className="flex items-center justify-between rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-200">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <span>{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-cyan-400 hover:text-white"
            >
              Fechar
            </button>
          </div>
        )}

        {/* KPIs */}
        <KpiCards items={itemsWithMetrics} settings={settings} />

        {/* Analytics & Alerts Row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <RiskProjectionChart containers={containers} settings={settings} />
          </div>
          <div>
            <AlertsFeed
              alerts={alerts}
              onSelectContainer={(id) => setSelectedContainerId(id)}
              onMarkAllRead={() =>
                setReadAlertIds(new Set(alerts.map((a) => a.id)))
              }
            />
          </div>
        </div>

        {/* Containers Table */}
        <ContainerTable
          items={itemsWithMetrics}
          settings={settings}
          onSelect={(id) => setSelectedContainerId(id)}
          onMarkReturned={handleMarkReturned}
          onDelete={handleDelete}
        />
      </main>

      {/* Modals & Drawers */}
      <DocumentIngestorModal
        isOpen={isIngestorOpen}
        onClose={() => setIsIngestorOpen(false)}
        existingContainers={containers}
        onApplyParsed={handleApplyParsed}
      />

      <ContainerDetailDrawer
        container={selectedItem?.container ?? null}
        metrics={selectedItem?.metrics ?? null}
        settings={settings}
        onClose={() => setSelectedContainerId(null)}
        onUpdateContainer={(updated) =>
          setContainers((prev) =>
            prev.map((c) => (c.id === updated.id ? updated : c))
          )
        }
        onMarkReturned={handleMarkReturned}
        onReopen={handleReopen}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={setSettings}
        onResetDemo={() => {
          setContainers(createInitialContainers());
          setSettings(DEFAULT_SETTINGS);
          setToastMessage('Dados de demonstração restaurados.');
        }}
      />
    </div>
  );
}

export default App;
