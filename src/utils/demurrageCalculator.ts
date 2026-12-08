import type {
  AppSettings,
  CarrierName,
  ContainerMetrics,
  ContainerRecord,
  ContainerType,
  DemurrageTier,
  RiskLevel,
} from '../types/demurrage';

export function isReefer(type: ContainerType): boolean {
  return type === '20RF' || type === '40RF';
}

export function getDefaultTiers(
  carrier: CarrierName,
  type: ContainerType
): DemurrageTier[] {
  const reefer = isReefer(type);
  const is40 = type.startsWith('40');

  if (reefer) {
    return [
      { fromDay: 1, toDay: 4, dailyRateUsd: is40 ? 290 : 240 },
      { fromDay: 5, toDay: 8, dailyRateUsd: is40 ? 375 : 310 },
      { fromDay: 9, toDay: null, dailyRateUsd: is40 ? 480 : 395 },
    ];
  }

  switch (carrier) {
    case 'Maersk':
      return [
        { fromDay: 1, toDay: 5, dailyRateUsd: is40 ? 145 : 105 },
        { fromDay: 6, toDay: 10, dailyRateUsd: is40 ? 210 : 155 },
        { fromDay: 11, toDay: null, dailyRateUsd: is40 ? 295 : 220 },
      ];
    case 'MSC':
      return [
        { fromDay: 1, toDay: 5, dailyRateUsd: is40 ? 150 : 110 },
        { fromDay: 6, toDay: 10, dailyRateUsd: is40 ? 225 : 165 },
        { fromDay: 11, toDay: null, dailyRateUsd: is40 ? 310 : 235 },
      ];
    case 'CMA CGM':
      return [
        { fromDay: 1, toDay: 4, dailyRateUsd: is40 ? 140 : 100 },
        { fromDay: 5, toDay: 9, dailyRateUsd: is40 ? 205 : 150 },
        { fromDay: 10, toDay: null, dailyRateUsd: is40 ? 285 : 210 },
      ];
    case 'Hapag-Lloyd':
      return [
        { fromDay: 1, toDay: 5, dailyRateUsd: is40 ? 155 : 115 },
        { fromDay: 6, toDay: 10, dailyRateUsd: is40 ? 230 : 170 },
        { fromDay: 11, toDay: null, dailyRateUsd: is40 ? 320 : 240 },
      ];
    default:
      return [
        { fromDay: 1, toDay: 5, dailyRateUsd: is40 ? 135 : 95 },
        { fromDay: 6, toDay: 10, dailyRateUsd: is40 ? 195 : 145 },
        { fromDay: 11, toDay: null, dailyRateUsd: is40 ? 275 : 205 },
      ];
  }
}

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateStr: string, days: number): string {
  const d = parseISODate(dateStr);
  d.setDate(d.getDate() + days);
  return formatISODate(d);
}

