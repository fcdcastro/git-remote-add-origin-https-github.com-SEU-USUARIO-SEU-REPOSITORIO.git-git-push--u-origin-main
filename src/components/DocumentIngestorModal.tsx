import {
  AlertCircle,
  Check,
  FileText,
  Mail,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getSampleDocuments } from '../data/mockData';
import type {
  CarrierName,
  ContainerRecord,
  ContainerType,
  ParsedDocumentResult,
} from '../types/demurrage';
import { formatISODate } from '../utils/demurrageCalculator';
import { extractTextFromFile, parseDocumentText } from '../utils/documentParser';

interface DocumentIngestorModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingContainers: ContainerRecord[];
  onApplyParsed: (payload: {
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
  }) => void;
}

const CARRIERS: CarrierName[] = [
  'Maersk',
  'MSC',
  'CMA CGM',
  'Hapag-Lloyd',
  'ONE',
  'COSCO',
  'Evergreen',
  'HMM',
  'Outro',
];

export function DocumentIngestorModal({
  isOpen,
  onClose,
  existingContainers,
  onApplyParsed,
}: DocumentIngestorModalProps) {
  const samples = useMemo(() => getSampleDocuments(), []);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('Documento colado manualmente');
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  // Editable extracted fields
  const [carrier, setCarrier] = useState<CarrierName>('Outro');
  const [blNumber, setBlNumber] = useState('');
  const [vessel, setVessel] = useState('');
  const [portOfDischarge, setPortOfDischarge] = useState('Santos');
  const [importer, setImporter] = useState('');
  const [ata, setAta] = useState(formatISODate(new Date()));
  const [isEta, setIsEta] = useState(false);
  const [freeTimeDays, setFreeTimeDays] = useState(10);
  const [containers, setContainers] = useState<
    Array<{ containerNumber: string; containerType: ContainerType }>
  >([]);

  const parsed = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseDocumentText(rawText);
  }, [rawText]);

  useEffect(() => {
    if (!parsed) return;
    setCarrier(parsed.carrier);
    setBlNumber(parsed.blNumber ?? '');
    setVessel(parsed.vessel ?? '');
    setPortOfDischarge(parsed.portOfDischarge ?? 'Santos');
    setImporter(parsed.importer ?? '');
    if (parsed.ata) setAta(parsed.ata);
    setIsEta(parsed.isEta);
    if (parsed.freeTimeDays !== null) setFreeTimeDays(parsed.freeTimeDays);
    setContainers(parsed.containers);
  }, [parsed]);

  if (!isOpen) return null;

  const matchedExistingCount = containers.filter((c) =>
    existingContainers.some(
      (ex) =>
        ex.containerNumber === c.containerNumber ||
        (blNumber && ex.blNumber === blNumber)
    )
  ).length;

  async function handleFileUpload(file: File) {
    setFileError(null);
    setIsReadingFile(true);
    try {
      const text = await extractTextFromFile(file);
      setFileName(file.name);
      setRawText(text);
    } catch (err) {
      setFileError(
        err instanceof Error
          ? `Não foi possível ler o arquivo: ${err.message}`
          : 'Erro ao processar arquivo.'
      );
    } finally {
      setIsReadingFile(false);
    }
  }

  function handleApply() {
    if (!parsed || containers.length === 0 || !blNumber.trim()) return;
    onApplyParsed({
      parsed,
      rawText,
      fileName,
      carrier,
      blNumber: blNumber.trim().toUpperCase(),
      vessel: vessel.trim() || 'A confirmar',
      portOfDischarge: portOfDischarge.trim() || 'Santos',
      importer: importer.trim() || 'Importador não informado',
      ata,
      isEta,
      freeTimeDays,
      containers,
    });
    setRawText('');
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-cyan-500/15 p-2.5 text-cyan-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Leitor Inteligente de BLs & E-mails de Armadores
              </h2>
              <p className="text-xs text-slate-400">
                Suba um PDF/EML/TXT ou cole o conteúdo para extrair contêineres, Free Time, ATA/ETA e tarifas automaticamente.
              </p>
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
        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-2">
          {/* Left: Input + Presets */}
          <div className="flex flex-col gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Testar com documentos reais de exemplo
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {samples.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setFileName(s.label);
                      setRawText(s.content);
                    }}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-left transition hover:border-cyan-500/40 hover:bg-slate-800/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-200 truncate">
                        {s.label}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          s.badge === 'BL'
                            ? 'bg-indigo-500/20 text-indigo-300'
                            : 'bg-cyan-500/20 text-cyan-300'
                        }`}
                      >
                        {s.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">
                      {s.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* File Dropzone */}
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileUpload(file);
              }}
              className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-slate-700 bg-slate-950/50 px-4 py-4 text-center transition hover:border-cyan-500/60 hover:bg-slate-950"
            >
              <Upload className="h-5 w-5 text-cyan-400" />
              <div className="text-left">
                <div className="text-xs font-semibold text-slate-200">
                  {isReadingFile
                    ? 'Lendo documento...'
                    : 'Clique ou arraste um arquivo (.pdf, .eml, .txt)'}
                </div>
                <div className="text-[11px] text-slate-500">
                  Extração automática de texto local no navegador
                </div>
              </div>
              <input
                type="file"
                accept=".pdf,.eml,.txt,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                }}
              />
            </label>

            {fileError && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{fileError}</span>
              </div>
            )}

            <div className="flex flex-1 flex-col">
              <label className="mb-1.5 text-xs font-semibold text-slate-300">
                Conteúdo do BL ou E-mail do Armador
              </label>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={10}
                placeholder="Cole aqui o texto do Conhecimento de Embarque (BL) ou do e-mail de Arrival Notice / Prorrogação do armador..."
                className="w-full flex-1 rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-200 placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Right: Live Extraction Preview */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            {!parsed ? (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <div className="rounded-full bg-slate-900 p-4 text-slate-600">
                  <FileText className="h-8 w-8" />
                </div>
                <p className="mt-3 text-sm font-medium text-slate-300">
                  Aguardando documento para análise
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Selecione um dos exemplos ao lado, suba um PDF/EML ou cole o texto para ver a extração automática.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    {parsed.documentType === 'BL' ? (
                      <FileText className="h-4 w-4 text-indigo-400" />
                    ) : (
                      <Mail className="h-4 w-4 text-cyan-400" />
                    )}
                    <span className="text-xs font-bold uppercase tracking-wider text-white">
                      {parsed.documentType === 'BL'
                        ? 'Bill of Lading (BL)'
                        : 'E-mail de Armador'}
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    Confiança: {parsed.confidence}%
                  </span>
                </div>

                {matchedExistingCount > 0 ? (
                  <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-2.5 text-xs text-cyan-200">
                    <strong>Atualização inteligente:</strong> Encontramos{' '}
                    {matchedExistingCount} contêiner(es) já monitorado(s) com este BL/código. Os prazos e documentos serão atualizados automaticamente!
                  </div>
                ) : (
                  <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2.5 text-xs text-indigo-200">
                    <strong>Novo monitoramento:</strong> {containers.length}{' '}
                    contêiner(es) pronto(s) para serem adicionados ao painel.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[11px] text-slate-400">Armador</label>
                    <select
                      value={carrier}
                      onChange={(e) => setCarrier(e.target.value as CarrierName)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                    >
                      {CARRIERS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400">Nº do BL *</label>
                    <input
                      type="text"
                      value={blNumber}
                      onChange={(e) => setBlNumber(e.target.value)}
                      placeholder="Ex: MAEU12345678"
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400">Porto de Descarga</label>
                    <input
                      type="text"
                      value={portOfDischarge}
                      onChange={(e) => setPortOfDischarge(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400">Navio</label>
                    <input
                      type="text"
                      value={vessel}
                      onChange={(e) => setVessel(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400">
                      {isEta ? 'Previsão (ETA)' : 'Atracação / Descarga (ATA)'}
                    </label>
                    <input
                      type="date"
                      value={ata}
                      onChange={(e) => setAta(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400">Free Time (dias)</label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={freeTimeDays}
                      onChange={(e) => setFreeTimeDays(Number(e.target.value) || 7)}
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="text-[11px] text-slate-400">Importador / Consignee</label>
                    <input
                      type="text"
                      value={importer}
                      onChange={(e) => setImporter(e.target.value)}
                      placeholder="Nome do importador"
                      className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Extracted Containers */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Contêineres Detectados ({containers.length})
                  </div>
                  {containers.length === 0 ? (
                    <p className="mt-1.5 text-xs text-amber-400">
                      Nenhum número de contêiner ISO (ex: MSCU1234567) encontrado no texto.
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {containers.map((c, idx) => (
                        <div
                          key={c.containerNumber}
                          className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs"
                        >
                          <span className="font-mono font-bold text-white">
                            {c.containerNumber}
                          </span>
                          <select
                            value={c.containerType}
                            onChange={(e) => {
                              const next = [...containers];
                              next[idx] = {
                                ...c,
                                containerType: e.target.value as ContainerType,
                              };
                              setContainers(next);
                            }}
                            className="rounded bg-slate-800 px-1 py-0.5 text-[11px] text-cyan-300"
                          >
                            {(['20DV', '40DV', '40HC', '20RF', '40RF', '40OT', '40FR'] as ContainerType[]).map(
                              (t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {parsed.tiers && (
                  <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 text-[11px] text-slate-300">
                    <span className="font-semibold text-cyan-300">
                      Tabela de demurrage extraída do documento:
                    </span>{' '}
                    {parsed.tiers
                      .map(
                        (t) =>
                          `Dias ${t.fromDay}${t.toDay ? `-${t.toDay}` : '+'}: USD ${t.dailyRateUsd}/d`
                      )
                      .join(' • ')}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-800 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!parsed || containers.length === 0 || !blNumber.trim()}
            onClick={handleApply}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Check className="h-4 w-4" />
            Aplicar ao Monitor
          </button>
        </div>
      </div>
    </div>
  );
}
