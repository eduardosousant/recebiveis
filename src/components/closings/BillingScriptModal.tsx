import { Check, Copy, ExternalLink, Mail, MessageSquare, X } from 'lucide-react';
import React, { useState } from 'react';
import { formatCurrency, formatDate, formatDocument, formatMonthYear } from '../../lib/formatters';
import { Client, MonthlyClosing, ProviderProfile } from '../../types';

interface BillingScriptModalProps {
  isOpen: boolean;
  onClose: () => void;
  closing: MonthlyClosing;
  client: Client;
  provider: ProviderProfile;
}

export const BillingScriptModal: React.FC<BillingScriptModalProps> = ({
  isOpen,
  onClose,
  closing,
  client,
  provider,
}) => {
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'whatsapp' | 'email'>('whatsapp');
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const formattedMonth = formatMonthYear(closing.referenceMonth);
  const totalAmount = formatCurrency(closing.totalAmount);
  const nfNumber = closing.invoice?.invoiceNumber || '[NFS-e em anexo]';
  const dueDate = closing.invoice?.dueDate ? formatDate(closing.invoice.dueDate) : 'a combinar';

  // Templates
  const whatsappApprovalTemplate = `Olá, equipe *${client.tradeName}*! Tudo bem?

Estamos encaminhando o *Relatório de Recebíveis e Atividades Técnicas* referente à competência de *${formattedMonth}*.

📌 *Resumo do Fechamento:*
• Cliente: ${client.businessName}
• Período: ${formattedMonth}
• Valor Total Consolidado: *${totalAmount}*

Por gentileza, poderiam validar os serviços descritos no relatório em anexo para prosseguirmos com a emissão da respectiva Nota Fiscal de Serviços (NFS-e)?

Caso tenham qualquer dúvida sobre os entregáveis, estamos à inteira disposição!`;

  const whatsappInvoiceTemplate = `Olá, equipe financeira da *${client.tradeName}*!

Seguem a *${nfNumber}* e os dados para liquidação referente aos serviços de *${formattedMonth}*:

📄 *Dados da Cobrança:*
• Nota Fiscal: ${nfNumber}
• Valor: *${totalAmount}*
• Vencimento: *${dueDate}*

💳 *Dados para Pagamento via PIX:*
• Chave PIX (${provider.pixKeyType}): *${provider.pixKey}*
• Favorecido: ${provider.businessName}
• Banco: ${provider.bankName} (Ag. ${provider.bankAgency} / CC. ${provider.bankAccount})

Agradecemos a parceria! Pedimos a gentileza de nos enviar o comprovante após a liquidação.`;

  const emailSubjectApproval = `[Fechamento de Serviços] ${client.tradeName} - Competência ${formattedMonth} - ${provider.tradeName}`;
  const emailBodyApproval = `Prezada equipe financeira da ${client.businessName},

Espero que este e-mail os encontre bem.

Em anexo, disponibilizamos o Relatório Consolidado de Atividades e Recebíveis referente ao mês de ${formattedMonth}.

RESUMO CONSOLIDADO:
--------------------------------------------------------
Tomador: ${client.businessName} (CNPJ: ${formatDocument(client.document)})
Competência: ${formattedMonth}
Valor Total a Faturar: ${totalAmount}
Regime: ${client.billingModel === 'FIXED_MONTHLY' ? 'Fixo Recorrente' : client.billingModel === 'ON_DEMAND' ? 'Sob Demanda' : 'Misto'}
--------------------------------------------------------

Solicitamos a gentileza de validar os itens executados até o dia ${client.closingDay} para liberação da emissão da NFS-e.

Permanecemos à disposição para eventuais esclarecimentos.

Atenciosamente,

Departamento Financeiro & Operações
${provider.businessName}
CNPJ: ${formatDocument(provider.cnpj)}
E-mail: ${provider.email}
Telefone: ${provider.phone}`;

  const currentTemplate =
    activeTab === 'whatsapp'
      ? closing.status === 'INVOICE_ISSUED'
        ? whatsappInvoiceTemplate
        : whatsappApprovalTemplate
      : emailBodyApproval;

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2500);
  };

  const handleOpenWhatsApp = () => {
    const cleanPhone = client.phone.replace(/\D/g, '');
    const phoneWithCountry = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    const encodedText = encodeURIComponent(currentTemplate);
    window.open(`https://wa.me/${phoneWithCountry}?text=${encodedText}`, '_blank');
  };

  const handleOpenEmail = () => {
    const encodedSubject = encodeURIComponent(emailSubjectApproval);
    const encodedBody = encodeURIComponent(emailBodyApproval);
    window.open(`mailto:${client.financialEmail}?subject=${encodedSubject}&body=${encodedBody}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-neutral-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/30 text-emerald-400 flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Mensagens Prontas para Cobrança</h3>
              <p className="text-xs text-neutral-400">
                Variáveis dinâmicas preenchidas para {client.tradeName}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Segmented Tab */}
          <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('whatsapp')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-2 ${
                activeTab === 'whatsapp'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
            <button
              onClick={() => setActiveTab('email')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-2 ${
                activeTab === 'email'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>E-mail Corporativo</span>
            </button>
          </div>

          {/* Email Subject preview if email */}
          {activeTab === 'email' && (
            <div className="p-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-xs">
              <span className="font-semibold text-neutral-500">Assunto: </span>
              <span className="font-medium text-neutral-900">{emailSubjectApproval}</span>
            </div>
          )}

          {/* Template Box */}
          <div className="relative">
            <textarea
              readOnly
              rows={activeTab === 'whatsapp' ? 12 : 14}
              value={currentTemplate}
              className="w-full text-xs font-mono bg-neutral-50 border border-neutral-200 rounded-lg p-3 text-neutral-800 focus:outline-none resize-none leading-relaxed"
            />
          </div>

          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <div className="text-[11px] text-neutral-500">
              {activeTab === 'whatsapp' ? (
                <span>Destinatário: <strong className="font-mono text-neutral-700">{client.phone}</strong></span>
              ) : (
                <span>Destinatário: <strong className="font-mono text-neutral-700">{client.financialEmail}</strong></span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => handleCopy(currentTemplate, activeTab)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-neutral-700 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors shadow-xs"
              >
                {copiedType === activeTab ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Copiar Texto</span>
                  </>
                )}
              </button>

              {activeTab === 'whatsapp' ? (
                <button
                  onClick={handleOpenWhatsApp}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Abrir no WhatsApp</span>
                  <ExternalLink className="w-3 h-3 ml-0.5 opacity-80" />
                </button>
              ) : (
                <button
                  onClick={handleOpenEmail}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors shadow-xs"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Abrir no E-mail</span>
                  <ExternalLink className="w-3 h-3 ml-0.5 opacity-80" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