export function diffDaysISO(fromStr: string, toStr: string): number {
  const a = parseISODate(fromStr);
  const b = parseISODate(toStr);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function getRateForOverdueDay(
  tiers: DemurrageTier[],
  overdueDay: number
): number {
  if (overdueDay <= 0 || tiers.length === 0) return 0;
  const sorted = [...tiers].sort((a, b) => a.fromDay - b.fromDay);
  for (const tier of sorted) {
    if (
      overdueDay >= tier.fromDay &&
      (tier.toDay === null || overdueDay <= tier.toDay)
    ) {
      return tier.dailyRateUsd;
    }
  }
  return sorted[sorted.length - 1].dailyRateUsd;
}

export function calculateCostForOverdueDays(
  tiers: DemurrageTier[],
  totalOverdueDays: number
): number {
  if (totalOverdueDays <= 0) return 0;
  let total = 0;
  for (let day = 1; day <= totalOverdueDays; day++) {
    total += getRateForOverdueDay(tiers, day);
  }
  return total;
}

export function calculateContainerMetrics(
  container: ContainerRecord,
  settings: AppSettings,
  referenceDateISO: string = formatISODate(new Date())
): ContainerMetrics {
  // Free time typically starts on discharge day (ATA) and lasts freeTimeDays.
  // Deadline = ATA + (freeTimeDays - 1) or ATA + freeTimeDays depending on carrier;
  // Standard Brazilian port practice: ATA + freeTimeDays - 1 inclusive, or ATA + freeTimeDays.
  // Using ATA + freeTimeDays - 1 as last free day when freeTimeDays >= 1.
  const offset = Math.max(0, container.freeTimeDays - 1);
  const deadlineDate = addDaysISO(container.ata, offset);

  const tier1Rate = getRateForOverdueDay(container.tiers, 1);

  if (container.status === 'returned') {
    const returnRef = container.returnedAt || referenceDateISO;
    const overdueAtReturn = Math.max(0, diffDaysISO(deadlineDate, returnRef));
    const accumulatedCostUsd = calculateCostForOverdueDays(
      container.tiers,
      overdueAtReturn
    );
    // Estimated savings: 5 days of tier 1 avoided if returned on time
    const savedCostUsd = overdueAtReturn === 0 ? tier1Rate * 5 : 0;
    return {
      deadlineDate,
      daysRemaining: 0,
      overdueDays: overdueAtReturn,
      riskLevel: 'returned',
      currentDailyRateUsd: 0,
      nextTierRateUsd: tier1Rate,
      accumulatedCostUsd,
      projected7DaysUsd: accumulatedCostUsd,
      projected14DaysUsd: accumulatedCostUsd,
      savedCostUsd,
    };
  }

  const daysRemaining = diffDaysISO(referenceDateISO, deadlineDate);
  const overdueDays = daysRemaining < 0 ? Math.abs(daysRemaining) : 0;

  let riskLevel: RiskLevel = 'safe';
  if (overdueDays > 0) {
    riskLevel = 'overdue';
  } else if (daysRemaining <= settings.criticalThresholdDays) {
    riskLevel = 'critical';
  } else if (daysRemaining <= settings.warningThresholdDays) {
    riskLevel = 'warning';
  }

  const currentDailyRateUsd =
    overdueDays > 0
      ? getRateForOverdueDay(container.tiers, overdueDays)
      : daysRemaining === 0
      ? tier1Rate
      : 0;

  const accumulatedCostUsd = calculateCostForOverdueDays(
    container.tiers,
    overdueDays
  );

  // Projection if NOT returned in the next 7 or 14 days from referenceDateISO
  const futureDate7 = addDaysISO(referenceDateISO, 7);
  const overdueAt7 = Math.max(0, diffDaysISO(deadlineDate, futureDate7));
  const projected7DaysUsd = calculateCostForOverdueDays(
    container.tiers,
    overdueAt7
  );

  const futureDate14 = addDaysISO(referenceDateISO, 14);
  const overdueAt14 = Math.max(0, diffDaysISO(deadlineDate, futureDate14));
  const projected14DaysUsd = calculateCostForOverdueDays(
    container.tiers,
    overdueAt14
  );

  return {
    deadlineDate,
    daysRemaining,
    overdueDays,
    riskLevel,
    currentDailyRateUsd,
    nextTierRateUsd: tier1Rate,
    accumulatedCostUsd,
    projected7DaysUsd,
    projected14DaysUsd,
    savedCostUsd: 0,
  };
}

export interface DailyProjectionPoint {
  date: string;
  label: string;
  dailyRiskUsd: number;
  cumulativeRiskUsd: number;
  containersInDemurrage: number;
}

export function build14DayProjection(
  containers: ContainerRecord[],
  settings: AppSettings,
  referenceDateISO: string = formatISODate(new Date())
): DailyProjectionPoint[] {
  const active = containers.filter((c) => c.status === 'active');
  const points: DailyProjectionPoint[] = [];

  for (let offset = 0; offset <= 14; offset++) {
    const targetDate = addDaysISO(referenceDateISO, offset);
    const [, month, day] = targetDate.split('-');
    let dailyRiskUsd = 0;
    let cumulativeRiskUsd = 0;
    let containersInDemurrage = 0;

    for (const c of active) {
      const m = calculateContainerMetrics(c, settings, targetDate);
      if (m.overdueDays > 0) {
        containersInDemurrage += 1;
        dailyRiskUsd += getRateForOverdueDay(c.tiers, m.overdueDays);
        cumulativeRiskUsd += m.accumulatedCostUsd;
      }
    }

    points.push({
      date: targetDate,
      label: `${day}/${month}`,
      dailyRiskUsd,
      cumulativeRiskUsd,
      containersInDemurrage,
    });
  }

  return points;
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatBrl(amountUsd: number, rate: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(amountUsd * rate);
}

export function formatDateBR(dateISO: string): string {
  const [y, m, d] = dateISO.split('-');
  if (!y || !m || !d) return dateISO;
  return `${d}/${m}/${y}`;
}
