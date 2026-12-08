import type {
  CarrierName,
  ContainerType,
  DemurrageTier,
  ParsedDocumentResult,
} from '../types/demurrage';

const MONTHS_MAP: Record<string, string> = {
  jan: '01',
  fev: '02',
  feb: '02',
  mar: '03',
  abr: '04',
  apr: '04',
  mai: '05',
  may: '05',
  jun: '06',
  jul: '07',
  ago: '08',
  aug: '08',
  set: '09',
  sep: '09',
  out: '10',
  oct: '10',
  nov: '11',
  dez: '12',
  dec: '12',
};

const KNOWN_PORTS = [
  'Santos',
  'Paranaguá',
  'Paranagua',
  'Itapoá',
  'Itapoa',
  'Navegantes',
  'Itajaí',
  'Itajai',
  'Rio Grande',
  'Itaguaí',
  'Itaguai',
  'Rio de Janeiro',
  'Suape',
  'Salvador',
  'Pecém',
  'Pecem',
  'Vitória',
  'Vitoria',
  'Manaus',
  'Imbituba',
  'São Francisco do Sul',
];

export function detectCarrier(text: string): CarrierName {
  const lower = text.toLowerCase();
  if (lower.includes('maersk') || lower.includes('maeu') || lower.includes('msku')) {
    return 'Maersk';
  }
  if (lower.includes('msc') || lower.includes('medu') || lower.includes('mscu') || lower.includes('mediterranean shipping')) {
    return 'MSC';
  }
  if (lower.includes('cma cgm') || lower.includes('cma-cgm') || lower.includes('cmau') || lower.includes('cmdu')) {
    return 'CMA CGM';
  }
  if (lower.includes('hapag') || lower.includes('hlcu') || lower.includes('hlag')) {
    return 'Hapag-Lloyd';
  }
  if (lower.includes('ocean network express') || lower.includes('one-line') || lower.includes('oney')) {
    return 'ONE';
  }
  if (lower.includes('cosco') || lower.includes('cosu')) {
    return 'COSCO';
  }
  if (lower.includes('evergreen') || lower.includes('eglv')) {
    return 'Evergreen';
  }
  if (lower.includes('hmm') || lower.includes('hyundai merchant')) {
    return 'HMM';
  }
  return 'Outro';
}

function normalizeDateToken(raw: string): string | null {
  const trimmed = raw.trim();

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const brMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (brMatch) {
    const [, d, m, y] = brMatch;
    const dayNum = Number(d);
    const monthNum = Number(m);
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
  }

  // DD-MMM-YYYY or DD MMM YYYY (e.g. 10-DEC-2026)
  const textMatch = trimmed.match(/^(\d{1,2})[-\s/]([a-zA-Z]{3})[-\s/](\d{4})$/);
  if (textMatch) {
    const [, d, mon, y] = textMatch;
    const m = MONTHS_MAP[mon.toLowerCase()];
    if (m) {
      return `${y}-${m}-${d.padStart(2, '0')}`;
    }
  }

  return null;
}

