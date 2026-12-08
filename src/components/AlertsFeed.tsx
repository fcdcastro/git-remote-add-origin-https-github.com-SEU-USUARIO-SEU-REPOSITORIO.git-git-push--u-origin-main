import { AlertOctagon, AlertTriangle, Bell, Info } from 'lucide-react';
import type { AlertItem } from '../types/demurrage';
import { formatUsd } from '../utils/demurrageCalculator';

interface AlertsFeedProps {
  alerts: AlertItem[];
  onSelectContainer: (containerId: string) => void;
  onMarkAllRead: () => void;
}

export function AlertsFeed({
  alerts,
  onSelectContainer,
  onMarkAllRead,
}: AlertsFeedProps) {
  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Bell className="h-4 w-4 text-cyan-400" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-rose-500" />
            )}
          </div>
          <h2 className="text-sm font-semibold text-white">
            Alertas Automáticos
          </h2>
          {unreadCount > 0 && (
            <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
              {unreadCount} novos
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            Marcar lidos
          </button>
        )}
      </div>

      <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1 max-h-60">
        {alerts.length === 0 ? (
          <div className="flex h-32 items-center justify-center text-xs text-slate-500">
            Nenhum alerta crítico no momento.
          </div>
        ) : (
          alerts.map((alert) => {
            const Icon =
              alert.severity === 'critical'
                ? AlertOctagon
                : alert.severity === 'warning'
                ? AlertTriangle
                : Info;

            const styleMap = {
              critical:
                'border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/15 text-rose-300',
              warning:
                'border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/15 text-amber-300',
              info: 'border-cyan-500/20 bg-cyan-500/5 hover:bg-cyan-500/10 text-cyan-300',
            }[alert.severity];

            return (
              <button
                key={alert.id}
                type="button"
                onClick={() => onSelectContainer(alert.containerId)}
                className={`w-full rounded-lg border p-3 text-left transition ${styleMap} ${
                  alert.read ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-bold text-white">
                      {alert.containerNumber}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      • {alert.carrier}
                    </span>
                  </div>
                  {alert.dailyRiskUsd > 0 && (
                    <span className="shrink-0 rounded bg-slate-950/70 px-1.5 py-0.5 text-[11px] font-semibold text-rose-300">
                      {formatUsd(alert.dailyRiskUsd)}/dia
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs font-medium text-slate-200">
                  {alert.title}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  {alert.description}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
