import { 
  Building2, 
  Calendar, 
  Check, 
  CreditCard, 
  FileText, 
  Mail, 
  Phone, 
  Plus, 
  Search, 
  Trash2, 
  X 
} from 'lucide-react';
import React, { useState } from 'react';
import { 
  formatCurrency, 
  formatDocument, 
  formatPhone, 
  getDaysUntilClosing 
} from '../../lib/formatters';
import { BillingModel, Client, MonthlyClosing, ServiceEntry } from '../../types';

interface ClientManagerProps {
  clients: Client[];
  services: ServiceEntry[];
  closings: MonthlyClosing[];
  onSaveClient: (client: Client) => void;
  onDeleteClient: (id: string) => void;
  onGenerateClosingForClient: (clientId: string) => void;
}

export const ClientManager: React.FC<ClientManagerProps> = ({
  clients,
  services,
  closings,
  onSaveClient,
  onDeleteClient,
  onGenerateClosingForClient,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [billingFilter, setBillingFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);

  // Form State
  const [businessName, setBusinessName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [document, setDocument] = useState('');
  const [financialEmail, setFinancialEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [closingDay, setClosingDay] = useState<number>(28);
  const [billingModel, setBillingModel] = useState<BillingModel>('ON_DEMAND');
  const [baseMonthlyRate, setBaseMonthlyRate] = useState<string>('0');
  const [notes, setNotes] = useState('');

  const filteredClients = clients.filter(c => {
    const matchesSearch =
      searchTerm === '' ||
      c.tradeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.document.includes(searchTerm) ||
      c.financialEmail.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesBilling = billingFilter === 'all' || c.billingModel === billingFilter;
    return matchesSearch && matchesBilling;
  });

  const handleOpenCreate = () => {
    setEditingClientId(null);
    setBusinessName('');
    setTradeName('');
    setDocument('');
    setFinancialEmail('');
    setPhone('');
    setClosingDay(28);
    setBillingModel('ON_DEMAND');
    setBaseMonthlyRate('0');
    setNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (client: Client) => {
    setEditingClientId(client.id);
    setBusinessName(client.businessName);
    setTradeName(client.tradeName);
    setDocument(client.document);
    setFinancialEmail(client.financialEmail);
    setPhone(client.phone);
    setClosingDay(client.closingDay);
    setBillingModel(client.billingModel);
    setBaseMonthlyRate(String(client.baseMonthlyRate));
    setNotes(client.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const client: Client = {
      id: editingClientId || `cli-${Date.now()}`,
      businessName,
      tradeName: tradeName || businessName,
      document,
      financialEmail,
      phone,
      closingDay: Number(closingDay),
      billingModel,
      baseMonthlyRate: parseFloat(baseMonthlyRate) || 0,
      notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSaveClient(client);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Cadastro e Gestão de Clientes (Tomadores)
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Contratos, modelos de faturamento (Fixo, Por Demanda, Misto) e dias de fechamento.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenCreate}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-neutral-900 rounded-lg hover:bg-neutral-800 transition-colors inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Cadastrar Cliente</span>
          </button>
        </div>
      </div>

      {/* Filtros e Busca */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-neutral-200">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={billingFilter}
            onChange={e => setBillingFilter(e.target.value)}
            className="text-xs font-medium bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-neutral-800 focus:outline-none"
          >
            <option value="all">Todos os Modelos de Cobrança</option>
            <option value="FIXED_MONTHLY">Fixo Recorrente</option>
            <option value="ON_DEMAND">Sob Demanda</option>
            <option value="HYBRID">Misto (Fixo + Demandas)</option>
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Buscar por nome, CNPJ, e-mail..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full text-xs pl-8 pr-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-800 placeholder:text-neutral-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Grid de Clientes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredClients.map(client => {
          const clientServices = services.filter(s => s.clientId === client.id);
          const pendingServices = clientServices.filter(s => s.status === 'COMPLETED' && !s.monthlyClosingId);
          const clientClosings = closings.filter(c => c.clientId === client.id);
          const totalPaid = clientClosings
            .filter(c => c.status === 'PAID')
            .reduce((sum, c) => sum + Number(c.totalAmount), 0);

          const closingInfo = getDaysUntilClosing(client.closingDay);

          return (
            <div
              key={client.id}
              className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs hover:border-neutral-300 transition-colors flex flex-col justify-between"
            >
              <div>
                {/* Header: Trade Name & Closing Tag */}
                <div className="flex items-start justify-between gap-3 border-b border-neutral-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-neutral-900 leading-snug">
                      {client.tradeName}
                    </h3>
                    <div className="text-xs text-neutral-500 font-medium">
                      {client.businessName}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] font-bold font-mono text-neutral-900 bg-neutral-100 px-2 py-0.5 rounded">
                      Corte: Dia {client.closingDay}
                    </span>
                    <div className="text-[10px] text-neutral-500 mt-0.5 font-medium">
                      {closingInfo.isToday ? (
                        <span className="text-amber-600 font-bold">Hoje!</span>
                      ) : (
                        <span>em {closingInfo.daysRemaining} dias</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs">
                  <div className="space-y-1.5 text-neutral-600">
                    <div>
                      <span className="text-neutral-400 text-[11px]">Documento: </span>
                      <strong className="font-mono text-neutral-900">{formatDocument(client.document)}</strong>
                    </div>
                    <div>
                      <span className="text-neutral-400 text-[11px]">E-mail Fin.: </span>
                      <span className="text-neutral-800">{client.financialEmail}</span>
                    </div>
                    <div>
                      <span className="text-neutral-400 text-[11px]">WhatsApp: </span>
                      <span className="font-mono text-neutral-800">{formatPhone(client.phone)}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-neutral-600 sm:border-l sm:border-neutral-100 sm:pl-3">
                    <div>
                      <span className="text-neutral-400 text-[11px]">Modelo: </span>
                      <strong className="text-neutral-900">
                        {client.billingModel === 'FIXED_MONTHLY'
                          ? 'Fixo Recorrente'
                          : client.billingModel === 'ON_DEMAND'
                          ? 'Sob Demanda'
                          : 'Misto'}
                      </strong>
                    </div>
                    {client.baseMonthlyRate > 0 && (
                      <div>
                        <span className="text-neutral-400 text-[11px]">Retainer: </span>
                        <span className="font-mono font-bold text-neutral-900">
                          {formatCurrency(client.baseMonthlyRate)}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-neutral-400 text-[11px]">Total Liquidado: </span>
                      <span className="font-mono font-semibold text-emerald-700">
                        {formatCurrency(totalPaid)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pending Services Notice */}
                {pendingServices.length > 0 && (
                  <div className="mt-3.5 p-2 bg-amber-50/80 border border-amber-200/80 rounded-lg text-[11px] text-amber-900 flex items-center justify-between">
                    <span>
                      <strong>{pendingServices.length} serviço(s) concluído(s)</strong> pronto(s) para fechamento.
                    </span>
                    <button
                      onClick={() => onGenerateClosingForClient(client.id)}
                      className="text-amber-900 font-bold hover:underline"
                    >
                      Fechar Mês &rarr;
                    </button>
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="mt-5 pt-3 border-t border-neutral-100 flex items-center justify-between">
                <button
                  onClick={() => onGenerateClosingForClient(client.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-neutral-900 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors inline-flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-neutral-600" />
                  <span>Gerar Fechamento</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(client)}
                    className="px-2.5 py-1 text-xs font-medium text-neutral-700 hover:text-neutral-900 hover:bg-neutral-100 rounded-md transition-colors"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => onDeleteClient(client.id)}
                    title="Excluir Cliente"
                    className="p-1 text-neutral-400 hover:text-red-600 rounded-md transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Criação / Edição de Cliente */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col">
            <div className="bg-neutral-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold">
                  {editingClientId ? 'Editar Cadastro de Cliente' : 'Novo Cliente Tomador'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Nome Fantasia *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Nexxus Log"
                    value={tradeName}
                    onChange={e => setTradeName(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Razão Social Completa *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Nexxus Logística S.A."
                    value={businessName}
                    onChange={e => setBusinessName(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    CNPJ ou CPF *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="00.000.000/0001-00"
                    value={document}
                    onChange={e => setDocument(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    WhatsApp / Telefone *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="(11) 99999-9999"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  E-mail Financeiro para Envio de Cobrança / NFS-e *
                </label>
                <input
                  type="email"
                  required
                  placeholder="financeiro@empresa.com.br"
                  value={financialEmail}
                  onChange={e => setFinancialEmail(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Dia Fechamento *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={closingDay}
                    onChange={e => setClosingDay(Number(e.target.value))}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Modelo de Cobrança *
                  </label>
                  <select
                    value={billingModel}
                    onChange={e => setBillingModel(e.target.value as BillingModel)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-medium"
                  >
                    <option value="ON_DEMAND">Por Demanda / Horas</option>
                    <option value="FIXED_MONTHLY">Fixo Mensal</option>
                    <option value="HYBRID">Misto (Fixo + Demandas)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Retainer Mensal (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    disabled={billingModel === 'ON_DEMAND'}
                    value={baseMonthlyRate}
                    onChange={e => setBaseMonthlyRate(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono font-bold disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Anotações de Contrato / Requisitos
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Exige aprovação de horas antes da emissão da nota fiscal..."
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 font-semibold text-neutral-600 hover:text-neutral-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg shadow-xs"
                >
                  Salvar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
