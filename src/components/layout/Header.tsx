import { FileText, LogIn, Plus, User as UserIcon } from 'lucide-react';
import React from 'react';
import { User } from '../../types';

interface HeaderProps {
  activeTab: 'dashboard' | 'closings' | 'services' | 'clients' | 'architecture';
  setActiveTab: (tab: 'dashboard' | 'closings' | 'services' | 'clients' | 'architecture') => void;
  onOpenNewService: () => void;
  onOpenNewClosing: () => void;
  pendingApprovalsCount: number;
  currentUser: User | null;
  onOpenLoginModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenNewService,
  onOpenNewClosing,
  pendingApprovalsCount,
  currentUser,
  onOpenLoginModal,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Wordmark */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 text-left focus:outline-none group"
          >
            <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-bold text-sm tracking-tight shadow-sm group-hover:bg-neutral-800 transition-colors">
              RP
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-neutral-900 leading-none">
                Recebíveis Pro
              </span>
              <span className="text-[10px] text-neutral-500 font-medium tracking-wide uppercase mt-0.5">
                Gestão & Faturamento
              </span>
            </div>
          </button>
        </div>

        {/* Zone 2: Navigation Links (Single-line controls) */}
        <nav className="hidden md:flex items-center gap-1 bg-neutral-100/80 p-1 rounded-lg border border-neutral-200/60">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'dashboard'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Visão Geral
          </button>
          <button
            onClick={() => setActiveTab('closings')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'closings'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <span>Fechamentos & NF</span>
            {pendingApprovalsCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                {pendingApprovalsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'services'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Serviços & Entregáveis
          </button>
          <button
            onClick={() => setActiveTab('clients')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'clients'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Clientes
          </button>
          <button
            onClick={() => setActiveTab('architecture')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'architecture'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Schema & Backend</span>
          </button>
        </nav>

        {/* Zone 3: Primary Actions + User Profile */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenNewClosing}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 hover:border-neutral-400 transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-neutral-500" />
            <span>Gerar Fechamento</span>
          </button>

          <button
            onClick={onOpenNewService}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg transition-colors shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Novo Serviço</span>
          </button>

          {/* User Profile / Login Button */}
          <button
            onClick={onOpenLoginModal}
            title={currentUser ? `Logado como ${currentUser.name} (${currentUser.role}) - Clique para alternar conta` : 'Fazer Login'}
            className="ml-1 flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-lg border border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 transition-colors text-left"
          >
            <div className="w-7 h-7 rounded-full bg-neutral-100 border border-neutral-300 flex items-center justify-center text-neutral-800 font-bold text-xs shrink-0">
              {currentUser ? currentUser.name.charAt(0) : <UserIcon className="w-3.5 h-3.5" />}
            </div>
            <div className="hidden lg:flex flex-col">
              <span className="text-[11px] font-bold text-neutral-900 leading-tight truncate max-w-[100px]">
                {currentUser ? currentUser.name.split(' ')[0] : 'Entrar'}
              </span>
              <span className="text-[9px] text-neutral-500 font-mono leading-none">
                {currentUser?.role === 'ADMIN' ? 'Admin' : currentUser?.role === 'FINANCIAL' ? 'Financeiro' : 'Login'}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Mobile nav strip */}
      <div className="md:hidden flex items-center justify-around border-t border-neutral-200 bg-neutral-50/90 px-2 py-1.5 text-xs overflow-x-auto">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-2.5 py-1 rounded font-medium whitespace-nowrap ${
            activeTab === 'dashboard' ? 'bg-neutral-900 text-white' : 'text-neutral-600'
          }`}
        >
          Visão Geral
        </button>
        <button
          onClick={() => setActiveTab('closings')}
          className={`px-2.5 py-1 rounded font-medium whitespace-nowrap ${
            activeTab === 'closings' ? 'bg-neutral-900 text-white' : 'text-neutral-600'
          }`}
        >
          Fechamentos
        </button>
        <button
          onClick={() => setActiveTab('services')}
          className={`px-2.5 py-1 rounded font-medium whitespace-nowrap ${
            activeTab === 'services' ? 'bg-neutral-900 text-white' : 'text-neutral-600'
          }`}
        >
          Serviços
        </button>
        <button
          onClick={() => setActiveTab('clients')}
          className={`px-2.5 py-1 rounded font-medium whitespace-nowrap ${
            activeTab === 'clients' ? 'bg-neutral-900 text-white' : 'text-neutral-600'
          }`}
        >
          Clientes
        </button>
        <button
          onClick={() => setActiveTab('architecture')}
          className={`px-2.5 py-1 rounded font-medium whitespace-nowrap ${
            activeTab === 'architecture' ? 'bg-neutral-900 text-white' : 'text-neutral-600'
          }`}
        >
          Schema
        </button>
        <button
          onClick={onOpenLoginModal}
          className="px-2.5 py-1 rounded font-medium whitespace-nowrap text-blue-700 bg-blue-50"
        >
          {currentUser ? currentUser.name.split(' ')[0] : 'Login'}
        </button>
      </div>
    </header>
  );
};

