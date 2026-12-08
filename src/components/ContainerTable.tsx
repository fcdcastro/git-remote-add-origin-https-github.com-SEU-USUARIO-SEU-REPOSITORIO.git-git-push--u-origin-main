import {
  CheckCircle2,
  Eye,
  FileText,
  Mail,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AppSettings,
  CarrierName,
  ContainerMetrics,
  ContainerRecord,
  RiskLevel,
} from '../types/demurrage';
import {
  formatBrl,
  formatDateBR,
  formatUsd,
} from '../utils/demurrageCalculator';

interface ContainerTableProps {
  items: Array<{ container: ContainerRecord; metrics: ContainerMetrics }>;
  settings: AppSettings;
  onSelect: (containerId: string) => void;
  onMarkReturned: (containerId: string) => void;
  onDelete: (containerId: string) => void;
}

const RISK_ORDER: Record<RiskLevel, number> = {
  overdue: 0,
  critical: 1,
  warning: 2,
  safe: 3,
  returned: 4,
};

export function ContainerTable({
  items,
  settings,
  onSelect,
  onMarkReturned,
  onDelete,
}: ContainerTableProps) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'all'>('all');
  const [carrierFilter, setCarrierFilter] = useState<CarrierName | 'all'>('all');

  const carriers = useMemo(() => {
    const set = new Set<CarrierName>();
    items.forEach((i) => set.add(i.container.carrier));
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter(({ container, metrics }) => {
        if (riskFilter !== 'all' && metrics.riskLevel !== riskFilter) {
          return false;
        }
        if (carrierFilter !== 'all' && container.carrier !== carrierFilter) {
          return false;
        }
        if (!q) return true;
        return (
          container.containerNumber.toLowerCase().includes(q) ||
          container.blNumber.toLowerCase().includes(q) ||
          container.importer.toLowerCase().includes(q) ||
          container.vessel.toLowerCase().includes(q) ||
          container.portOfDischarge.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const rankDiff =
          RISK_ORDER[a.metrics.riskLevel] - RISK_ORDER[b.metrics.riskLevel];
        if (rankDiff !== 0) return rankDiff;
        return a.metrics.daysRemaining - b.metrics.daysRemaining;
      });
  }, [items, search, riskFilter, carrierFilter]);

  const counts = useMemo(() => {
    const c = { all: items.length, overdue: 0, critical: 0, warning: 0, safe: 0, returned: 0 };
    items.forEach((i) => {
      c[i.metrics.riskLevel] += 1;
    });
    return c;
  }, [items]);

  const filterTabs: Array<{ key: RiskLevel | 'all'; label: string; count: number }> = [
    { key: 'all', label: 'Todos', count: counts.all },
    { key: 'overdue', label: 'Vencidos', count: counts.overdue },
    { key: 'critical', label: 'Críticos', count: counts.critical },
    { key: 'warning', label: 'Atenção', count: counts.warning },
    { key: 'safe', label: 'No Prazo', count: counts.safe },
    { key: 'returned', label: 'Devolvidos', count: counts.returned },
  ];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 shadow-lg shadow-black/20">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-800 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRiskFilter(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                riskFilter === tab.key
                  ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40'
                  : 'bg-slate-800/70 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              <span className="rounded bg-slate-950/60 px-1.5 py-0.2 text-[10px]">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={carrierFilter}
            onChange={(e) => setCarrierFilter(e.target.value as CarrierName | 'all')}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">Todos os Armadores</option>
            {carriers.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar contêiner, BL, importador..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none sm:w-64"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/40 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-4 py-3">Contêiner / Tipo</th>
              <th className="px-4 py-3">BL & Armador</th>
              <th className="px-4 py-3">Porto / Atracação</th>
              <th className="px-4 py-3">Prazo Free Time</th>
              <th className="px-4 py-3">Risco Diário</th>
              <th className="px-4 py-3">Acumulado</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  Nenhum contêiner encontrado com os filtros selecionados.
                </td>
              </tr>
            ) : (
              filtered.map(({ container, metrics }) => {
                const badge = getStatusBadge(metrics);
                return (
                  <tr
                    key={container.id}
                    onClick={() => onSelect(container.id)}
                    className="cursor-pointer transition hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white">
                          {container.containerNumber}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            container.containerType.includes('RF')
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {container.containerType}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400 truncate max-w-[200px]">
                        {container.importer}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-mono font-medium text-slate-200">
                        {container.blNumber}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span>{container.carrier}</span>
                        {container.sourceDocuments.length > 0 && (
                          <span
                            title={`${container.sourceDocuments.length} documento(s) vinculado(s)`}
                            className="inline-flex items-center gap-0.5 rounded bg-slate-800 px-1 py-0.2 text-[10px] text-cyan-300"
                          >
                            {container.sourceDocuments[0].type === 'BL' ? (
                              <FileText className="h-2.5 w-2.5" />
                            ) : (
                              <Mail className="h-2.5 w-2.5" />
                            )}
                            {container.sourceDocuments.length}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-200">
                        {container.portOfDischarge}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {container.isEta ? 'ETA' : 'ATA'}: {formatDateBR(container.ata)} •{' '}
                        {container.freeTimeDays}d FT
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>
                      <div className="mt-1 text-[11px] text-slate-400">
                        Limite: {formatDateBR(metrics.deadlineDate)}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      {container.status === 'returned' ? (
                        <span className="text-slate-500">—</span>
                      ) : metrics.currentDailyRateUsd > 0 ? (
                        <div>
                          <div className="font-semibold text-rose-400">
                            {formatUsd(metrics.currentDailyRateUsd)}/dia
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatBrl(metrics.currentDailyRateUsd, settings.usdToBrl)}/dia
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="font-medium text-slate-300">
                            {formatUsd(metrics.nextTierRateUsd)}/dia
                          </div>
                          <div className="text-[11px] text-slate-500">se vencer</div>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      {metrics.accumulatedCostUsd > 0 ? (
                        <div>
                          <div className="font-bold text-rose-400">
                            {formatUsd(metrics.accumulatedCostUsd)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatBrl(metrics.accumulatedCostUsd, settings.usdToBrl)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-emerald-400/80 font-medium">USD 0</span>
                      )}
                    </td>

                    <td
                      className="px-4 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        {container.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => onMarkReturned(container.id)}
                            title="Registrar Devolução de Vazio"
                            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-1.5 text-emerald-400 hover:bg-emerald-500/20"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelect(container.id)}
                          title="Ver Detalhes e Simulador"
                          className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(container.id)}
                          title="Remover"
                          className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-500 hover:border-rose-500/30 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function getStatusBadge(metrics: ContainerMetrics) {
  switch (metrics.riskLevel) {
    case 'overdue':
      return {
        label: `+${metrics.overdueDays}d em atraso`,
        className: 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40',
        dot: 'bg-rose-400 animate-pulse',
      };
    case 'critical':
      return {
        label:
          metrics.daysRemaining === 0
            ? 'Vence HOJE'
            : `${metrics.daysRemaining}d restante${metrics.daysRemaining > 1 ? 's' : ''}`,
        className: 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40',
        dot: 'bg-amber-400 animate-pulse',
      };
    case 'warning':
      return {
        label: `${metrics.daysRemaining}d restantes`,
        className: 'bg-yellow-500/15 text-yellow-300 ring-1 ring-yellow-500/30',
        dot: 'bg-yellow-400',
      };
    case 'returned':
      return {
        label: 'Devolvido',
        className: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30',
        dot: 'bg-emerald-400',
      };
    default:
      return {
        label: `${metrics.daysRemaining}d restantes`,
        className: 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30',
        dot: 'bg-cyan-400',
      };
  }
}
