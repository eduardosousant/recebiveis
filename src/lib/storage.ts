import { defaultProvider, initialClients, initialClosings, initialServices } from '../data/initialData';
import { Client, MonthlyClosing, ProviderProfile, ServiceEntry, User } from '../types';

export const DEMO_USERS: User[] = [
  {
    id: 'usr-admin',
    name: 'Eduardo Freitas',
    email: 'admin@vectratech.com.br',
    role: 'ADMIN',
    company: 'Vectra Tech Consulting',
  },
  {
    id: 'usr-fin',
    name: 'Mariana Souza',
    email: 'financeiro@vectratech.com.br',
    role: 'FINANCIAL',
    company: 'Vectra Tech Consulting',
  },
  {
    id: 'usr-consultant',
    name: 'Rodrigo Mendes',
    email: 'consultor@vectratech.com.br',
    role: 'CONSULTANT',
    company: 'Vectra Tech Consulting',
  },
];

const STORAGE_KEYS = {
  CLIENTS: 'recebiveis_pro_clients_v1',
  SERVICES: 'recebiveis_pro_services_v1',
  CLOSINGS: 'recebiveis_pro_closings_v1',
  PROVIDER: 'recebiveis_pro_provider_v1',
  CURRENT_USER: 'recebiveis_pro_user_v1',
};

export function getStoredCurrentUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) {
      // Default to demo admin user so user can directly use the app
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(DEMO_USERS[0]));
      return DEMO_USERS[0];
    }
    return JSON.parse(raw);
  } catch {
    return DEMO_USERS[0];
  }
}

export function saveStoredCurrentUser(user: User | null): void {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  } catch (err) {
    console.error('Failed to save current user', err);
  }
}

export function getStoredClients(): Client[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CLIENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(initialClients));
      return initialClients;
    }
    return JSON.parse(raw);
  } catch {
    return initialClients;
  }
}

export function saveStoredClients(clients: Client[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
  } catch (err) {
    console.error('Failed to save clients to storage', err);
  }
}

export function getStoredServices(): ServiceEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SERVICES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(initialServices));
      return initialServices;
    }
    return JSON.parse(raw);
  } catch {
    return initialServices;
  }
}

export function saveStoredServices(services: ServiceEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(services));
  } catch (err) {
    console.error('Failed to save services to storage', err);
  }
}

export function getStoredClosings(): MonthlyClosing[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CLOSINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CLOSINGS, JSON.stringify(initialClosings));
      return initialClosings;
    }
    return JSON.parse(raw);
  } catch {
    return initialClosings;
  }
}

export function saveStoredClosings(closings: MonthlyClosing[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CLOSINGS, JSON.stringify(closings));
  } catch (err) {
    console.error('Failed to save closings to storage', err);
  }
}

export function getStoredProvider(): ProviderProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROVIDER);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PROVIDER, JSON.stringify(defaultProvider));
      return defaultProvider;
    }
    return JSON.parse(raw);
  } catch {
    return defaultProvider;
  }
}

export function saveStoredProvider(provider: ProviderProfile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROVIDER, JSON.stringify(provider));
  } catch (err) {
    console.error('Failed to save provider to storage', err);
  }
}

export function resetToDefaults(): void {
  localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(initialClients));
  localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(initialServices));
  localStorage.setItem(STORAGE_KEYS.CLOSINGS, JSON.stringify(initialClosings));
  localStorage.setItem(STORAGE_KEYS.PROVIDER, JSON.stringify(defaultProvider));
}
