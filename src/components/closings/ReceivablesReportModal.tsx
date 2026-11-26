import { 
  Check, 
  Download, 
  ExternalLink, 
  FileText, 
  Paperclip, 
  Printer, 
  Send, 
  ShieldCheck, 
  X 
} from 'lucide-react';
import React, { useState } from 'react';
import { 
  formatCurrency, 
  formatDate, 
  formatDocument, 
  formatFileSize, 
  formatMonthYear, 
  formatPhone 
} from '../../lib/formatters';
import { 
  CompiledReceivablesReport, 
  compileReceivablesData, 
  downloadReportAsHtmlFile, 
  printReceivablesReport 
} from '../../lib/pdfReportGenerator';
import { Client, MonthlyClosing, ProviderProfile, ServiceEntry } from '../../types';

interface ReceivablesReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  closing: MonthlyClosing;
  client: Client;
  allServices: ServiceEntry[];
  provider: ProviderProfile;
  onAdvanceToApproval?: (closingId: string) => void;
  onOpenBillingScript?: (closing: MonthlyClosing) => void;
}

export const ReceivablesReportModal: React.FC<ReceivablesReportModalProps> = ({
  isOpen,
  onClose,
  closing,
  client,
  allServices,
  provider,
  onAdvanceToApproval,
  onOpenBillingScript,
}) => {
  if (!isOpen) return null;

  const report: CompiledReceivablesReport = compileReceivablesData(
    closing,
    client,
    allServices,
    provider
  );

  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const handleDownload = () => {
    downloadReportAsHtmlFile(report);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl border border-neutral-200 overflow-hidden my-6 flex flex-col max-h-[92vh]">
        {/* Top Control Bar (No-Print) */}
        <div className="no-print bg-neutral-900 text-white px-5 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-neutral-800 flex items-center justify-center text-amber-400">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">
                Relatório Consolidado de Recebíveis
              </h2>
              <span className="text-[11px] text-neutral-400 font-mono">
                {report.reportId} · {client.tradeName} ({report.referenceMonthFormatted})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {closing.status === 'DRAFT' && onAdvanceToApproval && (
              <button
                onClick={() => onAdvanceToApproval(closing.id)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Marcar Enviado p/ Aprovação</span>
              </button>
            )}

            {onOpenBillingScript && (
              <button
                onClick={() => {
                  onClose();
                  onOpenBillingScript(closing);
                }}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <span>Enviar WhatsApp</span>
              </button>
            )}

            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-medium rounded-lg transition-colors"
            >
              {downloadSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Baixado</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar Arquivo</span>
                </>
              )}
            </button>

            <button
              onClick={printReceivablesReport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-neutral-900 hover:bg-neutral-100 text-xs font-semibold rounded-lg transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / Salvar PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Preview Canvas */}
        <div className="overflow-y-auto p-6 sm:p-10 bg-neutral-100 flex justify-center">
          <div className="print-area w-full max-w-[800px] bg-white rounded-lg shadow-sm border border-neutral-200 p-8 sm:p-12 text-neutral-900 text-xs font-sans">
            {/* Header com Timbre */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b-2 border-neutral-900 pb-6 mb-6">
              <div>
                <span className="text-xl font-extrabold tracking-tight text-neutral-900 uppercase">
                  {report.provider.tradeName}
                </span>
                <div className="text-[11px] text-neutral-600 mt-1 leading-relaxed">
                  <span className="font-semibold text-neutral-800">{report.provider.businessName}</span><br />
                  CNPJ: <span className="font-mono">{formatDocument(report.provider.cnpj)}</span> · Inscr. Mun.: <span className="font-mono">{report.provider.municipalRegistration}</span><br />
                  {report.provider.address}<br />
                  E-mail: {report.provider.email} · Contato: {formatPhone(report.provider.phone)}
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <span className="inline-block bg-neutral-900 text-white text-[10px] font-mono font-bold px-2.5 py-1 rounded">
                  {report.reportId}
                </span>
                <div className="text-sm font-bold text-neutral-900 mt-2">
                  Relatório Mensal de Recebíveis
                </div>
                <div className="text-xs text-neutral-600 font-medium">
                  Competência: <strong className="text-neutral-900">{report.referenceMonthFormatted}</strong>
                </div>
                <div className="text-[11px] text-neutral-500 font-mono mt-0.5">
                  Corte: {report.closingDateFormatted}
                </div>
              </div>
            </div>

            {/* Identificação das Partes (Grid 2 colunas) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {/* Tomador dos Serviços */}
              <div className="bg-neutral-50/80 border border-neutral-200 rounded-lg p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-2">
                  Tomador dos Serviços (Cliente)
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-sm text-neutral-900 leading-tight">
                    {client.businessName}
                  </div>
                  <div className="text-xs text-neutral-600 font-medium">
                    Nome Fantasia: {client.tradeName}
                  </div>
                  <div className="text-xs text-neutral-700 font-mono">
                    CNPJ/CPF: {formatDocument(client.document)}
                  </div>
                  <div className="text-xs text-neutral-600">
                    E-mail Financeiro: <span className="text-neutral-900">{client.financialEmail}</span>
                  </div>
                  <div className="text-xs text-neutral-600">
                    WhatsApp: <span className="text-neutral-900 font-mono">{formatPhone(client.phone)}</span>
                  </div>
                </div>
              </div>

              {/* Parâmetros do Contrato */}
              <div className="bg-neutral-50/80 border border-neutral-200 rounded-lg p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-2">
                  Regime de Contratação & Faturamento
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-neutral-700">
                    Modelo de Cobrança:{' '}
                    <strong className="text-neutral-900">
                      {client.billingModel === 'FIXED_MONTHLY'
                        ? 'Fixo Mensal Recorrente'
                        : client.billingModel === 'ON_DEMAND'
                        ? 'Honorário por Demanda / Escopo'
                        : 'Misto (Retainer + Demandas Extras)'}
                    </strong>
                  </div>
                  <div className="text-xs text-neutral-700 font-mono">
                    Dia Preferencial de Fechamento: <strong>Todo dia {client.closingDay}</strong>
                  </div>
                  {report.summary.fixedRateAmount > 0 && (
                    <div className="text-xs text-neutral-700">
                      Retainer Fixo Contratado:{' '}
                      <strong className="font-mono text-neutral-900">
                        {formatCurrency(report.summary.fixedRateAmount)}
                      </strong>
                    </div>
                  )}
                  <div className="text-xs text-neutral-700">
                    Status do Fechamento:{' '}
                    <span className="font-semibold text-neutral-900">{closing.status}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabela de Serviços e Entregáveis */}
            <div className="mb-6">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-2">
                Discriminação das Atividades e Serviços Executados
              </div>
              <div className="border border-neutral-200 rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-neutral-900 text-white font-semibold">
                    <tr>
                      <th className="py-2.5 px-3 w-[12%]">Data</th>
                      <th className="py-2.5 px-3 w-[22%]">Categoria</th>
                      <th className="py-2.5 px-3 w-[50%]">Descrição da Entrega & Evidências</th>
                      <th className="py-2.5 px-3 w-[16%] text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {/* Linha de Honorário Fixo se houver */}
                    {report.summary.fixedRateAmount > 0 && (
                      <tr className="bg-neutral-50/50">
                        <td className="py-2.5 px-3 font-mono text-neutral-600">
                          {report.closingDateFormatted}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-neutral-900">
                          Honorário Recorrente
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-neutral-900">
                            Retainer Mensal de Sustentação & Disponibilidade Técnica
                          </div>
                          <div className="text-[11px] text-neutral-500">
                            Pacote de horas e suporte acordado no contrato base ({report.referenceMonthFormatted}).
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-neutral-900">
                          {formatCurrency(report.summary.fixedRateAmount)}
                        </td>
                      </tr>
                    )}

                    {/* Serviços individuais por demanda */}
                    {report.services.length === 0 && report.summary.fixedRateAmount === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-neutral-400">
                          Nenhum serviço registrado neste período.
                        </td>
                      </tr>
                    ) : (
                      report.services.map((service, idx) => (
                        <tr key={service.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-neutral-50/40'}>
                          <td className="py-2.5 px-3 font-mono text-neutral-600 whitespace-nowrap">
                            {formatDate(service.executionDate)}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-medium text-neutral-800">{service.category}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-neutral-900">{service.title}</div>
                            <div className="text-[11px] text-neutral-600 mt-0.5 leading-relaxed">
                              {service.description}
                            </div>
                            {service.attachments && service.attachments.length > 0 && (
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                {service.attachments.map(att => (
                                  <span
                                    key={att.id}
                                    className="inline-flex items-center gap-1 text-[10px] text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded font-mono"
                                  >
                                    <Paperclip className="w-2.5 h-2.5" />
                                    <span>{att.name}</span>
                                    <span>({formatFileSize(att.fileSize)})</span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-neutral-900 whitespace-nowrap">
                            {formatCurrency(service.amount)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quadro de Totais e Consolidação */}
            <div className="flex justify-end mb-6">
              <div className="w-full sm:w-80 bg-neutral-50 border border-neutral-300 rounded-lg p-3.5 space-y-2">
                {report.summary.fixedRateAmount > 0 && (
                  <div className="flex justify-between text-xs text-neutral-600">
                    <span>Honorário Fixo Recorrente:</span>
                    <span className="font-mono">{formatCurrency(report.summary.fixedRateAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-neutral-600">
                  <span>Demandas Extras ({report.services.length} itens):</span>
                  <span className="font-mono">{formatCurrency(report.summary.servicesAmount)}</span>
                </div>
                <div className="border-t-2 border-neutral-900 pt-2 flex justify-between items-center text-sm font-bold text-neutral-900">
                  <span>TOTAL A FATURAR:</span>
                  <span className="font-mono text-base">{formatCurrency(report.summary.totalAmount)}</span>
                </div>
              </div>
            </div>

            {/* Dados Bancários & PIX */}
            <div className="bg-blue-50/80 border border-blue-200 rounded-lg p-4 mb-8">
              <div className="flex items-center gap-1.5 text-blue-900 font-bold text-xs uppercase tracking-wider mb-2">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                <span>Dados de Cobrança & Chave PIX Oficial</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-blue-950">
                <div>
                  <span className="text-blue-700">Favorecido:</span>{' '}
                  <strong className="text-neutral-900">{report.provider.businessName}</strong><br />
                  <span className="text-blue-700">CNPJ:</span>{' '}
                  <span className="font-mono font-semibold text-neutral-900">{formatDocument(report.provider.cnpj)}</span><br />
                  <span className="text-blue-700">Banco:</span> {report.provider.bankName}
                </div>
                <div>
                  <span className="text-blue-700">Agência:</span>{' '}
                  <span className="font-mono font-bold text-neutral-900">{report.provider.bankAgency}</span> ·{' '}
                  <span className="text-blue-700">Conta Corrente:</span>{' '}
                  <span className="font-mono font-bold text-neutral-900">{report.provider.bankAccount}</span><br />
                  <span className="text-blue-700">Chave PIX ({report.provider.pixKeyType}):</span>{' '}
                  <span className="font-mono font-extrabold text-blue-900 bg-white px-2 py-0.5 rounded border border-blue-300">
                    {report.provider.pixKey}
                  </span>
                </div>
              </div>
            </div>

            {/* Assinaturas / Aceite */}
            <div className="grid grid-cols-2 gap-8 pt-6 border-t border-neutral-300 mt-6">
              <div className="text-center">
                <div className="h-10 border-b border-neutral-400"></div>
                <div className="font-semibold text-neutral-900 text-xs mt-2">
                  {report.provider.tradeName}
                </div>
                <div className="text-[10px] text-neutral-500">
                  Departamento Financeiro & Operações
                </div>
              </div>

              <div className="text-center">
                <div className="h-10 border-b border-neutral-400"></div>
                <div className="font-semibold text-neutral-900 text-xs mt-2">
                  {client.businessName}
                </div>
                <div className="text-[10px] text-neutral-500">
                  Aprovação de Faturamento & Serviços Prestados
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
