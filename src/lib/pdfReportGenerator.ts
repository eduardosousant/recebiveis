import { Client, MonthlyClosing, ProviderProfile, ServiceEntry } from '../types';
import { formatCurrency, formatDate, formatDocument, formatMonthYear, formatPhone } from './formatters';

export interface CompiledReceivablesReport {
  reportId: string;
  generatedAt: string;
  referenceMonth: string;
  referenceMonthFormatted: string;
  closingDateFormatted: string;
  provider: ProviderProfile;
  client: Client;
  closing: MonthlyClosing;
  services: ServiceEntry[];
  summary: {
    fixedRateAmount: number;
    servicesAmount: number;
    totalAmount: number;
    totalServicesCount: number;
    totalDeliverablesCount: number;
  };
}

/**
 * Compiles services and metadata for a client's monthly closing
 */
export function compileReceivablesData(
  closing: MonthlyClosing,
  client: Client,
  allServices: ServiceEntry[],
  provider: ProviderProfile
): CompiledReceivablesReport {
  // Filter services associated with this closing or matching client & month
  const services = allServices.filter(s => 
    closing.serviceIds.includes(s.id) || s.monthlyClosingId === closing.id
  );

  const deliverablesCount = services.reduce(
    (acc, s) => acc + (s.attachments ? s.attachments.length : 0),
    0
  );

  return {
    reportId: `REL-${closing.referenceMonth.replace('-', '')}-${client.id.slice(-4).toUpperCase()}`,
    generatedAt: new Date().toISOString(),
    referenceMonth: closing.referenceMonth,
    referenceMonthFormatted: formatMonthYear(closing.referenceMonth),
    closingDateFormatted: formatDate(closing.closingDate),
    provider,
    client,
    closing,
    services,
    summary: {
      fixedRateAmount: closing.fixedRateAmount || 0,
      servicesAmount: closing.servicesAmount || 0,
      totalAmount: closing.totalAmount || 0,
      totalServicesCount: services.length,
      totalDeliverablesCount: deliverablesCount,
    },
  };
}

/**
 * Triggers native browser print dialog configured for clean vector PDF saving
 */
export function printReceivablesReport(): void {
  window.print();
}

/**
 * Generates and downloads a clean standalone printable HTML/PDF package for offline archiving
 */
