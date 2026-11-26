import { 
  AlertTriangle, 
  ArrowUpRight, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Copy, 
  ExternalLink, 
  FileCheck, 
  FileText, 
  MessageSquare, 
  Send, 
  Sparkles, 
  TrendingUp, 
  Wallet 
} from 'lucide-react';
import React, { useState } from 'react';
import { 
  formatCurrency, 
  formatDate, 
  getDaysUntilClosing, 
  isInvoiceDueToday, 
  isInvoiceOverdue 
} from '../../lib/formatters';
import { Client, MonthlyClosing, ServiceEntry } from '../../types';

interface FinancialDashboardProps {
  clients: Client[];
  services: ServiceEntry[];
  closings: MonthlyClosing[];
  onOpenReport: (closing: MonthlyClosing) => void;
  onOpenNewClosing: (clientId?: string) => void;
  onOpenBillingScript: (closing: MonthlyClosing) => void;
  onNavigateToClosings: () => void;
  onNavigateToServices: () => void;
}

export const FinancialDashboard: React.FC<FinancialDashboardProps> = ({
  clients,
  services,
  closings,
  onOpenReport,
  onOpenNewClosing,
  onOpenBillingScript,
  onNavigateToClosings,
  onNavigateToServices,
}) => {
  const [copiedNotificationId, setCopiedNotificationId] = useState<string | null>(null);

  // 1. KPI Cálculos
  // A Faturar: Serviços concluídos sem fechamento OU fechamentos em status DRAFT / SENT_FOR_APPROVAL / AWAITING_INVOICE
  const unclosedServices = services.filter(s => s.status === 'COMPLETED' && !s.monthlyClosingId);
  const unclosedServicesTotal = unclosedServices.reduce((acc, s) => acc + Number(s.amount), 0);

  const pendingApprovalClosings = closings.filter(c => 
    c.status === 'DRAFT' || c.status === 'SENT_FOR_APPROVAL' || c.status === 'AWAITING_INVOICE'
  );
  const pendingApprovalAmount = pendingApprovalClosings.reduce((acc, c) => acc + Number(c.totalAmount), 0);

  const totalAFaturar = unclosedServicesTotal + pendingApprovalAmount;

  // A Receber: NFs emitidas aguardando liquidação (status INVOICE_ISSUED)
  const openInvoicesClosings = closings.filter(c => c.status === 'INVOICE_ISSUED');
  const totalAReceber = openInvoicesClosings.reduce((acc, c) => acc + Number(c.totalAmount), 0);

  // Vencidas
  const overdueClosings = openInvoicesClosings.filter(c => 
    c.invoice?.dueDate ? isInvoiceOverdue(c.invoice.dueDate, false) : false
  );
  const totalOverdue = overdueClosings.reduce((acc, c) => acc + Number(c.totalAmount), 0);

  // Recebidos no Mês (PAID)
  const paidClosings = closings.filter(c => c.status === 'PAID');
  const totalRecebidos = paidClosings.reduce((acc, c) => acc + Number(c.totalAmount), 0);

  // 2. Alertas: Clientes com fechamento nos próximos 5 dias
  const upcomingClosingClients = clients
    .map(client => {
      const closingInfo = getDaysUntilClosing(client.closingDay);
      // Checar se já possui fechamento criado para o mês corrente
      const currentMonth = new Date().toISOString().slice(0, 7);
      const hasClosing = closings.some(
        c => c.clientId === client.id && c.referenceMonth === currentMonth
      );
      return {
        client,
        ...closingInfo,
        hasClosing,
      };
    })
    .filter(item => item.daysRemaining >= 0 && item.daysRemaining <= 5 && !item.hasClosing)
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  const handleCopyAlert = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNotificationId(id);
    setTimeout(() => setCopiedNotificationId(null), 2500);
  };

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Painel Financeiro & Recebíveis
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Controle consolidado do ciclo de fechamento, emissão de NFS-e e liquidações bancárias.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenNewClosing()}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-neutral-900 rounded-lg hover:bg-neutral-800 transition-colors inline-flex items-center gap-1.5 shadow-xs whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Consolidar Fechamento do Mês</span>
          </button>
        </div>
      </div>

      {/* KPI Cards (Clean, strict 1-level elevation, tabular-nums) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: A Faturar */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                A Faturar
              </span>
              <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-700">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold font-mono tracking-tight text-neutral-900 tabular-nums">
              {formatCurrency(totalAFaturar)}
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Serviços concluídos e fechamentos em validação
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs">
            <span className="text-neutral-600 font-medium">
              {unclosedServices.length} serviços avulsos pendentes
            </span>
            <button
              onClick={onNavigateToServices}
              className="text-neutral-900 font-semibold hover:underline inline-flex items-center gap-0.5"
            >
              <span>Ver itens</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Card 2: A Receber */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                A Receber
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-700">
                <FileCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold font-mono tracking-tight text-neutral-900 tabular-nums">
              {formatCurrency(totalAReceber)}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xs text-neutral-500">
                {openInvoicesClosings.length} NFS-e emitidas em aberto
              </span>
              {totalOverdue > 0 && (
                <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded">
                  {formatCurrency(totalOverdue)} vencido
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs">
            <span className="text-neutral-600 font-medium">
              Fluxo com faturamento ativo
            </span>
            <button
              onClick={onNavigateToClosings}
              className="text-neutral-900 font-semibold hover:underline inline-flex items-center gap-0.5"
            >
              <span>Gerenciar</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Card 3: Recebidos no Mês */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Recebidos no Período
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-700">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold font-mono tracking-tight text-emerald-700 tabular-nums">
              {formatCurrency(totalRecebidos)}
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Total liquidado com comprovante de crédito
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs">
            <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{paidClosings.length} faturas quitadas</span>
            </span>
            <span className="text-neutral-400 text-[11px] font-mono">100% conciliado</span>
          </div>
        </div>
      </div>

      {/* Alertas Operacionais: Fechamentos iminentes e Inadimplência */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alerta 1: Fechamentos Próximos nos próximos 5 dias */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-neutral-700" />
              <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wider">
                Fechamentos Previstos (Próximos 5 Dias)
              </h2>
            </div>
            <span className="text-xs font-mono text-neutral-500">
              {upcomingClosingClients.length} cliente(s)
            </span>
          </div>

          {upcomingClosingClients.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500 bg-neutral-50 rounded-lg border border-dashed border-neutral-200">
              Nenhum cliente com data de fechamento para os próximos 5 dias.
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingClosingClients.map(({ client, daysRemaining, isToday }) => {
                const messageTemplate = `Olá, equipe ${client.tradeName}! Estamos consolidando o fechamento mensal dos serviços executados até o dia ${client.closingDay}. Nosso relatório de atividades está pronto para envio. Qualquer dúvida, estamos à disposição!`;

                return (
                  <div
                    key={client.id}
                    className="p-3.5 bg-neutral-50 rounded-lg border border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-neutral-900">
                          {client.tradeName}
                        </span>
                        <span className="text-xs text-neutral-500">
                          · Dia {client.closingDay}
                        </span>
                        {isToday ? (
                          <span className="text-[11px] font-semibold text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded">
                            Fechamento Hoje
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-neutral-600 bg-neutral-200/60 px-2 py-0.5 rounded">
                            Em {daysRemaining} dia(s)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-500 mt-1">
                        Regime: {client.billingModel === 'FIXED_MONTHLY' ? 'Fixo Recorrente' : client.billingModel === 'ON_DEMAND' ? 'Sob Demanda' : 'Misto'}
                        {client.baseMonthlyRate > 0 && ` · Retainer: ${formatCurrency(client.baseMonthlyRate)}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleCopyAlert(messageTemplate, `client-${client.id}`)}
                        title="Copiar mensagem de aviso para WhatsApp/Email"
                        className="p-2 text-neutral-600 hover:text-neutral-900 bg-white border border-neutral-200 rounded-md hover:bg-neutral-100 transition-colors text-xs inline-flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedNotificationId === `client-${client.id}` ? 'Copiado!' : 'Aviso'}</span>
                      </button>

                      <button
                        onClick={() => onOpenNewClosing(client.id)}
                        className="px-3 py-1.5 bg-neutral-900 text-white rounded-md text-xs font-medium hover:bg-neutral-800 transition-colors inline-flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Fechar Mês</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Alerta 2: NFs Vencidas ou Vencendo Hoje */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wider">
                Cobrança de NFs (Atrasadas ou Vencendo)
              </h2>
            </div>
            <span className="text-xs font-mono text-neutral-500">
              {openInvoicesClosings.length} emitida(s)
            </span>
          </div>

          {openInvoicesClosings.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500 bg-neutral-50 rounded-lg border border-dashed border-neutral-200">
              Nenhuma nota fiscal pendente de pagamento no momento.
            </div>
          ) : (
            <div className="space-y-3">
              {openInvoicesClosings.map(closing => {
                const client = clients.find(c => c.id === closing.clientId);
                const inv = closing.invoice;
                const isOverdue = inv?.dueDate ? isInvoiceOverdue(inv.dueDate, false) : false;
                const isToday = inv?.dueDate ? isInvoiceDueToday(inv.dueDate, false) : false;

                return (
                  <div
                    key={closing.id}
                    className={`p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isOverdue
                        ? 'bg-red-50/50 border-red-200'
                        : isToday
                        ? 'bg-amber-50/50 border-amber-200'
                        : 'bg-neutral-50 border-neutral-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-neutral-900">
                          {client?.tradeName || 'Cliente'}
                        </span>
                        <span className="text-xs text-neutral-500 font-mono">
                          {inv?.invoiceNumber || 'NF em aberto'}
                        </span>
                        {isOverdue && (
                          <span className="text-[11px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded">
                            Vencida
                          </span>
                        )}
                        {isToday && (
                          <span className="text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                            Vence Hoje
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-neutral-600 mt-1 flex items-center gap-3">
                        <span>Valor: <strong className="font-mono text-neutral-900">{formatCurrency(closing.totalAmount)}</strong></span>
                        <span>·</span>
                        <span>Vencimento: <strong className="font-mono">{formatDate(inv?.dueDate)}</strong></span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => onOpenBillingScript(closing)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-300 rounded-md hover:bg-emerald-100 transition-colors inline-flex items-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Cobrar WhatsApp</span>
                      </button>

                      <button
                        onClick={() => onOpenReport(closing)}
                        title="Ver Relatório de Recebíveis"
                        className="p-1.5 text-neutral-600 hover:text-neutral-900 bg-white border border-neutral-200 rounded-md hover:bg-neutral-100 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Fechamentos Recentes do Mês (Tabela Limpa / Tabular Numerals) */}
      <div className="bg-white border border-neutral-200 rounded-xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-neutral-900">
              Fechamentos Mensais em Andamento
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Acompanhamento de consolidações, envios para validação e liquidação bancária.
            </p>
          </div>
          <button
            onClick={onNavigateToClosings}
            className="text-xs font-semibold text-neutral-900 hover:underline inline-flex items-center gap-1"
          >
            <span>Ver todos</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 font-semibold border-b border-neutral-200">
              <tr>
                <th className="py-3 px-4">Cliente</th>
                <th className="py-3 px-4">Mês de Ref.</th>
                <th className="py-3 px-4">Status no Ciclo</th>
                <th className="py-3 px-4 text-right">Fixo</th>
                <th className="py-3 px-4 text-right">Serviços</th>
                <th className="py-3 px-4 text-right">Total a Faturar</th>
                <th className="py-3 px-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {closings.slice(0, 5).map(closing => {
                const client = clients.find(c => c.id === closing.clientId);
                return (
                  <tr key={closing.id} className="hover:bg-neutral-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-neutral-900">{client?.tradeName}</div>
                      <div className="text-[11px] text-neutral-500">{client?.businessName}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-medium text-neutral-700">
                      {closing.referenceMonth}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={closing.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-neutral-600">
                      {formatCurrency(closing.fixedRateAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-neutral-600">
                      {formatCurrency(closing.servicesAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-neutral-900">
                      {formatCurrency(closing.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => onOpenReport(closing)}
                          title="Visualizar Relatório de Recebíveis em PDF"
                          className="px-2 py-1 bg-white border border-neutral-200 rounded text-neutral-700 hover:text-neutral-900 hover:border-neutral-300 font-medium inline-flex items-center gap-1"
                        >
                          <FileText className="w-3 h-3 text-neutral-500" />
                          <span>PDF</span>
                        </button>
                        <button
                          onClick={() => onOpenBillingScript(closing)}
                          title="Copiar texto de cobrança"
                          className="p-1 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const StatusBadge: React.FC<{ status: MonthlyClosing['status'] }> = ({ status }) => {
  switch (status) {
    case 'DRAFT':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded">
          <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
          Rascunho
        </span>
      );
    case 'SENT_FOR_APPROVAL':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          Enviado para Aprovação
        </span>
      );
    case 'AWAITING_INVOICE':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
          Aprovado · Aguardando NF
        </span>
      );
    case 'INVOICE_ISSUED':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          NF Emitida · Aguardando Pagamento
        </span>
      );
    case 'PAID':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Pago & Liquidado
        </span>
      );
    case 'CANCELLED':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded">
          Cancelado
        </span>
      );
    default:
      return <span>{status}</span>;
  }
};
