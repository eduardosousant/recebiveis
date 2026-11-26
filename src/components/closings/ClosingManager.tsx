import confetti from 'canvas-confetti';
import { 
  AlertCircle, 
  ArrowRight, 
  Calendar, 
  Check, 
  CheckCircle2, 
  ChevronRight, 
  Clock, 
  DollarSign, 
  Download, 
  Eye, 
  FileCheck, 
  FileText, 
  Filter, 
  MessageSquare, 
  Paperclip, 
  Plus, 
  Search, 
  Send, 
  Trash2, 
  Upload, 
  X 
} from 'lucide-react';
import React, { useState } from 'react';
import { 
  formatCurrency, 
  formatDate, 
  formatDocument, 
  formatMonthYear, 
  isInvoiceDueToday, 
  isInvoiceOverdue 
} from '../../lib/formatters';
import { Client, MonthlyClosing, ProviderProfile, ServiceEntry } from '../../types';
import { StatusBadge } from '../dashboard/FinancialDashboard';

interface ClosingManagerProps {
  clients: Client[];
  services: ServiceEntry[];
  closings: MonthlyClosing[];
  provider: ProviderProfile;
  onSaveClosing: (closing: MonthlyClosing) => void;
  onDeleteClosing: (id: string) => void;
  onOpenReport: (closing: MonthlyClosing) => void;
  onOpenBillingScript: (closing: MonthlyClosing) => void;
  preselectedClientId?: string | null;
  onClearPreselectedClient?: () => void;
}

