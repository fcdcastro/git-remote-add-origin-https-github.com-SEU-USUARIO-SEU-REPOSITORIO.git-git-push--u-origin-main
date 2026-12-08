import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import type { AppSettings, ContainerMetrics, ContainerRecord } from '../types/demurrage';
import { formatBrl, formatUsd } from '../utils/demurrageCalculator';

interface KpiCardsProps {
  items: Array<{ container: ContainerRecord; metrics: ContainerMetrics }>;
  settings: AppSettings;
}

export function KpiCards({ items, settings }: KpiCardsProps) {
  const active = items.filter((i) => i.container.status === 'active');
  const returned = items.filter((i) => i.container.status === 'returned');

  const dailyBurnUsd = active.reduce(
    (sum, i) => sum + i.metrics.currentDailyRateUsd,
    0
  );
  const accumulatedUsd = active.reduce(
    (sum, i) => sum + i.metrics.accumulatedCostUsd,
    0
  );
  const overdueCount = active.filter(
    (i) => i.metrics.riskLevel === 'overdue'
  ).length;
  const criticalCount = active.filter(
    (i) => i.metrics.riskLevel === 'critical'
  ).length;
  const warningCount = active.filter(
    (i) => i.metrics.riskLevel === 'warning'
  ).length;

  const potentialNext48hUsd = active
    .filter((i) => i.metrics.riskLevel === 'critical')
    .reduce((sum, i) => sum + i.metrics.nextTierRateUsd, 0);

  const savedUsd = returned.reduce((sum, i) => sum + i.metrics.savedCostUsd, 0);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Card 1: Risco Diário Atual */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-black/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Risco Financeiro Diário
          </span>
          <div className="rounded-lg bg-rose-500/15 p-2 text-rose-400">
            <DollarSign className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-white">
            {formatUsd(dailyBurnUsd)}
          </span>
          <span className="text-xs font-medium text-slate-400">/ dia</span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          ≈ <span className="font-medium text-slate-200">{formatBrl(dailyBurnUsd, settings.usdToBrl)}</span>/dia
          (câmbio R$ {settings.usdToBrl.toFixed(2)})
        </p>
        {potentialNext48hUsd > 0 && (
          <div className="mt-3 flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300">
            <TrendingUp className="h-3.5 w-3.5 shrink-0" />
            <span>+{formatUsd(potentialNext48hUsd)}/dia em risco nas próx. 48h</span>
          </div>
        )}
      </div>

      {/* Card 2: Demurrage Acumulada */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-black/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Demurrage Acumulada
          </span>
          <div className="rounded-lg bg-amber-500/15 p-2 text-amber-400">
            <AlertTriangle className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-white">
            {formatUsd(accumulatedUsd)}
          </span>
          <span className="text-xs font-medium text-rose-400">
            {overdueCount} {overdueCount === 1 ? 'contêiner vencido' : 'contêineres vencidos'}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          ≈ <span className="font-medium text-slate-200">{formatBrl(accumulatedUsd, settings.usdToBrl)}</span> em aberto até hoje
        </p>
        <div className="mt-3 text-xs text-slate-500">
          Projeção 7 dias s/ devolução:{' '}
          <span className="font-semibold text-rose-300">
            {formatUsd(active.reduce((s, i) => s + i.metrics.projected7DaysUsd, 0))}
          </span>
        </div>
      </div>

      {/* Card 3: Prazos Críticos */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-black/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Monitoramento de Prazos
          </span>
          <div className="rounded-lg bg-cyan-500/15 p-2 text-cyan-400">
            <Clock className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-white">{active.length}</span>
          <span className="text-xs font-medium text-slate-400">contêineres ativos</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
          <span className="rounded-full bg-rose-500/15 px-2 py-0.5 font-medium text-rose-300">
            {overdueCount} Vencidos
          </span>
          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-300">
            {criticalCount} Críticos
          </span>
          <span className="rounded-full bg-yellow-500/10 px-2 py-0.5 font-medium text-yellow-300">
            {warningCount} Atenção
          </span>
        </div>
      </div>

      {/* Card 4: Economia Prevenida */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-black/20">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Prevenção & Devoluções
          </span>
          <div className="rounded-lg bg-emerald-500/15 p-2 text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-emerald-400">
            {formatUsd(savedUsd)}
          </span>
          <span className="text-xs font-medium text-slate-400">economizados</span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          {returned.length} {returned.length === 1 ? 'contêiner devolvido' : 'contêineres devolvidos'} no prazo
        </p>
        <div className="mt-3 text-xs text-emerald-400/80">
          ≈ {formatBrl(savedUsd, settings.usdToBrl)} evitados em demurrage
        </div>
      </div>
    </div>
  );
}
