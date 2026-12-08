import {
  Calendar,
  CheckCircle2,
  FileText,
  Mail,
  RotateCcw,
  Ship,
  Sliders,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  AppSettings,
  ContainerMetrics,
  ContainerRecord,
} from '../types/demurrage';
import {
  addDaysISO,
  calculateCostForOverdueDays,
  diffDaysISO,
  formatBrl,
  formatDateBR,
  formatISODate,
  formatUsd,
} from '../utils/demurrageCalculator';

interface ContainerDetailDrawerProps {
  container: ContainerRecord | null;
  metrics: ContainerMetrics | null;
  settings: AppSettings;
  onClose: () => void;
  onUpdateContainer: (updated: ContainerRecord) => void;
  onMarkReturned: (id: string) => void;
  onReopen: (id: string) => void;
}

export function ContainerDetailDrawer({
  container,
  metrics,
  settings,
  onClose,
  onUpdateContainer,
  onMarkReturned,
  onReopen,
}: ContainerDetailDrawerProps) {
  const [simExtraDays, setSimExtraDays] = useState(5);

  if (!container || !metrics) return null;

  const todayISO = formatISODate(new Date());
  const simReturnDate = addDaysISO(todayISO, simExtraDays);
  const simOverdueDays = Math.max(
    0,
    diffDaysISO(metrics.deadlineDate, simReturnDate)
  );
  const simTotalCostUsd = calculateCostForOverdueDays(
    container.tiers,
    simOverdueDays
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-lg font-bold text-white">
                {container.containerNumber}
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-semibold text-cyan-300">
                {container.containerType}
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                {container.carrier}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-400">
              BL: <span className="font-mono text-slate-200">{container.blNumber}</span> •{' '}
              {container.importer}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Status Summary */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-[11px] text-slate-400">Prazo Limite (Deadline)</div>
              <div className="mt-1 text-base font-bold text-white">
                {formatDateBR(metrics.deadlineDate)}
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                {container.status === 'returned'
                  ? `Devolvido em ${formatDateBR(container.returnedAt || todayISO)}`
                  : metrics.overdueDays > 0
                  ? `${metrics.overdueDays} dias em demurrage`
                  : `${metrics.daysRemaining} dias restantes`}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-[11px] text-slate-400">Custo Acumulado</div>
              <div
                className={`mt-1 text-base font-bold ${
                  metrics.accumulatedCostUsd > 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {formatUsd(metrics.accumulatedCostUsd)}
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                {formatBrl(metrics.accumulatedCostUsd, settings.usdToBrl)}
              </div>
            </div>
          </div>

          {/* Editable Operational Data */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Ship className="h-3.5 w-3.5 text-cyan-400" />
              Dados Operacionais & Prazos
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] text-slate-400">Navio</label>
                <div className="mt-1 font-medium text-slate-200">{container.vessel}</div>
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Porto de Descarga</label>
                <div className="mt-1 font-medium text-slate-200">
                  {container.portOfDischarge}
                </div>
              </div>
              <div>
                <label className="text-[11px] text-slate-400">
                  {container.isEta ? 'ETA (Previsão)' : 'ATA (Atracação)'}
                </label>
                <input
                  type="date"
                  value={container.ata}
                  onChange={(e) =>
                    onUpdateContainer({ ...container, ata: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Free Time (dias)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={container.freeTimeDays}
                  onChange={(e) =>
                    onUpdateContainer({
                      ...container,
                      freeTimeDays: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Progressive Demurrage Tiers */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-amber-400" />
              Tabela Progressiva do Armador ({container.carrier})
            </div>
            <div className="space-y-1.5">
              {container.tiers.map((tier, idx) => {
                const isActiveTier =
                  metrics.overdueDays >= tier.fromDay &&
                  (tier.toDay === null || metrics.overdueDays <= tier.toDay);
                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${
                      isActiveTier
                        ? 'border border-rose-500/40 bg-rose-500/15 text-rose-200'
                        : 'bg-slate-900/70 text-slate-300'
                    }`}
                  >
                    <span>
                      Faixa {idx + 1}: Dias {tier.fromDay}
                      {tier.toDay ? ` a ${tier.toDay}` : ' em diante'}
                    </span>
                    <span className="font-mono font-semibold">
                      {formatUsd(tier.dailyRateUsd)}/dia
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* What-if Simulator */}
          {container.status === 'active' && (
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  <Sliders className="h-3.5 w-3.5" />
                  Simulador de Atraso na Devolução
                </div>
                <span className="text-xs font-bold text-white">
                  +{simExtraDays} {simExtraDays === 1 ? 'dia' : 'dias'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={simExtraDays}
                onChange={(e) => setSimExtraDays(Number(e.target.value))}
                className="mt-3 w-full accent-cyan-400"
              />
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  Devolvendo em <strong className="text-slate-200">{formatDateBR(simReturnDate)}</strong> ({simOverdueDays}d após FT):
                </span>
                <span className="font-bold text-rose-400">
                  {formatUsd(simTotalCostUsd)}{' '}
                  <span className="font-normal text-slate-400">
                    ({formatBrl(simTotalCostUsd, settings.usdToBrl)})
                  </span>
                </span>
              </div>
            </div>
          )}

          {/* Linked Documents (BLs / Emails) */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              BLs & E-mails Vinculados ({container.sourceDocuments.length})
            </div>
            {container.sourceDocuments.length === 0 ? (
              <p className="text-xs text-slate-500">
                Nenhum documento anexado a este contêiner ainda.
              </p>
            ) : (
              <div className="space-y-2.5">
                {container.sourceDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-lg border border-slate-800 bg-slate-900 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-semibold text-slate-200">
                        {doc.type === 'BL' ? (
                          <FileText className="h-3.5 w-3.5 text-indigo-400" />
                        ) : (
                          <Mail className="h-3.5 w-3.5 text-cyan-400" />
                        )}
                        <span>{doc.title}</span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {formatDateBR(doc.receivedAt)}
                      </span>
                    </div>
                    {doc.extractedSummary.length > 0 && (
                      <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-slate-400">
                        {doc.extractedSummary.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 px-6 py-4">
          {container.status === 'active' ? (
            <button
              type="button"
              onClick={() => {
                onMarkReturned(container.id);
                onClose();
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <CheckCircle2 className="h-4 w-4" />
              Registrar Devolução de Vazio
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onReopen(container.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              Reabrir Monitoramento
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
