import { 
  CheckCircle, 
  Clock, 
  Download, 
  FileText, 
  Filter, 
  Paperclip, 
  Plus, 
  Search, 
  Trash2, 
  Upload, 
  X 
} from 'lucide-react';
import React, { useState } from 'react';
import { formatCurrency, formatDate, formatFileSize } from '../../lib/formatters';
import { Attachment, AttachmentCategory, Client, ServiceEntry, ServiceStatus } from '../../types';

interface ServiceManagerProps {
  services: ServiceEntry[];
  clients: Client[];
  onSaveService: (service: ServiceEntry) => void;
  onDeleteService: (id: string) => void;
  isCreateModalOpen: boolean;
  setIsCreateModalOpen: (open: boolean) => void;
}

export const ServiceManager: React.FC<ServiceManagerProps> = ({
  services,
  clients,
  onSaveService,
  onDeleteService,
  isCreateModalOpen,
  setIsCreateModalOpen,
}) => {
  const [selectedClientId, setSelectedClientId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Form State
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [formClientId, setFormClientId] = useState<string>(clients[0]?.id || '');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formCategory, setFormCategory] = useState<string>('Desenvolvimento Full-Stack');
  const [formExecutionDate, setFormExecutionDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [formAmount, setFormAmount] = useState<string>('1500');
  const [formStatus, setFormStatus] = useState<ServiceStatus>('COMPLETED');
  const [formAttachments, setFormAttachments] = useState<Attachment[]>([]);

  // Categorias padrão
  const commonCategories = [
    'Desenvolvimento Full-Stack',
    'Arquitetura Cloud & DevOps',
    'Banco de Dados & Performance',
    'Auditoria de Segurança',
    'Consultoria Técnica & Mentoria',
    'Design System & UI/UX',
    'Sustentação & Suporte N3',
  ];

  const filteredServices = services.filter(service => {
    const matchesClient = selectedClientId === 'all' || service.clientId === selectedClientId;
    const matchesStatus = statusFilter === 'all' || service.status === statusFilter;
    const matchesSearch =
      searchTerm === '' ||
      service.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      service.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      service.category.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesClient && matchesStatus && matchesSearch;
  });

  const totalFilteredAmount = filteredServices.reduce((sum, s) => sum + Number(s.amount), 0);

  const handleOpenCreate = () => {
    setEditingServiceId(null);
    setFormClientId(clients[0]?.id || '');
    setFormTitle('');
    setFormDescription('');
    setFormCategory('Desenvolvimento Full-Stack');
    setFormExecutionDate(new Date().toISOString().split('T')[0]);
    setFormAmount('2500');
    setFormStatus('COMPLETED');
    setFormAttachments([]);
    setIsCreateModalOpen(true);
  };

  const handleOpenEdit = (service: ServiceEntry) => {
    setEditingServiceId(service.id);
    setFormClientId(service.clientId);
    setFormTitle(service.title);
    setFormDescription(service.description);
    setFormCategory(service.category);
    setFormExecutionDate(service.executionDate);
    setFormAmount(String(service.amount));
    setFormStatus(service.status);
    setFormAttachments(service.attachments || []);
    setIsCreateModalOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const newAtt: Attachment = {
        id: `att-${Date.now()}`,
        name: file.name,
        fileType: file.type || 'application/pdf',
        fileSize: file.size || 150000,
        category: 'DELIVERABLE',
        url: '#',
        uploadedAt: new Date().toISOString(),
      };
      setFormAttachments(prev => [...prev, newAtt]);
    }
  };

  const handleRemoveAttachment = (attId: string) => {
    setFormAttachments(prev => prev.filter(a => a.id !== attId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find(c => c.id === formClientId);
    const service: ServiceEntry = {
      id: editingServiceId || `srv-${Date.now()}`,
      clientId: formClientId,
      clientTradeName: client?.tradeName,
      title: formTitle,
      description: formDescription,
      category: formCategory,
      executionDate: formExecutionDate,
      amount: parseFloat(formAmount) || 0,
      status: formStatus,
      monthlyClosingId: null,
      attachments: formAttachments,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSaveService(service);
    setIsCreateModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Lançamento e Acompanhamento de Serviços
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Registro de entregas técnicas, anexos de comprovação e status para fechamento.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenCreate}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-neutral-900 rounded-lg hover:bg-neutral-800 transition-colors inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Lançar Novo Serviço</span>
          </button>
        </div>
      </div>

      {/* Filtros e Totalizadores */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-neutral-200">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Filtro Cliente */}
          <select
            value={selectedClientId}
            onChange={e => setSelectedClientId(e.target.value)}
            className="text-xs font-medium bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-neutral-800 focus:outline-none"
          >
            <option value="all">Todos os Clientes</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>
                {c.tradeName}
              </option>
            ))}
          </select>

          {/* Filtro Status */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="text-xs font-medium bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2 text-neutral-800 focus:outline-none"
          >
            <option value="all">Todos os Status</option>
            <option value="COMPLETED">Concluídos (Elegíveis)</option>
            <option value="IN_PROGRESS">Em Andamento</option>
            <option value="PENDING">Pendentes</option>
          </select>
        </div>

        {/* Busca e Total */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              placeholder="Buscar serviço..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full text-xs pl-8 pr-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-800 placeholder:text-neutral-400 focus:outline-none"
            />
          </div>

          <div className="shrink-0 text-right">
            <span className="text-[11px] text-neutral-500 block">Soma Selecionada:</span>
            <span className="font-mono text-xs font-bold text-neutral-900">
              {formatCurrency(totalFilteredAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Grid de Serviços */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredServices.length === 0 ? (
          <div className="col-span-full bg-white border border-neutral-200 rounded-xl p-12 text-center">
            <FileText className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-neutral-800">
              Nenhum serviço registrado com esses filtros
            </h3>
            <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
              Cadastre suas entregas técnicas com comprovantes para inclusão no fechamento mensal.
            </p>
            <button
              onClick={handleOpenCreate}
              className="mt-4 px-3.5 py-1.5 bg-neutral-900 text-white rounded-lg text-xs font-semibold hover:bg-neutral-800"
            >
              Novo Lançamento
            </button>
          </div>
        ) : (
          filteredServices.map(service => {
            const client = clients.find(c => c.id === service.clientId);
            const isClosed = Boolean(service.monthlyClosingId);

            return (
              <div
                key={service.id}
                className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs flex flex-col justify-between hover:border-neutral-300 transition-colors"
              >
                <div>
                  {/* Top line: Client & Status */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider truncate">
                      {client?.tradeName || 'Cliente'}
                    </span>
                    <ServiceStatusBadge status={service.status} isClosed={isClosed} />
                  </div>

                  <h3 className="text-sm font-bold text-neutral-900 leading-snug">
                    {service.title}
                  </h3>

                  <p className="text-xs text-neutral-600 mt-1.5 line-clamp-3 leading-relaxed">
                    {service.description}
                  </p>

                  <div className="mt-3 flex items-center gap-2 text-[11px] text-neutral-500">
                    <span className="bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded font-medium">
                      {service.category}
                    </span>
                    <span>·</span>
                    <span className="font-mono">{formatDate(service.executionDate)}</span>
                  </div>

                  {/* Anexos */}
                  {service.attachments && service.attachments.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-neutral-100 flex flex-wrap gap-1.5">
                      {service.attachments.map(att => (
                        <span
                          key={att.id}
                          className="inline-flex items-center gap-1 text-[10px] text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 font-mono"
                        >
                          <Paperclip className="w-2.5 h-2.5" />
                          <span className="truncate max-w-[130px]">{att.name}</span>
                          <span>({formatFileSize(att.fileSize)})</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer do Card com Valor e Ações */}
                <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">
                      Valor Cobrado
                    </span>
                    <span className="font-mono text-sm font-bold text-neutral-900">
                      {formatCurrency(service.amount)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(service)}
                      className="px-2.5 py-1 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-md transition-colors"
                    >
                      Editar
                    </button>
                    {!isClosed && (
                      <button
                        onClick={() => onDeleteService(service.id)}
                        title="Excluir Serviço"
                        className="p-1 text-neutral-400 hover:text-red-600 rounded-md transition-colors"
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

      {/* Modal de Cadastro / Edição de Serviço */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col">
            <div className="bg-neutral-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold">
                  {editingServiceId ? 'Editar Lançamento de Serviço' : 'Novo Serviço Executado'}
                </h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Cliente / Tomador *
                  </label>
                  <select
                    value={formClientId}
                    onChange={e => setFormClientId(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-medium"
                    required
                  >
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.tradeName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Categoria da Entrega *
                  </label>
                  <input
                    type="text"
                    list="categories-list"
                    value={formCategory}
                    onChange={e => setFormCategory(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2"
                    required
                  />
                  <datalist id="categories-list">
                    {commonCategories.map(cat => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Título do Serviço / Demanda *
                </label>
                <input
                  type="text"
                  placeholder="Ex: Refatoração do Pipeline de Banco de Dados PostGIS"
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 mb-1">
                  Descrição Detalhada & Escopo Entregue
                </label>
                <textarea
                  rows={3}
                  placeholder="Descreva as atividades desenvolvidas, PRs aprovadas ou laudos gerados..."
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Data de Execução *
                  </label>
                  <input
                    type="date"
                    value={formExecutionDate}
                    onChange={e => setFormExecutionDate(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Valor Cobrado (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formAmount}
                    onChange={e => setFormAmount(e.target.value)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-mono font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-neutral-700 mb-1">
                    Status do Serviço *
                  </label>
                  <select
                    value={formStatus}
                    onChange={e => setFormStatus(e.target.value as ServiceStatus)}
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2 font-medium"
                  >
                    <option value="COMPLETED">Concluído (Pronto p/ faturar)</option>
                    <option value="IN_PROGRESS">Em Andamento</option>
                    <option value="PENDING">Pendente</option>
                  </select>
                </div>
              </div>

              {/* Upload de Entregáveis / Comprovações */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-neutral-700">
                    Comprovações e Entregáveis (PDFs, Laudos, Planilhas)
                  </label>
                  <label className="cursor-pointer text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1">
                    <Upload className="w-3 h-3" />
                    <span>Anexar Arquivo</span>
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </label>
                </div>

                <div className="border border-dashed border-neutral-300 rounded-lg p-3 bg-neutral-50 min-h-[64px]">
                  {formAttachments.length === 0 ? (
                    <p className="text-center text-neutral-400 py-2">
                      Nenhum entregável anexado a este serviço.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {formAttachments.map(att => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between bg-white p-2 rounded border border-neutral-200"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Paperclip className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span className="font-mono text-neutral-800 truncate">{att.name}</span>
                            <span className="text-neutral-400 shrink-0">({formatFileSize(att.fileSize)})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveAttachment(att.id)}
                            className="text-neutral-400 hover:text-red-600 p-1"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 font-semibold text-neutral-600 hover:text-neutral-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg shadow-xs"
                >
                  Salvar Serviço
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const ServiceStatusBadge: React.FC<{ status: ServiceStatus; isClosed: boolean }> = ({
  status,
  isClosed,
}) => {
  if (isClosed) {
    return (
      <span className="text-[10px] font-bold text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded">
        Consolidado em Fechamento
      </span>
    );
  }

  switch (status) {
    case 'COMPLETED':
      return (
        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
          Concluído · A Faturar
        </span>
      );
    case 'IN_PROGRESS':
      return (
        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
          Em Andamento
        </span>
      );
    case 'PENDING':
      return (
        <span className="text-[10px] font-bold text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded">
          Pendente
        </span>
      );
    case 'CANCELLED':
      return (
        <span className="text-[10px] font-bold text-neutral-400 bg-neutral-100 px-2 py-0.5 rounded">
          Cancelado
        </span>
      );
  }
};
