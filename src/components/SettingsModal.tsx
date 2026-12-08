import { RotateCcw, Settings, X } from 'lucide-react';
import { useState } from 'react';
import type { AppSettings } from '../types/demurrage';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onResetDemo: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  onSave,
  onResetDemo,
}: SettingsModalProps) {
  const [usdToBrl, setUsdToBrl] = useState(settings.usdToBrl);
  const [criticalDays, setCriticalDays] = useState(settings.criticalThresholdDays);
  const [warningDays, setWarningDays] = useState(settings.warningThresholdDays);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Settings className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white">
              Parâmetros de Risco & Câmbio
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <div>
            <label className="block font-medium text-slate-300">
              Taxa de Câmbio (USD → BRL)
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              value={usdToBrl}
              onChange={(e) => setUsdToBrl(Number(e.target.value) || 5.75)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-300">
                Alerta Crítico (≤ dias)
              </label>
              <input
                type="number"
                min={0}
                max={10}
                value={criticalDays}
                onChange={(e) => setCriticalDays(Number(e.target.value) || 2)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-300">
                Alerta Atenção (≤ dias)
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={warningDays}
                onChange={(e) => setWarningDays(Number(e.target.value) || 5)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                onClose();
              }}
              className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar dados de demonstração iniciais
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-800 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({
                usdToBrl,
                criticalThresholdDays: criticalDays,
                warningThresholdDays: warningDays,
              });
              onClose();
            }}
            className="rounded-lg bg-cyan-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}
