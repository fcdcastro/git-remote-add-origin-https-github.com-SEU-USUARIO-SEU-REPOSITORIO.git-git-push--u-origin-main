import type { AppSettings, ContainerRecord } from '../types/demurrage';
import { addDaysISO, formatISODate, getDefaultTiers } from '../utils/demurrageCalculator';

export const DEFAULT_SETTINGS: AppSettings = {
  usdToBrl: 5.75,
  criticalThresholdDays: 2,
  warningThresholdDays: 5,
};

export function createInitialContainers(
  todayISO: string = formatISODate(new Date())
): ContainerRecord[] {
  return [
    {
      id: 'cnt-1',
      containerNumber: 'MSCU4829104',
      containerType: '40HC',
      blNumber: 'MEDU90481273',
      carrier: 'MSC',
      vessel: 'MSC ANNA',
      portOfDischarge: 'Santos',
      importer: 'TechBrasil Importações Ltda',
      ata: addDaysISO(todayISO, -10),
      isEta: false,
      freeTimeDays: 7,
      tiers: getDefaultTiers('MSC', '40HC'),
      status: 'active',
      notes: 'Canal Vermelho no Siscomex — aguardando conferência aduaneira.',
      sourceDocuments: [
        {
          id: 'doc-1',
          type: 'BL',
          title: 'BL MEDU90481273.pdf',
          receivedAt: addDaysISO(todayISO, -14),
          rawText:
            'BILL OF LADING\nB/L No: MEDU90481273\nCarrier: MSC\nVessel: MSC ANNA\nPort of Discharge: Santos\nConsignee: TechBrasil Importações Ltda\nContainer: MSCU4829104 40HC\nFree Time: 7 days',
          extractedSummary: [
            'Armador: MSC',
            'BL: MEDU90481273',
            'Contêiner: MSCU4829104 (40HC)',
            'Free Time: 7 dias',
          ],
        },
      ],
    },
    {
      id: 'cnt-2',
      containerNumber: 'MAEU7731920',
      containerType: '40RF',
      blNumber: 'MAEU263849102',
      carrier: 'Maersk',
      vessel: 'MAERSK LABREA',
      portOfDischarge: 'Itapoá',
      importer: 'FrioSul Alimentos S.A.',
      ata: addDaysISO(todayISO, -5),
      isEta: false,
      freeTimeDays: 6,
      tiers: getDefaultTiers('Maersk', '40RF'),
      status: 'active',
      notes: 'Carga refrigerada (-18°C). Prioridade máxima de desova e devolução.',
      sourceDocuments: [
        {
          id: 'doc-2',
          type: 'EMAIL',
          title: 'Aviso de Chegada - BL MAEU263849102',
          receivedAt: addDaysISO(todayISO, -6),
          rawText:
            'From: imp.br@maersk.com\nSubject: Arrival Notice - B/L MAEU263849102\nVessel: MAERSK LABREA\nPort of Discharge: Itapoá\nContainer: MAEU7731920 40RF\nFree Time: 6 days',
          extractedSummary: [
            'Armador: Maersk',
            'BL: MAEU263849102',
            'Reefer 40RF detectado (tarifa elevada)',
            'Free Time: 6 dias',
          ],
        },
      ],
    },
    {
      id: 'cnt-3',
      containerNumber: 'CMAU5519203',
      containerType: '40HC',
      blNumber: 'CMDU77120394',
      carrier: 'CMA CGM',
      vessel: 'CMA CGM BRAZIL',
      portOfDischarge: 'Paranaguá',
      importer: 'Veloce Autopeças S.A.',
      ata: addDaysISO(todayISO, -7),
      isEta: false,
      freeTimeDays: 10,
      tiers: getDefaultTiers('CMA CGM', '40HC'),
      status: 'active',
      notes: 'DI registrada; aguardando liberação de MAPA.',
      sourceDocuments: [
        {
          id: 'doc-3',
          type: 'BL',
          title: 'BL CMDU77120394.pdf',
          receivedAt: addDaysISO(todayISO, -12),
          rawText:
            'BILL OF LADING\nB/L No: CMDU77120394\nCarrier: CMA CGM\nVessel: CMA CGM BRAZIL\nPort of Discharge: Paranaguá\nContainer: CMAU5519203 40HC\nFree Time: 10 days',
          extractedSummary: [
            'Armador: CMA CGM',
            'BL: CMDU77120394',
            'Free Time: 10 dias',
          ],
        },
      ],
    },
    {
      id: 'cnt-4',
      containerNumber: 'HLCU9920145',
      containerType: '20DV',
      blNumber: 'HLCUSS126094812',
      carrier: 'Hapag-Lloyd',
      vessel: 'MONTE PASCOAL',
      portOfDischarge: 'Santos',
      importer: 'Química Paulista Ind.',
      ata: addDaysISO(todayISO, -12),
      isEta: false,
      freeTimeDays: 14,
      tiers: getDefaultTiers('Hapag-Lloyd', '20DV'),
      status: 'active',
      notes: 'Carga química perigosa (IMO 8). Agendar transporte especializado.',
      sourceDocuments: [],
    },
    {
      id: 'cnt-5',
      containerNumber: 'ONEY3049581',
      containerType: '40HC',
      blNumber: 'ONEYSAO8841209',
      carrier: 'ONE',
      vessel: 'ONE APUS',
      portOfDischarge: 'Navegantes',
      importer: 'GlobalTextil Comércio Exterior',
      ata: addDaysISO(todayISO, -3),
      isEta: false,
      freeTimeDays: 14,
      tiers: getDefaultTiers('ONE', '40HC'),
      status: 'active',
      sourceDocuments: [],
    },
    {
      id: 'cnt-6',
      containerNumber: 'COSU6182930',
      containerType: '40DV',
      blNumber: 'COSU6391827465',
      carrier: 'COSCO',
      vessel: 'COSCO SHIPPING VOLGA',
      portOfDischarge: 'Rio Grande',
      importer: 'AgroMáquinas Sul Ltda',
      ata: addDaysISO(todayISO, -1),
      isEta: true,
      freeTimeDays: 12,
      tiers: getDefaultTiers('COSCO', '40DV'),
      status: 'active',
      sourceDocuments: [],
    },
    {
      id: 'cnt-7',
      containerNumber: 'MSKU9012384',
      containerType: '40HC',
      blNumber: 'MAEU910283746',
      carrier: 'Maersk',
      vessel: 'MAERSK LIMA',
      portOfDischarge: 'Santos',
      importer: 'TechBrasil Importações Ltda',
      ata: addDaysISO(todayISO, -16),
      isEta: false,
      freeTimeDays: 10,
      tiers: getDefaultTiers('Maersk', '40HC'),
      status: 'returned',
      returnedAt: addDaysISO(todayISO, -8),
      notes: 'Devolvido vazio no depot Santos dentro do prazo.',
      sourceDocuments: [],
    },
  ];
}

