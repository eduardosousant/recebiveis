import React, { useEffect, useState } from 'react';
import { ArchitectureView } from './components/architecture/ArchitectureModal';
import { LoginModal } from './components/auth/LoginModal';
import { ClientManager } from './components/clients/ClientManager';
import { BillingScriptModal } from './components/closings/BillingScriptModal';
import { ClosingManager } from './components/closings/ClosingManager';
import { ReceivablesReportModal } from './components/closings/ReceivablesReportModal';
import { FinancialDashboard } from './components/dashboard/FinancialDashboard';
import { Header } from './components/layout/Header';
import { ServiceManager } from './components/services/ServiceManager';
import { 
  getStoredClients, 
  getStoredClosings, 
  getStoredCurrentUser, 
  getStoredProvider, 
  getStoredServices, 
  resetToDefaults, 
  saveStoredClients, 
  saveStoredClosings, 
  saveStoredCurrentUser, 
  saveStoredServices 
} from './lib/storage';
import { Client, MonthlyClosing, ProviderProfile, ServiceEntry, User } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'closings' | 'services' | 'clients' | 'architecture'
  >('dashboard');

  // Application Data States
  const [clients, setClients] = useState<Client[]>(getStoredClients());
  const [services, setServices] = useState<ServiceEntry[]>(getStoredServices());
  const [closings, setClosings] = useState<MonthlyClosing[]>(getStoredClosings());
  const [provider] = useState<ProviderProfile>(getStoredProvider());
  const [currentUser, setCurrentUser] = useState<User | null>(getStoredCurrentUser());

  // Modal States
  const [reportClosing, setReportClosing] = useState<MonthlyClosing | null>(null);
  const [billingScriptClosing, setBillingScriptClosing] = useState<MonthlyClosing | null>(null);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [preselectedClientId, setPreselectedClientId] = useState<string | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    saveStoredClients(clients);
  }, [clients]);

  useEffect(() => {
    saveStoredServices(services);
  }, [services]);

  useEffect(() => {
    saveStoredClosings(closings);
  }, [closings]);

  useEffect(() => {
    saveStoredCurrentUser(currentUser);
  }, [currentUser]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    saveStoredCurrentUser(user);
  };

  // Clients Handlers
  const handleSaveClient = (client: Client) => {
    setClients(prev => {
      const exists = prev.some(c => c.id === client.id);
      if (exists) {
        return prev.map(c => (c.id === client.id ? client : c));
      }
      return [client, ...prev];
    });
  };

  const handleDeleteClient = (id: string) => {
    if (confirm('Deseja realmente remover este cliente?')) {
      setClients(prev => prev.filter(c => c.id !== id));
    }
  };

  // Services Handlers
  const handleSaveService = (service: ServiceEntry) => {
    setServices(prev => {
      const exists = prev.some(s => s.id === service.id);
      if (exists) {
        return prev.map(s => (s.id === service.id ? service : s));
      }
      return [service, ...prev];
    });
  };

  const handleDeleteService = (id: string) => {
    if (confirm('Deseja remover este registro de serviço?')) {
      setServices(prev => prev.filter(s => s.id !== id));
    }
  };

  // Closings Handlers
  const handleSaveClosing = (closing: MonthlyClosing) => {
    setClosings(prev => {
      const exists = prev.some(c => c.id === closing.id);
      if (exists) {
        return prev.map(c => (c.id === closing.id ? closing : c));
      }
      return [closing, ...prev];
    });

    // Mark included services with this closing id
    if (closing.serviceIds && closing.serviceIds.length > 0) {
      setServices(prev =>
        prev.map(s =>
          closing.serviceIds.includes(s.id)
            ? { ...s, monthlyClosingId: closing.id }
            : s
        )
      );
    }
  };

  const handleDeleteClosing = (id: string) => {
    if (confirm('Deseja excluir este fechamento mensal? Os serviços voltarão ao status aberto.')) {
      setClosings(prev => prev.filter(c => c.id !== id));
      // Revert services monthlyClosingId
      setServices(prev =>
        prev.map(s =>
          s.monthlyClosingId === id ? { ...s, monthlyClosingId: null } : s
        )
      );
    }
  };

  // Navigation helpers
  const handleOpenNewClosing = (clientId?: string) => {
    if (clientId) {
      setPreselectedClientId(clientId);
    }
    setActiveTab('closings');
  };

  const handleGenerateClosingForClient = (clientId: string) => {
    setPreselectedClientId(clientId);
    setActiveTab('closings');
  };

  const handleAdvanceToApprovalFromModal = (closingId: string) => {
    const target = closings.find(c => c.id === closingId);
    if (target) {
      const updated: MonthlyClosing = {
        ...target,
        status: 'SENT_FOR_APPROVAL',
        updatedAt: new Date().toISOString(),
      };
      handleSaveClosing(updated);
      setReportClosing(updated);
    }
  };

  const handleResetData = () => {
    if (confirm('Restaurar dados de demonstração originais?')) {
      resetToDefaults();
      setClients(getStoredClients());
      setServices(getStoredServices());
      setClosings(getStoredClosings());
    }
  };

  const pendingApprovalsCount = closings.filter(
    c => c.status === 'SENT_FOR_APPROVAL' || c.status === 'DRAFT'
  ).length;

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col font-sans">
      {/* Universal Top Bar Contract */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenNewService={() => {
          setIsServiceModalOpen(true);
          setActiveTab('services');
        }}
        onOpenNewClosing={() => handleOpenNewClosing()}
        pendingApprovalsCount={pendingApprovalsCount}
        currentUser={currentUser}
        onOpenLoginModal={() => setIsLoginModalOpen(true)}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && (
          <FinancialDashboard
            clients={clients}
            services={services}
            closings={closings}
            onOpenReport={c => setReportClosing(c)}
            onOpenNewClosing={handleOpenNewClosing}
            onOpenBillingScript={c => setBillingScriptClosing(c)}
            onNavigateToClosings={() => setActiveTab('closings')}
            onNavigateToServices={() => setActiveTab('services')}
          />
        )}

        {activeTab === 'closings' && (
          <ClosingManager
            clients={clients}
            services={services}
            closings={closings}
            provider={provider}
            onSaveClosing={handleSaveClosing}
            onDeleteClosing={handleDeleteClosing}
            onOpenReport={c => setReportClosing(c)}
            onOpenBillingScript={c => setBillingScriptClosing(c)}
            preselectedClientId={preselectedClientId}
            onClearPreselectedClient={() => setPreselectedClientId(null)}
          />
        )}

        {activeTab === 'services' && (
          <ServiceManager
            services={services}
            clients={clients}
            onSaveService={handleSaveService}
            onDeleteService={handleDeleteService}
            isCreateModalOpen={isServiceModalOpen}
            setIsCreateModalOpen={setIsServiceModalOpen}
          />
        )}

        {activeTab === 'clients' && (
          <ClientManager
            clients={clients}
            services={services}
            closings={closings}
            onSaveClient={handleSaveClient}
            onDeleteClient={handleDeleteClient}
            onGenerateClosingForClient={handleGenerateClosingForClient}
          />
        )}

        {activeTab === 'architecture' && <ArchitectureView />}
      </main>

      {/* Report Modal / PDF Viewer & Downloader */}
      {reportClosing && (
        <ReceivablesReportModal
          isOpen={Boolean(reportClosing)}
          onClose={() => setReportClosing(null)}
          closing={reportClosing}
          client={
            clients.find(c => c.id === reportClosing.clientId) || {
              id: reportClosing.clientId,
              businessName: 'Cliente',
              tradeName: 'Cliente',
              document: '00.000.000/0000-00',
              financialEmail: 'financeiro@cliente.com',
              phone: '(11) 99999-9999',
              closingDay: 28,
              billingModel: 'ON_DEMAND',
              baseMonthlyRate: 0,
              createdAt: '',
              updatedAt: '',
            }
          }
          allServices={services}
          provider={provider}
          onAdvanceToApproval={handleAdvanceToApprovalFromModal}
          onOpenBillingScript={c => setBillingScriptClosing(c)}
        />
      )}

      {/* Billing Script Modal */}
      {billingScriptClosing && (
        <BillingScriptModal
          isOpen={Boolean(billingScriptClosing)}
          onClose={() => setBillingScriptClosing(null)}
          closing={billingScriptClosing}
          client={
            clients.find(c => c.id === billingScriptClosing.clientId) || {
              id: billingScriptClosing.clientId,
              businessName: 'Cliente',
              tradeName: 'Cliente',
              document: '00.000.000/0000-00',
              financialEmail: 'financeiro@cliente.com',
              phone: '(11) 99999-9999',
              closingDay: 28,
              billingModel: 'ON_DEMAND',
              baseMonthlyRate: 0,
              createdAt: '',
              updatedAt: '',
            }
          }
          provider={provider}
        />
      )}

      {/* Login & User Switch Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLogin={handleLogin}
        currentUser={currentUser}
      />

      {/* Footer */}
      <footer className="no-print bg-white border-t border-neutral-200 py-6 text-center text-xs text-neutral-500 mt-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-neutral-800">Recebíveis Pro</span>
            <span>· Sistema de Faturamento Mensal & Gestão de Serviços</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab('architecture')}
              className="text-neutral-700 hover:text-neutral-900 font-medium hover:underline"
            >
              Ver Schema & Backend
            </button>
            <span>·</span>
            <button
              onClick={handleResetData}
              className="text-neutral-500 hover:text-neutral-700 hover:underline"
            >
              Restaurar Demonstração
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
