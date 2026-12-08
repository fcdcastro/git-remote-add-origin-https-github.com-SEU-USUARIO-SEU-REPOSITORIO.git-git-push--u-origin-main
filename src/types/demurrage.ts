export type CarrierName =
  | 'Maersk'
  | 'MSC'
  | 'CMA CGM'
  | 'Hapag-Lloyd'
  | 'ONE'
  | 'COSCO'
  | 'Evergreen'
  | 'HMM'
  | 'Outro';

export type ContainerType =
  | '20DV'
  | '40DV'
  | '40HC'
  | '20RF'
  | '40RF'
  | '40OT'
  | '40FR';

export interface DemurrageTier {
  fromDay: number;
  toDay: number | null; // null means open-ended (e.g., 11+)
  dailyRateUsd: number;
}

export interface SourceDocument {
  id: string;
  type: 'BL' | 'EMAIL';
  title: string;
  receivedAt: string;
  rawText: string;
  extractedSummary: string[];
}

export interface ContainerRecord {
  id: string;
  containerNumber: string;
  containerType: ContainerType;
  blNumber: string;
  carrier: CarrierName;
  vessel: string;
  portOfDischarge: string;
  importer: string;
  ata: string; // YYYY-MM-DD (data de atracação/descarga)
  isEta: boolean;
  freeTimeDays: number;
  tiers: DemurrageTier[];
  status: 'active' | 'returned';
  returnedAt?: string;
  notes?: string;
  sourceDocuments: SourceDocument[];
}

export type RiskLevel = 'overdue' | 'critical' | 'warning' | 'safe' | 'returned';

export interface ContainerMetrics {
  deadlineDate: string; // YYYY-MM-DD
  daysRemaining: number; // negative if overdue
  overdueDays: number; // 0 if not overdue
  riskLevel: RiskLevel;
  currentDailyRateUsd: number; // active rate if overdue, or next-day rate if on/near deadline
  nextTierRateUsd: number; // tier 1 rate if still in free time
  accumulatedCostUsd: number;
  projected7DaysUsd: number;
  projected14DaysUsd: number;
  savedCostUsd: number; // estimated savings if returned within free time
}

export interface AlertItem {
  id: string;
  containerId: string;
  containerNumber: string;
  blNumber: string;
  carrier: CarrierName;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  dailyRiskUsd: number;
  timestamp: string;
  read: boolean;
}

export interface AppSettings {
  usdToBrl: number;
  criticalThresholdDays: number;
  warningThresholdDays: number;
}

export interface ParsedDocumentResult {
  documentType: 'BL' | 'EMAIL';
  confidence: number;
  carrier: CarrierName;
  blNumber: string | null;
  vessel: string | null;
  portOfDischarge: string | null;
  importer: string | null;
  ata: string | null;
  isEta: boolean;
  freeTimeDays: number | null;
  containers: Array<{
    containerNumber: string;
    containerType: ContainerType;
  }>;
  tiers: DemurrageTier[] | null;
  detectedAction:
    | 'NEW_BL'
    | 'ARRIVAL_NOTICE'
    | 'FREE_TIME_EXTENSION'
    | 'ETA_UPDATE'
    | 'DEMURRAGE_WARNING'
    | 'GENERIC';
  highlights: string[];
}