function normalizeContainerType(raw?: string): ContainerType {
  if (!raw) return '40HC';
  const upper = raw.toUpperCase().replace(/['"\s-]/g, '');
  if (upper.includes('40RF') || upper.includes('40RH') || upper.includes('40REEFER')) return '40RF';
  if (upper.includes('20RF') || upper.includes('20RH') || upper.includes('20REEFER')) return '20RF';
  if (upper.includes('40OT')) return '40OT';
  if (upper.includes('40FR')) return '40FR';
  if (upper.includes('40HC') || upper.includes('40HQ') || upper.includes('45G1') || upper.includes('40HIGH')) return '40HC';
  if (upper.includes('40DV') || upper.includes('40GP') || upper.includes('40DC') || upper.includes('40STD')) return '40DV';
  if (upper.includes('20DV') || upper.includes('20GP') || upper.includes('20DC') || upper.includes('20STD')) return '20DV';
  return '40HC';
}

function extractTiers(text: string): DemurrageTier[] | null {
  const tiers: DemurrageTier[] = [];
  const lines = text.split(/\r?\n/);

  for (const line of lines) {
    // e.g. "Dias 1-5: USD 145" or "Day 6 to 10 - $210" or "11+: USD 295/day"
    const rangeMatch = line.match(
      /(?:dias?|days?|faixa)?\s*(\d{1,2})\s*(?:-|a|to|ate|até)\s*(\d{1,2})[^\d$]*(?:USD|US\$|\$)\s*(\d{2,4})/i
    );
    if (rangeMatch) {
      tiers.push({
        fromDay: Number(rangeMatch[1]),
        toDay: Number(rangeMatch[2]),
        dailyRateUsd: Number(rangeMatch[3]),
      });
      continue;
    }

    const openMatch = line.match(
      /(?:dias?|days?|a partir do dia|from day)?\s*(\d{1,2})\s*(?:\+|ou mais|onwards|em diante)[^\d$]*(?:USD|US\$|\$)\s*(\d{2,4})/i
    );
    if (openMatch) {
      tiers.push({
        fromDay: Number(openMatch[1]),
        toDay: null,
        dailyRateUsd: Number(openMatch[2]),
      });
    }
  }

  return tiers.length >= 2 ? tiers.sort((a, b) => a.fromDay - b.fromDay) : null;
}

export function parseDocumentText(rawText: string): ParsedDocumentResult {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const highlights: string[] = [];

  // 1. Document Type Detection
  const emailSignals = [
    'from:',
    'de:',
    'subject:',
    'assunto:',
    'arrival notice',
    'aviso de chegada',
    'prezado',
    'dear customer',
    'demurrage',
    'prorrogação',
    'prorrogacao',
    'free time',
    'atracação',
  ];
  const blSignals = [
    'bill of lading',
    'conhecimento de embarque',
    'shipper',
    'consignee',
    'notify party',
    'port of loading',
    'port of discharge',
    'ocean vessel',
    'b/l no',
    'bl no',
  ];

  const emailScore = emailSignals.filter((s) => lower.includes(s)).length;
  const blScore = blSignals.filter((s) => lower.includes(s)).length;
  const documentType: 'BL' | 'EMAIL' =
    emailScore > blScore || (lower.includes('subject:') || lower.includes('assunto:'))
      ? 'EMAIL'
      : 'BL';

  // 2. Carrier
  const carrier = detectCarrier(text);
  if (carrier !== 'Outro') {
    highlights.push(`Armador identificado: ${carrier}`);
  }

  // 3. BL Number
  let blNumber: string | null = null;
  const blPatterns = [
    /(?:B\/L|BL|Bill of Lading|Conhecimento)\s*(?:No\.?|Number|Nº|N°|#|:)?\s*[:#-]?\s*([A-Z0-9]{6,18})/i,
    /\b((?:MAEU|MEDU|MSCU|CMDU|CMAU|HLCU|ONEY|COSU|EGLV)[A-Z0-9]{5,14})\b/i,
  ];
  for (const pat of blPatterns) {
    const m = text.match(pat);
    if (m && m[1]) {
      blNumber = m[1].toUpperCase();
      break;
    }
  }
  if (blNumber) {
    highlights.push(`BL localizado: ${blNumber}`);
  }

  // 4. Containers (ISO 6346: 4 letters ending in U/J/Z + 7 digits)
  const containerMatches = [...text.matchAll(/\b([A-Z]{3}[UJZ]\d{7})\b/gi)];
  const uniqueContainers = new Map<string, ContainerType>();

  for (const match of containerMatches) {
    const code = match[1].toUpperCase();
    const idx = match.index ?? 0;
    const contextSlice = text.slice(Math.max(0, idx - 20), Math.min(text.length, idx + 45));
    const typeMatch = contextSlice.match(/\b(20\s*['"]?\s*(?:DV|GP|DC|RF|RH|STD|REEFER)|40\s*['"]?\s*(?:HC|HQ|DV|GP|DC|RF|RH|OT|FR|STD|HIGH|REEFER))\b/i);
    const cType = normalizeContainerType(typeMatch?.[1]);
    if (!uniqueContainers.has(code)) {
      uniqueContainers.set(code, cType);
    }
  }

  // Fallback: if document mentions container type globally (e.g. "1x40'HC")
  const globalTypeMatch = text.match(/\b(20\s*['"]?\s*(?:DV|GP|RF|RH)|40\s*['"]?\s*(?:HC|HQ|DV|GP|RF|RH|OT|FR))\b/i);
  const globalType = globalTypeMatch ? normalizeContainerType(globalTypeMatch[1]) : null;

  const containers = Array.from(uniqueContainers.entries()).map(([containerNumber, cType]) => ({
    containerNumber,
    containerType: cType === '40HC' && globalType ? globalType : cType,
  }));

  if (containers.length > 0) {
    highlights.push(
      `${containers.length} contêiner(es) ISO detectado(s): ${containers.map((c) => `${c.containerNumber} (${c.containerType})`).join(', ')}`
    );
  }

  // 5. Vessel
  let vessel: string | null = null;
  const vesselMatch = text.match(
    /(?:Vessel|Ocean Vessel|Navio|M\/V|VSL)\s*[:/-]?\s*([A-Z0-9][A-Z0-9\s.-]{2,32}?)(?:\r?\n|Voyage|Viagem|POD|Port|,|$)/i
  );
  if (vesselMatch && vesselMatch[1]) {
    vessel = vesselMatch[1].trim();
  }

  // 6. Port of Discharge
  let portOfDischarge: string | null = null;
  const podMatch = text.match(
    /(?:Port of Discharge|POD|Porto de Descarga|Destino)\s*[:/-]?\s*([A-ZÀ-Úa-zà-ú\s-]{3,30}?)(?:\r?\n|,|Brasil|Brazil|$)/i
  );
  if (podMatch && podMatch[1]) {
    portOfDischarge = podMatch[1].trim();
  } else {
    for (const port of KNOWN_PORTS) {
      if (lower.includes(port.toLowerCase())) {
        portOfDischarge = port;
        break;
      }
    }
  }

  // 7. Importer / Consignee
  let importer: string | null = null;
  const impMatch = text.match(
    /(?:Consignee|Importador|Importer|Cliente)\s*[:/-]?\s*([A-ZÀ-Ú0-9][A-ZÀ-Úa-zà-ú0-9\s.&,-]{2,45}?)(?:\r?\n|CNPJ|$)/i
  );
  if (impMatch && impMatch[1]) {
    importer = impMatch[1].trim();
  }

  // 8. ATA / ETA / Discharge date
  let ata: string | null = null;
  let isEta = false;

  const ataPattern = /(?:ATA|Actual Arrival|Data de Atracação|Atraca[çc][ãa]o|Discharge Date|Descarga)\s*[:/-]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4}|\d{1,2}[-\s/][A-Za-z]{3}[-\s/]\d{4})/i;
  const etaPattern = /(?:ETA|New ETA|Novo ETA|Previs[ãa]o de Chegada|Estimated Arrival)\s*[:/-]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4}|\d{1,2}[-\s/][A-Za-z]{3}[-\s/]\d{4})/i;

  const ataMatch = text.match(ataPattern);
  const etaMatch = text.match(etaPattern);

  if (ataMatch && ataMatch[1]) {
    ata = normalizeDateToken(ataMatch[1]);
    isEta = false;
    if (ata) highlights.push(`Data de atracação/descarga (ATA): ${ata}`);
  } else if (etaMatch && etaMatch[1]) {
    ata = normalizeDateToken(etaMatch[1]);
    isEta = true;
    if (ata) highlights.push(`Previsão de chegada (ETA): ${ata}`);
  }

  // 9. Free Time
  let freeTimeDays: number | null = null;
  const ftPatterns = [
    /(?:free\s*time|ft|prazo livre|isenção)[^\d\n]{0,25}(\d{1,2})\s*(?:days|dias|d\b)/i,
    /(?:extended to|prorrogado para|estendido para|concedidos)\s*(\d{1,2})\s*(?:days|dias)/i,
    /(\d{1,2})\s*(?:days|dias)\s*(?:of\s*)?(?:free\s*time|demurrage free)/i,
  ];
  for (const pat of ftPatterns) {
    const m = text.match(pat);
    if (m && m[1]) {
      freeTimeDays = Number(m[1]);
      highlights.push(`Free Time identificado: ${freeTimeDays} dias`);
      break;
    }
  }

  // 10. Demurrage Tiers
  const tiers = extractTiers(text);
  if (tiers) {
    highlights.push(`Tabela progressiva de demurrage extraída (${tiers.length} faixas)`);
  }

  // 11. Detected Action
  let detectedAction: ParsedDocumentResult['detectedAction'] = 'GENERIC';
  if (documentType === 'BL') {
    detectedAction = 'NEW_BL';
  } else if (lower.includes('prorroga') || lower.includes('extension') || lower.includes('extended')) {
    detectedAction = 'FREE_TIME_EXTENSION';
  } else if (lower.includes('eta') && (lower.includes('altera') || lower.includes('update') || lower.includes('delay') || lower.includes('atraso') || lower.includes('novo'))) {
    detectedAction = 'ETA_UPDATE';
  } else if (lower.includes('arrival notice') || lower.includes('aviso de chegada')) {
    detectedAction = 'ARRIVAL_NOTICE';
  } else if (lower.includes('demurrage') || lower.includes('vencimento') || lower.includes('expir')) {
    detectedAction = 'DEMURRAGE_WARNING';
  }

  let confidence = 40;
  if (carrier !== 'Outro') confidence += 15;
  if (blNumber) confidence += 15;
  if (containers.length > 0) confidence += 15;
  if (ata) confidence += 10;
  if (freeTimeDays !== null) confidence += 5;

  return {
    documentType,
    confidence: Math.min(99, confidence),
    carrier,
    blNumber,
    vessel,
    portOfDischarge,
    importer,
    ata,
    isEta,
    freeTimeDays,
    containers,
    tiers,
    detectedAction,
    highlights,
  };
}

export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf')) {
    const pdfjsLib = await import('pdfjs-dist');
    // Use worker from CDN or inline fallback
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();

    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ');
      pages.push(strings);
    }
    return pages.join('\n');
  }

  return await file.text();
}
