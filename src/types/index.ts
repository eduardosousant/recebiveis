export type BillingModel = 'FIXED_MONTHLY' | 'ON_DEMAND' | 'HYBRID';

export type ServiceStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export type ClosingStatus = 
  | 'DRAFT'
  | 'SENT_FOR_APPROVAL'
  | 'AWAITING_INVOICE'
  | 'INVOICE_ISSUED'
  | 'PAID'
  | 'CANCELLED';

export type AttachmentCategory = 
  | 'DELIVERABLE'
  | 'TECHNICAL_REPORT'
  | 'SPREADSHEET'
  | 'NF_PDF'
  | 'NF_XML'
  | 'PAYMENT_RECEIPT';

export interface Attachment {
  id: string;
  name: string;
  fileType: string;
  fileSize: number; // in bytes
  category: AttachmentCategory;
  url: string;
  uploadedAt: string;
  serviceEntryId?: string;
  monthlyClosingId?: string;
  invoiceId?: string;
}

export interface Client {
  id: string;
  businessName: string; // Razão Social
  tradeName: string;    // Nome Fantasia
  document: string;     // CNPJ ou CPF
  financialEmail: string;
  phone: string;        // WhatsApp / Telefone
  closingDay: number;   // 1 a 31
  billingModel: BillingModel;
  baseMonthlyRate: number; // Para FIXO ou MISTO
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceEntry {
  id: string;
  clientId: string;
  clientTradeName?: string;
  title: string;
  description: string;
  category: string;
  executionDate: string; // YYYY-MM-DD
  amount: number;
  status: ServiceStatus;
  monthlyClosingId?: string | null;
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  monthlyClosingId: string;
  invoiceNumber: string; // Número da NFS-e
  verificationCode?: string; // Código de Verificação
  issueDate: string; // YYYY-MM-DD
  dueDate: string;   // YYYY-MM-DD
  paymentDate?: string | null; // Data de liquidação
  amount: number;
  pdfUrl?: string;
  xmlUrl?: string;
  paymentAccount?: string; // Banco / Conta onde caiu
  paymentReceiptUrl?: string; // Comprovante de pagamento
  status: 'ISSUED' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  createdAt: string;
}

export interface MonthlyClosing {
  id: string;
  clientId: string;
  referenceMonth: string; // formato "YYYY-MM", ex: "2026-09"
  closingDate: string;    // YYYY-MM-DD
  totalAmount: number;
  servicesAmount: number;
  fixedRateAmount: number;
  status: ClosingStatus;
  approvalDate?: string | null;
  notes?: string;
  serviceIds: string[];
  invoice?: Invoice;
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export interface ProviderProfile {
  businessName: string;
  tradeName: string;
  cnpj: string;
  municipalRegistration: string;
  email: string;
  phone: string;
  address: string;
  bankName: string;
  bankAgency: string;
  bankAccount: string;
  pixKey: string;
  pixKeyType: string;
}

export type UserRole = 'ADMIN' | 'FINANCIAL' | 'CONSULTANT';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  company: string;
}