export const ClosingManager: React.FC<ClosingManagerProps> = ({
  clients,
  services,
  closings,
  provider,
  onSaveClosing,
  onDeleteClosing,
  onOpenReport,
  onOpenBillingScript,
  preselectedClientId,
  onClearPreselectedClient,
}) => {
  const [selectedClientId, setSelectedClientId] = useState<string>(preselectedClientId || 'all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Modais de Criação e Ação da Máquina de Estados
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [invoiceModalClosing, setInvoiceModalClosing] = useState<MonthlyClosing | null>(null);
  const [paymentModalClosing, setPaymentModalClosing] = useState<MonthlyClosing | null>(null);

  // Form State para Criação de Fechamento
  const [newClosingClientId, setNewClosingClientId] = useState<string>(
    preselectedClientId || (clients[0]?.id || '')
  );
  const [newClosingMonth, setNewClosingMonth] = useState<string>('2026-09');
  const [newClosingNotes, setNewClosingNotes] = useState<string>('');

  // Form State para Emissão de NF
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceVerification, setInvoiceVerification] = useState('');
  const [invoiceIssueDate, setInvoiceIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [invoiceDueDate, setInvoiceDueDate] = useState('');
  const [invoiceAccount, setInvoiceAccount] = useState('Banco Itaú Unibanco');
  const [invoicePdfName, setInvoicePdfName] = useState('');

  // Form State para Baixa de Pagamento
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentAccount, setPaymentAccount] = useState('Banco Itaú Unibanco - CC Principal');
  const [receiptName, setReceiptName] = useState('');

  // Filtro de fechamentos
  const filteredClosings = closings.filter(c => {
    const client = clients.find(cl => cl.id === c.clientId);
    const matchesClient = selectedClientId === 'all' || c.clientId === selectedClientId;
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchesSearch =
      searchTerm === '' ||
      (client?.tradeName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (client?.businessName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.referenceMonth.includes(searchTerm) ||
      (c.invoice?.invoiceNumber || '').toLowerCase().includes(searchTerm.toLowerCase());

    return matchesClient && matchesStatus && matchesSearch;
  });

  // Cálculo prévio de serviços elegíveis ao criar fechamento
  const selectedClient = clients.find(c => c.id === newClosingClientId);
  const eligibleServices = services.filter(s => {
    const matchesClient = s.clientId === newClosingClientId;
    const isCompleted = s.status === 'COMPLETED';
    const isNotClosed = !s.monthlyClosingId;
    const matchesMonth = s.executionDate.startsWith(newClosingMonth);
    return matchesClient && isCompleted && isNotClosed && matchesMonth;
  });

  const previewServicesAmount = eligibleServices.reduce((sum, s) => sum + Number(s.amount), 0);
  const previewFixedAmount =
    selectedClient &&
    (selectedClient.billingModel === 'FIXED_MONTHLY' || selectedClient.billingModel === 'HYBRID')
      ? selectedClient.baseMonthlyRate
      : 0;
  const previewTotalAmount = previewServicesAmount + previewFixedAmount;

  // Handlers da Máquina de Estados
  const handleCreateClosing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;

    const closingId = `clo-${Date.now()}`;
    const newClosing: MonthlyClosing = {
      id: closingId,
      clientId: selectedClient.id,
      referenceMonth: newClosingMonth,
      closingDate: new Date().toISOString().split('T')[0],
      servicesAmount: previewServicesAmount,
      fixedRateAmount: previewFixedAmount,
      totalAmount: previewTotalAmount,
      status: 'DRAFT',
      approvalDate: null,
      notes: newClosingNotes || `Fechamento mensal referente a ${formatMonthYear(newClosingMonth)}.`,
      serviceIds: eligibleServices.map(s => s.id),
      attachments: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSaveClosing(newClosing);
    setIsCreateModalOpen(false);
    onOpenReport(newClosing); // Já abre o relatório gerado!
  };

  const handleAdvanceToApproval = (closing: MonthlyClosing) => {
    const updated: MonthlyClosing = {
      ...closing,
      status: 'SENT_FOR_APPROVAL',
      updatedAt: new Date().toISOString(),
    };
    onSaveClosing(updated);
  };

  const handleApproveClosing = (closing: MonthlyClosing) => {
    const updated: MonthlyClosing = {
      ...closing,
      status: 'AWAITING_INVOICE',
      approvalDate: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSaveClosing(updated);
  };

  const handleOpenInvoiceModal = (closing: MonthlyClosing) => {
    setInvoiceModalClosing(closing);
    // Sugestão de vencimento: 10 dias após hoje
    const d = new Date();
    d.setDate(d.getDate() + 10);
    setInvoiceDueDate(d.toISOString().split('T')[0]);
    setInvoiceNumber(`NFS-e 2026/${Math.floor(1000 + Math.random() * 9000)}`);
    setInvoiceVerification(`COD-${Math.random().toString(36).substring(2, 8).toUpperCase()}`);
    setInvoicePdfName(`NFSe_${closing.referenceMonth.replace('-', '_')}.pdf`);
  };

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceModalClosing) return;

    const updated: MonthlyClosing = {
      ...invoiceModalClosing,
      status: 'INVOICE_ISSUED',
      invoice: {
        id: `inv-${Date.now()}`,
        monthlyClosingId: invoiceModalClosing.id,
        invoiceNumber,
        verificationCode: invoiceVerification,
        issueDate: invoiceIssueDate,
        dueDate: invoiceDueDate,
        paymentDate: null,
        amount: invoiceModalClosing.totalAmount,
        paymentAccount: invoiceAccount,
        pdfUrl: '#',
        xmlUrl: '#',
        status: 'ISSUED',
        createdAt: new Date().toISOString(),
      },
      attachments: [
        ...(invoiceModalClosing.attachments || []),
        {
          id: `att-nf-${Date.now()}`,
          name: invoicePdfName || 'NFSe_documento.pdf',
          fileType: 'application/pdf',
          fileSize: 320000,
          category: 'NF_PDF',
          url: '#',
          uploadedAt: new Date().toISOString(),
          monthlyClosingId: invoiceModalClosing.id,
        },
      ],
      updatedAt: new Date().toISOString(),
    };

    onSaveClosing(updated);
    setInvoiceModalClosing(null);
  };

  const handleOpenPaymentModal = (closing: MonthlyClosing) => {
    setPaymentModalClosing(closing);
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setReceiptName(`comprovante_liquidacao_${closing.referenceMonth}.pdf`);
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalClosing) return;

    const updated: MonthlyClosing = {
      ...paymentModalClosing,
      status: 'PAID',
      invoice: paymentModalClosing.invoice
        ? {
            ...paymentModalClosing.invoice,
            paymentDate,
            paymentAccount,
            status: 'PAID',
          }
        : undefined,
      attachments: [
        ...(paymentModalClosing.attachments || []),
        {
          id: `att-rec-${Date.now()}`,
          name: receiptName || 'comprovante_pix.pdf',
          fileType: 'application/pdf',
          fileSize: 185000,
          category: 'PAYMENT_RECEIPT',
          url: '#',
          uploadedAt: new Date().toISOString(),
          monthlyClosingId: paymentModalClosing.id,
        },
      ],
      updatedAt: new Date().toISOString(),
    };

    onSaveClosing(updated);
    setPaymentModalClosing(null);

    // Efeito de confetes para comemorar pagamento recebido!
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Ações */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Ciclo de Cobrança & Fechamentos Mensais
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Máquina de estados: consolidação do período, relatório PDF, aprovação, NFS-e e liquidação.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-neutral-900 rounded-lg hover:bg-neutral-800 transition-colors inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Novo Fechamento Mensal</span>
          </button>
        </div>
      </div>

      {/* State Machine Pipeline Guide (Visual Stepper) */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-3">
          Máquina de Estados do Faturamento (Fluxo de Execução)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          <div className="p-2.5 rounded-lg bg-neutral-100 border border-neutral-200">
            <div className="font-bold text-neutral-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-neutral-400" />
              <span>1. Rascunho</span>
            </div>
            <p className="text-[11px] text-neutral-500 mt-1">
              Consolidação de serviços e cálculo de valores
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200">
            <div className="font-bold text-blue-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span>2. Em Aprovação</span>
            </div>
            <p className="text-[11px] text-blue-700 mt-1">
              Relatório PDF emitido e enviado ao cliente
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-200">
            <div className="font-bold text-purple-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-500" />
              <span>3. Aguardando NF</span>
            </div>
            <p className="text-[11px] text-purple-700 mt-1">
              Aprovado pelo tomador, pronto para emissão
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
            <div className="font-bold text-amber-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>4. NF Emitida</span>
            </div>
            <p className="text-[11px] text-amber-700 mt-1">
              Upload PDF/XML da NFS-e e vencimento
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
            <div className="font-bold text-emerald-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>5. Liquidado / Pago</span>
            </div>
            <p className="text-[11px] text-emerald-700 mt-1">
              Baixa com comprovante e conciliação
            </p>
          </div>
        </div>
      </div>

      {/* Filtros e Busca */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-neutral-200">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Cliente selector */}
          <select
            value={selectedClientId}
            onChange={e => setSelectedClientId(e.target.value)}
            className="text-xs font-medium bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-neutral-800 focus:outline-none"
          >
            <option value="all">Todos os Clientes ({clients.length})</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>
                {c.tradeName} (Dia {c.closingDay})
              </option>
            ))}
          </select>

          {/* Status selector */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="text-xs font-medium bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-neutral-800 focus:outline-none"
          >
            <option value="all">Todos os Status</option>
            <option value="DRAFT">Rascunho</option>
            <option value="SENT_FOR_APPROVAL">Enviado para Aprovação</option>
            <option value="AWAITING_INVOICE">Aguardando NF</option>
            <option value="INVOICE_ISSUED">NF Emitida / Aguardando Pagamento</option>
            <option value="PAID">Pago</option>
          </select>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Buscar por cliente, NF, mês..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full text-xs pl-8 pr-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-800 placeholder:text-neutral-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Lista de Fechamentos (Cards Informativos e Detalhados) */}
      <div className="space-y-4">
        {filteredClosings.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
            <FileText className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-neutral-800">
              Nenhum fechamento encontrado
            </h3>
            <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
              Utilize o botão "Novo Fechamento Mensal" para compilar os serviços executados e gerar o relatório consolidado em PDF.
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="mt-4 px-4 py-2 bg-neutral-900 text-white rounded-lg text-xs font-semibold hover:bg-neutral-800 transition-colors inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Criar Fechamento Agora</span>
            </button>
          </div>
        ) : (
          filteredClosings.map(closing => {
            const client = clients.find(c => c.id === closing.clientId);
            const inv = closing.invoice;
            const isOverdue = inv?.dueDate ? isInvoiceOverdue(inv.dueDate, closing.status === 'PAID') : false;
            const isDueToday = inv?.dueDate ? isInvoiceDueToday(inv.dueDate, closing.status === 'PAID') : false;

            return (
              <div
                key={closing.id}
                className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs hover:border-neutral-300 transition-colors flex flex-col gap-4"
              >
                {/* Header do Card */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-bold text-xs">
                      {closing.referenceMonth.split('-')[1]}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-neutral-900">
                          {client?.tradeName}
                        </span>
                        <StatusBadge status={closing.status} />
                        {isOverdue && (
                          <span className="text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded">
                            Vencida
                          </span>
                        )}
                        {isDueToday && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                            Vence Hoje
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-neutral-500 mt-0.5">
                        {client?.businessName} · Fechamento corte dia {client?.closingDay}
                      </div>
                    </div>
                  </div>

                  <div className="text-right sm:border-l sm:border-neutral-100 sm:pl-4">
                    <div className="text-xs text-neutral-500 font-medium">Total a Faturar</div>
                    <div className="text-lg font-bold font-mono text-neutral-900 tabular-nums">
                      {formatCurrency(closing.totalAmount)}
                    </div>
                  </div>
                </div>

                {/* Detalhamento dos valores e serviços */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="text-neutral-500 font-medium">Composição do Faturamento:</span>
                    {closing.fixedRateAmount > 0 && (
                      <div className="text-neutral-700 flex justify-between">
                        <span>Retainer Fixo:</span>
                        <span className="font-mono">{formatCurrency(closing.fixedRateAmount)}</span>
                      </div>
                    )}
                    <div className="text-neutral-700 flex justify-between">
                      <span>Demandas Extras ({closing.serviceIds.length} itens):</span>
                      <span className="font-mono">{formatCurrency(closing.servicesAmount)}</span>
                    </div>
                    <div className="text-neutral-500 text-[11px] pt-1">
                      Competência: <strong className="text-neutral-700">{formatMonthYear(closing.referenceMonth)}</strong>
                    </div>
                  </div>

                  {/* Detalhes da Nota Fiscal ou Vencimento */}
                  <div className="space-y-1">
                    <span className="text-neutral-500 font-medium">Dados Fiscais & Vencimento:</span>
                    {inv ? (
                      <>
                        <div className="text-neutral-800 font-mono font-semibold">
                          {inv.invoiceNumber}
                        </div>
                        <div className="text-neutral-600">
                          Emissão: <span className="font-mono">{formatDate(inv.issueDate)}</span> · Vencimento: <strong className="font-mono text-neutral-900">{formatDate(inv.dueDate)}</strong>
                        </div>
                        {inv.paymentDate && (
                          <div className="text-emerald-700 font-medium">
                            Liquidado em: <span className="font-mono">{formatDate(inv.paymentDate)}</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-neutral-400 italic">
                        Nota Fiscal ainda não emitida neste fechamento.
                      </div>
                    )}
                  </div>

                  {/* Anexos e Entregáveis */}
                  <div className="space-y-1">
                    <span className="text-neutral-500 font-medium">Anexos Vinculados:</span>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {closing.attachments && closing.attachments.length > 0 ? (
                        closing.attachments.map(att => (
                          <span
                            key={att.id}
                            className="inline-flex items-center gap-1 text-[11px] bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded border border-neutral-200"
                          >
                            <Paperclip className="w-3 h-3 text-neutral-500" />
                            <span>{att.name}</span>
                          </span>
                        ))
                      ) : (
                        <span className="text-neutral-400 italic">Nenhum anexo fiscal direto.</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Barra de Ações da Máquina de Estados */}
                <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {/* Botão de Visualização do Relatório de Recebíveis em PDF */}
                    <button
                      onClick={() => onOpenReport(closing)}
                      className="px-3 py-1.5 text-xs font-semibold text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-2xs"
                    >
                      <FileText className="w-3.5 h-3.5 text-neutral-600" />
                      <span>Ver Relatório PDF</span>
                    </button>

                    {/* Scripts WhatsApp / E-mail */}
                    <button
                      onClick={() => onOpenBillingScript(closing)}
                      className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors inline-flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Mensagem de Cobrança</span>
                    </button>
                  </div>

                  {/* Transições de Estado Conforme o Ciclo */}
                  <div className="flex items-center gap-2">
                    {closing.status === 'DRAFT' && (
                      <button
                        onClick={() => handleAdvanceToApproval(closing)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Enviar para Aprovação</span>
                      </button>
                    )}

                    {closing.status === 'SENT_FOR_APPROVAL' && (
                      <button
                        onClick={() => handleApproveClosing(closing)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-500 rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Cliente Aprovou (Avançar p/ NF)</span>
                      </button>
                    )}

                    {closing.status === 'AWAITING_INVOICE' && (
                      <button
                        onClick={() => handleOpenInvoiceModal(closing)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Emitir & Anexar NFS-e</span>
                      </button>
                    )}

                    {closing.status === 'INVOICE_ISSUED' && (
                      <button
                        onClick={() => handleOpenPaymentModal(closing)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Confirmar Pagamento (Baixa)</span>
                      </button>
                    )}

                    {closing.status === 'PAID' && (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Faturamento Concluído</span>
                      </span>
                    )}

                    {/* Excluir fechamento se rascunho */}
                    {closing.status === 'DRAFT' && (
                      <button
                        onClick={() => onDeleteClosing(closing.id)}
                        title="Excluir Fechamento"
                        className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-neutral-100 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal 1: Criar Fechamento Mensal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col">
            <div className="bg-neutral-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold">Consolidar Fechamento Mensal</h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateClosing} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-600 mb-1">
                    Cliente / Tomador
                  </label>
                  <select
                    value={newClosingClientId}
                    onChange={e => setNewClosingClientId(e.target.value)}
                    className="w-full text-xs bg-neutral-50 border border-neutral-200 rounded-lg p-2.5 text-neutral-900 focus:outline-none"
                    required
                  >
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.tradeName} ({c.billingModel})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-600 mb-1">
                    Mês de Referência
                  </label>
                  <input
                    type="month"
                    value={newClosingMonth}
                    onChange={e => setNewClosingMonth(e.target.value)}
                    className="w-full text-xs bg-neutral-50 border border-neutral-200 rounded-lg p-2.5 text-neutral-900 focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* Preview dos Serviços Encontrados */}
              <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-neutral-800">
                  <span>Serviços Concluídos Elegíveis ({eligibleServices.length}):</span>
                  <span className="font-mono">{formatCurrency(previewServicesAmount)}</span>
                </div>

                {eligibleServices.length === 0 ? (
                  <p className="text-[11px] text-neutral-500 italic">
                    Nenhum serviço avulso concluído pendente no mês.
                  </p>
                ) : (
                  <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                    {eligibleServices.map(s => (
                      <div
                        key={s.id}
                        className="text-[11px] bg-white p-2 rounded border border-neutral-200 flex justify-between items-center"
                      >
                        <span className="truncate pr-2 font-medium text-neutral-800">{s.title}</span>
                        <span className="font-mono text-neutral-900 shrink-0">{formatCurrency(s.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {previewFixedAmount > 0 && (
                  <div className="flex items-center justify-between text-xs text-neutral-700 pt-1 border-t border-neutral-200">
                    <span>Retainer Fixo Contratado:</span>
                    <span className="font-mono">{formatCurrency(previewFixedAmount)}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm font-bold text-neutral-900 pt-2 border-t border-neutral-300">
                  <span>TOTAL PREVISTO:</span>
                  <span className="font-mono text-base">{formatCurrency(previewTotalAmount)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-600 mb-1">
                  Observações / Notas Internas
                </label>
                <textarea
                  rows={2}
                  value={newClosingNotes}
                  onChange={e => setNewClosingNotes(e.target.value)}
                  placeholder="Ex: Fechamento aprovado com o gestor de TI..."
                  className="w-full text-xs bg-neutral-50 border border-neutral-200 rounded-lg p-2.5 text-neutral-900 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg shadow-xs"
                >
                  Criar e Gerar Relatório PDF
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Emitir / Registrar Nota Fiscal (NFS-e) */}
      {invoiceModalClosing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col">
            <div className="bg-neutral-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold">Emitir & Registrar NFS-e</h3>
              </div>
              <button
                onClick={() => setInvoiceModalClosing(null)}
                className="p-1 text-neutral-400 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveInvoice} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">
                Cliente: <strong>{clients.find(c => c.id === invoiceModalClosing.clientId)?.tradeName}</strong><br />
                Valor da NFS-e: <strong className="font-mono text-sm">{formatCurrency(invoiceModalClosing.totalAmount)}</strong>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Número da NFS-e
                  </label>
                  <input
                    type="text"
                    required
                    value={invoiceNumber}
                    onChange={e => setInvoiceNumber(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Código de Verificação
                  </label>
                  <input
                    type="text"
                    value={invoiceVerification}
                    onChange={e => setInvoiceVerification(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Data de Emissão
                  </label>
                  <input
                    type="date"
                    required
                    value={invoiceIssueDate}
                    onChange={e => setInvoiceIssueDate(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Data de Vencimento
                  </label>
                  <input
                    type="date"
                    required
                    value={invoiceDueDate}
                    onChange={e => setInvoiceDueDate(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Conta Bancária de Depósito
                </label>
                <input
                  type="text"
                  value={invoiceAccount}
                  onChange={e => setInvoiceAccount(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Upload do Arquivo PDF da NFS-e
                </label>
                <div className="border border-dashed border-neutral-300 rounded-lg p-3 text-center bg-neutral-50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-neutral-500" />
                    <span className="font-mono text-neutral-700">{invoicePdfName}</span>
                  </div>
                  <label className="cursor-pointer px-2.5 py-1 bg-white border border-neutral-300 rounded text-neutral-700 hover:bg-neutral-100 font-semibold">
                    Trocar Arquivo
                    <input
                      type="file"
                      accept=".pdf,.xml"
                      className="hidden"
                      onChange={e => {
                        if (e.target.files && e.target.files[0]) {
                          setInvoicePdfName(e.target.files[0].name);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setInvoiceModalClosing(null)}
                  className="px-4 py-2 font-semibold text-neutral-600 hover:text-neutral-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded-lg shadow-xs"
                >
                  Salvar NFS-e & Avançar Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Confirmar Pagamento (Baixa) */}
      {paymentModalClosing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col">
            <div className="bg-neutral-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold">Dar Baixa no Pagamento (Liquidado)</h3>
              </div>
              <button
                onClick={() => setPaymentModalClosing(null)}
                className="p-1 text-neutral-400 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-950">
                Cliente: <strong>{clients.find(c => c.id === paymentModalClosing.clientId)?.tradeName}</strong><br />
                Valor Liquidado: <strong className="font-mono text-base text-emerald-900">{formatCurrency(paymentModalClosing.totalAmount)}</strong>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Data da Liquidação
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={e => setPaymentDate(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Conta de Crédito
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentAccount}
                    onChange={e => setPaymentAccount(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Comprovante Bancário / PIX
                </label>
                <div className="border border-dashed border-neutral-300 rounded-lg p-3 text-center bg-neutral-50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-neutral-500" />
                    <span className="font-mono text-neutral-700">{receiptName}</span>
                  </div>
                  <label className="cursor-pointer px-2.5 py-1 bg-white border border-neutral-300 rounded text-neutral-700 hover:bg-neutral-100 font-semibold">
                    Anexar
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={e => {
                        if (e.target.files && e.target.files[0]) {
                          setReceiptName(e.target.files[0].name);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setPaymentModalClosing(null)}
                  className="px-4 py-2 font-semibold text-neutral-600 hover:text-neutral-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-xs inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirmar Recebimento</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
