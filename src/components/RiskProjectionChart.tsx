import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { AppSettings, ContainerRecord } from '../types/demurrage';
import {
  build14DayProjection,
  formatBrl,
  formatUsd,
} from '../utils/demurrageCalculator';

interface RiskProjectionChartProps {
  containers: ContainerRecord[];
  settings: AppSettings;
}

export function RiskProjectionChart({
  containers,
  settings,
}: RiskProjectionChartProps) {
  const points = build14DayProjection(containers, settings);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxDaily = Math.max(...points.map((p) => p.dailyRiskUsd), 100);
  const total14DayUsd = points[points.length - 1]?.cumulativeRiskUsd ?? 0;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-black/20">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">
              Projeção de Exposição Diária (Próximos 14 Dias)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Impacto financeiro diário caso os contêineres ativos não sejam devolvidos antes do fim do Free Time.
          </p>
        </div>
        <div className="text-left sm:text-right">
          <div className="text-xs text-slate-400">Risco acumulado em D+14</div>
          <div className="text-base font-bold text-rose-400">
            {formatUsd(total14DayUsd)}{' '}
            <span className="text-xs font-normal text-slate-400">
              ({formatBrl(total14DayUsd, settings.usdToBrl)})
            </span>
          </div>
        </div>
      </div>

      <div className="relative mt-6">
        <div className="flex h-44 items-end gap-1.5 sm:gap-2">
          {points.map((pt, idx) => {
            const heightPct = Math.max(
              4,
              Math.round((pt.dailyRiskUsd / maxDaily) * 100)
            );
            const isToday = idx === 0;
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={pt.date}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="group relative flex h-full flex-1 flex-col items-center justify-end"
              >
                {isHovered && (
                  <div className="pointer-events-none absolute -top-14 z-20 w-36 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-center text-[11px] shadow-xl">
                    <div className="font-semibold text-white">
                      {pt.label} {isToday ? '(Hoje)' : `(D+${idx})`}
                    </div>
                    <div className="text-rose-400 font-medium">
                      {formatUsd(pt.dailyRiskUsd)}/dia
                    </div>
                    <div className="text-slate-400">
                      {pt.containersInDemurrage} em demurrage
                    </div>
                  </div>
                )}

                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full rounded-t-md transition-all duration-200 ${
                    pt.dailyRiskUsd === 0
                      ? 'bg-slate-800/60'
                      : isToday
                      ? 'bg-gradient-to-t from-rose-600 to-rose-400'
                      : idx <= 3
                      ? 'bg-gradient-to-t from-amber-600/90 to-amber-400/90'
                      : 'bg-gradient-to-t from-cyan-700/80 to-cyan-400/80'
                  } ${isHovered ? 'brightness-125 ring-1 ring-white/40' : ''}`}
                />
                <span
                  className={`mt-1.5 text-[10px] ${
                    isToday ? 'font-bold text-rose-400' : 'text-slate-500'
                  }`}
                >
                  {isToday ? 'Hoje' : pt.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