export function downloadReportAsHtmlFile(report: CompiledReceivablesReport): void {
  const fileName = `Relatorio_Recebiveis_${report.client.tradeName.replace(/\s+/g, '_')}_${report.referenceMonth}.html`;
  
  const htmlContent = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Relatório de Recebíveis - ${report.client.tradeName} (${report.referenceMonthFormatted})</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Plus Jakarta Sans', sans-serif; color: #1e293b; background: #ffffff; padding: 40px; font-size: 13px; line-height: 1.5; }
    .mono { font-family: 'JetBrains Mono', monospace; font-variant-numeric: tabular-nums; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 24px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: -0.5px; }
    .badge { font-size: 11px; font-weight: 600; padding: 4px 8px; background: #f1f5f9; border-radius: 4px; display: inline-block; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-bottom: 28px; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 16px; }
    .card-title { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px; margin-bottom: 10px; }
    .data-row { margin-bottom: 6px; display: flex; }
    .data-label { color: #64748b; width: 110px; flex-shrink: 0; font-size: 12px; }
    .data-val { font-weight: 500; color: #0f172a; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th { text-align: left; padding: 10px 12px; background: #0f172a; color: #ffffff; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
    td { padding: 12px; border-bottom: 1px solid #e2e8f0; font-size: 12px; vertical-align: top; }
    .text-right { text-align: right; }
    .total-box { margin-left: auto; width: 340px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 16px; margin-bottom: 30px; }
    .total-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 12px; }
    .total-grand { border-top: 2px solid #0f172a; margin-top: 8px; padding-top: 8px; font-size: 15px; font-weight: 700; color: #0f172a; }
    .payment-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 18px; margin-bottom: 24px; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; margin-top: 48px; padding-top: 24px; }
    .sign-line { border-top: 1px solid #94a3b8; text-align: center; padding-top: 8px; font-size: 11px; color: #475569; }
    @media print {
      body { padding: 0; }
      @page { margin: 1.5cm; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">${report.provider.tradeName}</div>
      <div style="font-size: 11px; color: #475569; margin-top: 4px;">
        ${report.provider.businessName} · CNPJ: ${formatDocument(report.provider.cnpj)}<br>
        ${report.provider.address} · ${report.provider.email}
      </div>
    </div>
    <div style="text-align: right;">
      <div class="badge mono">RELATÓRIO DE RECEBÍVEIS: ${report.reportId}</div>
      <div style="font-size: 12px; font-weight: 600; margin-top: 8px; color: #0f172a;">
        Período: ${report.referenceMonthFormatted}
      </div>
      <div style="font-size: 11px; color: #64748b;">
        Data de Fechamento: ${report.closingDateFormatted}
      </div>
    </div>
  </div>

  <div class="grid-2">
    <div class="card">
      <div class="card-title">Tomador dos Serviços (Cliente)</div>
      <div class="data-row"><span class="data-label">Razão Social:</span><span class="data-val">${report.client.businessName}</span></div>
      <div class="data-row"><span class="data-label">Nome Fantasia:</span><span class="data-val">${report.client.tradeName}</span></div>
      <div class="data-row"><span class="data-label">CNPJ/CPF:</span><span class="data-val mono">${formatDocument(report.client.document)}</span></div>
      <div class="data-row"><span class="data-label">E-mail Fin.:</span><span class="data-val">${report.client.financialEmail}</span></div>
      <div class="data-row"><span class="data-label">WhatsApp:</span><span class="data-val">${formatPhone(report.client.phone)}</span></div>
    </div>

    <div class="card">
      <div class="card-title">Regime de Faturamento</div>
      <div class="data-row"><span class="data-label">Modelo:</span><span class="data-val">${
        report.client.billingModel === 'FIXED_MONTHLY' ? 'Fixo Recorrente' :
        report.client.billingModel === 'ON_DEMAND' ? 'Sob Demanda / Horas' : 'Misto (Fixo + Demandas)'
      }</span></div>
      <div class="data-row"><span class="data-label">Dia Fechamento:</span><span class="data-val mono">Todo dia ${report.client.closingDay}</span></div>
      ${report.summary.fixedRateAmount > 0 ? `
      <div class="data-row"><span class="data-label">Retainer Fixo:</span><span class="data-val mono">${formatCurrency(report.summary.fixedRateAmount)}</span></div>
      ` : ''}
      <div class="data-row"><span class="data-label">Status Fechamento:</span><span class="data-val">${report.closing.status}</span></div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width: 15%;">Data</th>
        <th style="width: 25%;">Categoria</th>
        <th style="width: 45%;">Descrição do Serviço Executado & Entregáveis</th>
        <th style="width: 15%; text-align: right;">Valor</th>
      </tr>
    </thead>
    <tbody>
      ${report.summary.fixedRateAmount > 0 ? `
      <tr>
        <td class="mono">${report.closingDateFormatted}</td>
        <td><strong>Honorário Recorrente</strong></td>
        <td>
          <strong>Retainer Mensal de Consultoria e Disponibilidade Técnica</strong><br>
          <span style="font-size: 11px; color: #64748b;">Sustentação acordada em contrato mensal (Ciclo ${report.referenceMonthFormatted}).</span>
        </td>
        <td class="mono text-right font-bold">${formatCurrency(report.summary.fixedRateAmount)}</td>
      </tr>
      ` : ''}
      ${report.services.map(s => `
      <tr>
        <td class="mono">${formatDate(s.executionDate)}</td>
        <td><span style="color: #0f172a; font-weight: 500;">${s.category}</span></td>
        <td>
          <strong>${s.title}</strong><br>
          <span style="color: #475569; font-size: 11px;">${s.description}</span>
          ${s.attachments && s.attachments.length > 0 ? `
            <div style="margin-top: 4px; font-size: 11px; color: #2563eb;">
              Anexo(s): ${s.attachments.map(a => a.name).join(', ')}
            </div>
          ` : ''}
        </td>
        <td class="mono text-right">${formatCurrency(s.amount)}</td>
      </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="total-box">
    ${report.summary.fixedRateAmount > 0 ? `
    <div class="total-row">
      <span style="color: #64748b;">Honorário Mensal Fixo:</span>
      <span class="mono">${formatCurrency(report.summary.fixedRateAmount)}</span>
    </div>
    ` : ''}
    <div class="total-row">
      <span style="color: #64748b;">Serviços por Demanda (${report.services.length}):</span>
      <span class="mono">${formatCurrency(report.summary.servicesAmount)}</span>
    </div>
    <div class="total-row total-grand">
      <span>TOTAL A FATURAR:</span>
      <span class="mono">${formatCurrency(report.summary.totalAmount)}</span>
    </div>
  </div>

  <div class="payment-box">
    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #1e40af; margin-bottom: 8px;">
      Instruções e Dados Bancários para Liquidação
    </div>
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 12px;">
      <div>
        <strong>Favorecido:</strong> ${report.provider.businessName}<br>
        <strong>CNPJ:</strong> <span class="mono">${formatDocument(report.provider.cnpj)}</span><br>
        <strong>Banco:</strong> ${report.provider.bankName}
      </div>
      <div>
        <strong>Agência:</strong> <span class="mono">${report.provider.bankAgency}</span> | <strong>Conta:</strong> <span class="mono">${report.provider.bankAccount}</span><br>
        <strong>Chave PIX (${report.provider.pixKeyType}):</strong> <span class="mono" style="font-weight: 700; color: #0f172a;">${report.provider.pixKey}</span>
      </div>
    </div>
  </div>

  <div class="signatures">
    <div class="sign-line">
      <strong>${report.provider.tradeName}</strong><br>
      Depto. Financeiro & Operações
    </div>
    <div class="sign-line">
      <strong>${report.client.businessName}</strong><br>
      Aprovação de Faturamento & Recebimento
    </div>
  </div>
</body>
</html>
  `;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