export interface SampleDocumentPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  content: string;
}

export function getSampleDocuments(
  todayISO: string = formatISODate(new Date())
): SampleDocumentPreset[] {
  return [
    {
      id: 'sample-bl-hapag',
      label: 'BL Hapag-Lloyd (Novo Embarque)',
      badge: 'BL',
      description: 'Conhecimento de Embarque com 2 contêineres 40HC e 10 dias de Free Time.',
      content: `BILL OF LADING - ORIGINAL
Carrier: Hapag-Lloyd AG
B/L No: HLCUSS261209871
Ocean Vessel: MONTE SARMIENTO
Port of Loading: Hamburg, Germany
Port of Discharge: Santos, Brazil
Consignee: IndusMetal Brasil S.A.
Discharge Date / ATA: ${addDaysISO(todayISO, -8)}

Container(s):
- HLCU8841209 40'HC / 24,100 KGS
- HLCU8841214 40'HC / 23,850 KGS

Remarks: Agreed Demurrage Free Time: 10 days from discharge.
Tariff:
Dias 1-5: USD 155/day
Dias 6-10: USD 230/day
11+: USD 320/day`,
    },
    {
      id: 'sample-email-maersk-eta',
      label: 'E-mail Maersk (Aviso de Chegada Reefer)',
      badge: 'E-MAIL',
      description: 'Arrival Notice de carga refrigerada com Free Time reduzido (5 dias).',
      content: `From: customer.service@maersk.com
To: comex@friosul.com.br
Subject: Arrival Notice & Free Time Alert - B/L MAEU263849102

Prezado cliente,
Informamos a chegada do navio MAERSK LABREA no porto de Itapoá.
B/L Number: MAEU263849102
Consignee: FrioSul Alimentos S.A.
Container: MAEU7731920 40RF
ATA (Actual Arrival): ${addDaysISO(todayISO, -4)}
Free Time: 5 days

Após o vencimento do free time, aplicam-se as tarifas diárias:
Days 1-4: USD 290
Days 5-8: USD 375
9+: USD 480`,
    },
    {
      id: 'sample-email-msc-ext',
      label: 'E-mail MSC (Prorrogação de Free Time)',
      badge: 'E-MAIL',
      description: 'Confirmação de extensão de Free Time para 14 dias no BL MEDU90481273.',
      content: `From: br.demurrage@msc.com
Subject: Free Time Extension Approved - BL MEDU90481273

Dear Customer,
Conforme solicitação, confirmamos a prorrogação do Free Time para o processo abaixo:
B/L: MEDU90481273
Container: MSCU4829104 40HC
Port of Discharge: Santos
Free Time prorrogado para 14 dias a contar da atracação.

Atenciosamente,
MSC Mediterranean Shipping Company`,
    },
    {
      id: 'sample-bl-evergreen',
      label: 'BL Evergreen (Chegada Prevista ETA)',
      badge: 'BL',
      description: 'Novo BL com ETA futuro para monitoramento preventivo.',
      content: `EVERGREEN LINE - BILL OF LADING
BL No: EGLV1492837461
Vessel: EVER GIVEN
Port of Discharge: Paranaguá
Importer: EletroSul Importação Ltda
ETA: ${addDaysISO(todayISO, 3)}
Container: EGHU4491028 40HC
Free Time: 12 days`,
    },
  ];
}
