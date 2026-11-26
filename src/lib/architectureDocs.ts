export const PRISMA_SCHEMA_CODE = `// prisma/schema.prisma
// Database schema para Sistema de Gestão de Serviços, Faturamento Mensal e Recebíveis
// Engine: PostgreSQL 16+ com Prisma ORM 5+

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// -------------------------------------------------------------
// ENUMS DE DOMÍNIO
// -------------------------------------------------------------

enum BillingModel {
  FIXED_MONTHLY  // Valor fixo mensal recorrente
  ON_DEMAND      // Cobrança por demanda / serviço individual
  HYBRID         // Misto: Honorário mensal base + demandas adicionais
}

enum ServiceStatus {
  PENDING        // Serviço cadastrado / pendente de execução
  IN_PROGRESS    // Em andamento
  COMPLETED      // Concluído (elegível para fechamento mensal)
  CANCELLED      // Cancelado
}

enum ClosingStatus {
  DRAFT              // Rascunho / Aberto
  SENT_FOR_APPROVAL  // Relatório gerado e enviado para validação do cliente
  AWAITING_INVOICE   // Aprovado pelo cliente, aguardando emissão da NFS-e
  INVOICE_ISSUED     // NFS-e emitida e anexada, aguardando pagamento
  PAID               // Liquidado com baixa e comprovante
  CANCELLED          // Cancelado
}

enum InvoiceStatus {
  ISSUED             // Emitida, aguardando vencimento
  PAID               // Paga
  OVERDUE            // Vencida sem confirmação de baixa
  CANCELLED          // Cancelada
}

enum AttachmentCategory {
  DELIVERABLE        // Entregável / comprovação técnica do serviço
  TECHNICAL_REPORT   // Relatório de horas / especificação
  SPREADSHEET        // Planilha de apoio
  NF_PDF             // PDF da NFS-e
  NF_XML             // XML oficial da NFS-e
  PAYMENT_RECEIPT    // Comprovante bancário de pagamento
}

enum UserRole {
  ADMIN              // Administrador do sistema
  FINANCIAL          // Gestor financeiro / Faturamento
  CONSULTANT         // Consultor / Prestador técnico
}

// -------------------------------------------------------------
// MODELOS RELACIONAIS
// -------------------------------------------------------------

/// Usuários e Autenticação (RBAC)
model User {
  id               String          @id @default(uuid()) @db.Uuid
  name             String          @db.VarChar(255)
  email            String          @unique @db.VarChar(255)
  passwordHash     String          @map("password_hash") @db.VarChar(255)
  role             UserRole        @default(FINANCIAL)
  active           Boolean         @default(true)
  createdAt        DateTime        @default(now()) @map("created_at")
  updatedAt        DateTime        @updatedAt @map("updated_at")

  @@index([email])
  @@map("users")
}

/// Cadastro de Tomadores de Serviço (Clientes)
model Client {
  id               String          @id @default(uuid()) @db.Uuid
  businessName     String          @map("business_name") @db.VarChar(255) // Razão Social
  tradeName        String          @map("trade_name") @db.VarChar(255)    // Nome Fantasia
  document         String          @unique @db.VarChar(20)                 // CNPJ ou CPF
  financialEmail   String          @map("financial_email") @db.VarChar(255)
  phone            String          @db.VarChar(30)                        // WhatsApp / Telefone
  closingDay       Int             @map("closing_day") @db.SmallInt       // Dia de corte (1 a 31)
  billingModel     BillingModel    @default(ON_DEMAND) @map("billing_model")
  baseMonthlyRate  Decimal         @default(0.00) @map("base_monthly_rate") @db.Decimal(12, 2)
  notes            String?         @db.Text
  createdAt        DateTime        @default(now()) @map("created_at")
  updatedAt        DateTime        @updatedAt @map("updated_at")

  // Relacionamentos
  services         ServiceEntry[]
  closings         MonthlyClosing[]

  @@index([document])
  @@index([closingDay])
  @@map("clients")
}

/// Lançamento e Acompanhamento de Serviços Executados
model ServiceEntry {
  id               String          @id @default(uuid()) @db.Uuid
  clientId         String          @map("client_id") @db.Uuid
  title            String          @db.VarChar(255)
  description      String          @db.Text
  category         String          @db.VarChar(100)                       // Ex: Consultoria, Cloud, Backend
  executionDate    DateTime        @map("execution_date") @db.Date
  amount           Decimal         @default(0.00) @db.Decimal(12, 2)
  status           ServiceStatus   @default(PENDING)

  // Vinculação com o Fechamento Consolidado (opcional até o fechamento ser gerado)
  monthlyClosingId String?         @map("monthly_closing_id") @db.Uuid

  createdAt        DateTime        @default(now()) @map("created_at")
  updatedAt        DateTime        @updatedAt @map("updated_at")

  // Relacionamentos
  client           Client          @relation(fields: [clientId], references: [id], onDelete: Restrict)
  monthlyClosing   MonthlyClosing? @relation(fields: [monthlyClosingId], references: [id], onDelete: SetNull)
  attachments      Attachment[]

  @@index([clientId, status])
  @@index([monthlyClosingId])
  @@index([executionDate])
  @@map("service_entries")
}

/// Fechamento Mensal Consolidado (Ciclo de Cobrança / Máquina de Estados)
model MonthlyClosing {
  id               String          @id @default(uuid()) @db.Uuid
  clientId         String          @map("client_id") @db.Uuid
  referenceMonth   String          @map("reference_month") @db.VarChar(7)  // Formato "YYYY-MM"
  closingDate      DateTime        @map("closing_date") @db.Date          // Data efetiva de corte
  servicesAmount   Decimal         @default(0.00) @map("services_amount") @db.Decimal(12, 2)
  fixedRateAmount  Decimal         @default(0.00) @map("fixed_rate_amount") @db.Decimal(12, 2)
  totalAmount      Decimal         @map("total_amount") @db.Decimal(12, 2)
  status           ClosingStatus   @default(DRAFT)
  approvalDate     DateTime?       @map("approval_date")
  notes            String?         @db.Text
  createdAt        DateTime        @default(now()) @map("created_at")
  updatedAt        DateTime        @updatedAt @map("updated_at")

  // Relacionamentos
  client           Client          @relation(fields: [clientId], references: [id], onDelete: Restrict)
  services         ServiceEntry[]
  invoice          Invoice?
  attachments      Attachment[]

  // Garante que só pode haver um fechamento por cliente para o mesmo mês de referência
  @@unique([clientId, referenceMonth])
  @@index([clientId, status])
  @@index([referenceMonth])
  @@map("monthly_closings")
}

/// Registro e Emissão de Nota Fiscal de Serviços (NFS-e)
model Invoice {
  id                 String          @id @default(uuid()) @db.Uuid
  monthlyClosingId   String          @unique @map("monthly_closing_id") @db.Uuid
  invoiceNumber      String          @map("invoice_number") @db.VarChar(50)  // Ex: "NFS-e 2026/0944"
  verificationCode   String?         @map("verification_code") @db.VarChar(50)
  issueDate          DateTime        @map("issue_date") @db.Date
  dueDate            DateTime        @map("due_date") @db.Date
  paymentDate        DateTime?       @map("payment_date") @db.Date
  amount             Decimal         @db.Decimal(12, 2)
  paymentAccount     String?         @map("payment_account") @db.VarChar(100) // Banco/Conta de crédito
  status             InvoiceStatus   @default(ISSUED)
  createdAt          DateTime        @default(now()) @map("created_at")
  updatedAt          DateTime        @updatedAt @map("updated_at")

  // Relacionamentos
  monthlyClosing     MonthlyClosing  @relation(fields: [monthlyClosingId], references: [id], onDelete: Cascade)
  attachments        Attachment[]

  @@index([status, dueDate])
  @@index([invoiceNumber])
  @@map("invoices")
}

/// Armazenamento de Arquivos e Entregáveis (S3 / R2 / Supabase Storage)
model Attachment {
  id                 String              @id @default(uuid()) @db.Uuid
  serviceEntryId     String?             @map("service_entry_id") @db.Uuid
  monthlyClosingId   String?             @map("monthly_closing_id") @db.Uuid
  invoiceId          String?             @map("invoice_id") @db.Uuid
  fileName           String              @map("file_name") @db.VarChar(255)
  fileType           String              @map("file_type") @db.VarChar(100)
  fileSize           Int                 @map("file_size") // em bytes
  category           AttachmentCategory  @default(DELIVERABLE)
  fileUrl            String              @map("file_url") @db.Text          // URL S3/R2 assinada
  storageKey         String              @map("storage_key") @db.VarChar(500) // Caminho no bucket S3
  createdAt          DateTime            @default(now()) @map("created_at")

  // Relacionamentos
  serviceEntry       ServiceEntry?       @relation(fields: [serviceEntryId], references: [id], onDelete: Cascade)
  monthlyClosing     MonthlyClosing?     @relation(fields: [monthlyClosingId], references: [id], onDelete: Cascade)
  invoice            Invoice?            @relation(fields: [invoiceId], references: [id], onDelete: Cascade)

  @@index([serviceEntryId])
  @@index([monthlyClosingId])
  @@index([invoiceId])
  @@map("attachments")
}
`;

export const SQL_DDL_CODE = `-- PostgreSQL 16+ DDL Script: Sistema de Faturamento & Recebíveis
-- Executar via psql ou migração ORM

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Criação dos Tipos Enums
CREATE TYPE billing_model_enum AS ENUM ('FIXED_MONTHLY', 'ON_DEMAND', 'HYBRID');
CREATE TYPE service_status_enum AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TYPE closing_status_enum AS ENUM ('DRAFT', 'SENT_FOR_APPROVAL', 'AWAITING_INVOICE', 'INVOICE_ISSUED', 'PAID', 'CANCELLED');
CREATE TYPE invoice_status_enum AS ENUM ('ISSUED', 'PAID', 'OVERDUE', 'CANCELLED');
CREATE TYPE attachment_category_enum AS ENUM ('DELIVERABLE', 'TECHNICAL_REPORT', 'SPREADSHEET', 'NF_PDF', 'NF_XML', 'PAYMENT_RECEIPT');

-- 2. Tabela de Clientes
CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_name VARCHAR(255) NOT NULL,
    trade_name VARCHAR(255) NOT NULL,
    document VARCHAR(20) NOT NULL UNIQUE,
    financial_email VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    closing_day SMALLINT NOT NULL CHECK (closing_day BETWEEN 1 AND 31),
    billing_model billing_model_enum NOT NULL DEFAULT 'ON_DEMAND',
    base_monthly_rate NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_clients_document ON clients(document);
CREATE INDEX idx_clients_closing_day ON clients(closing_day);

-- 3. Tabela de Fechamentos Mensais
CREATE TABLE monthly_closings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    reference_month VARCHAR(7) NOT NULL, -- Ex: '2026-09'
    closing_date DATE NOT NULL,
    services_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    fixed_rate_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL,
    status closing_status_enum NOT NULL DEFAULT 'DRAFT',
    approval_date TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_client_reference_month UNIQUE (client_id, reference_month)
);
CREATE INDEX idx_monthly_closings_client_status ON monthly_closings(client_id, status);
CREATE INDEX idx_monthly_closings_reference_month ON monthly_closings(reference_month);

-- 4. Tabela de Lançamento de Serviços
CREATE TABLE service_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    execution_date DATE NOT NULL,
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    status service_status_enum NOT NULL DEFAULT 'PENDING',
    monthly_closing_id UUID REFERENCES monthly_closings(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_service_entries_client_status ON service_entries(client_id, status);
CREATE INDEX idx_service_entries_closing ON service_entries(monthly_closing_id);
CREATE INDEX idx_service_entries_date ON service_entries(execution_date);

-- 5. Tabela de Notas Fiscais (NFS-e)
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    monthly_closing_id UUID NOT NULL UNIQUE REFERENCES monthly_closings(id) ON DELETE CASCADE,
    invoice_number VARCHAR(50) NOT NULL,
    verification_code VARCHAR(50),
    issue_date DATE NOT NULL,
    due_date DATE NOT NULL,
    payment_date DATE,
    amount NUMERIC(12, 2) NOT NULL,
    payment_account VARCHAR(100),
    status invoice_status_enum NOT NULL DEFAULT 'ISSUED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_invoices_status_due_date ON invoices(status, due_date);
CREATE INDEX idx_invoices_number ON invoices(invoice_number);

-- 6. Tabela de Anexos e Entregáveis (S3 / Storage)
CREATE TABLE attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_entry_id UUID REFERENCES service_entries(id) ON DELETE CASCADE,
    monthly_closing_id UUID REFERENCES monthly_closings(id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    file_size INTEGER NOT NULL,
    category attachment_category_enum NOT NULL DEFAULT 'DELIVERABLE',
    file_url TEXT NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_attachments_service ON attachments(service_entry_id);
CREATE INDEX idx_attachments_closing ON attachments(monthly_closing_id);
CREATE INDEX idx_attachments_invoice ON attachments(invoice_id);
`;

export const FOLDER_STRUCTURE_DOC = `sistema-recebiveis-fullstack/
├── prisma/
│   ├── schema.prisma              # Definição do schema relacional, enums e índices PostgreSQL
│   └── migrations/                # Histórico de migrações automáticas
├── src/
│   ├── app/                       # Next.js App Router (ou rotas Express /src/server)
│   │   ├── api/
│   │   │   ├── closings/
│   │   │   │   ├── route.ts       # POST cria fechamento, GET lista consolidados
│   │   │   │   └── [id]/
│   │   │   │       ├── pdf/
│   │   │   │       │   └── route.ts  # Endpoint de compilação e streaming de PDF
│   │   │   │       ├── invoice/
│   │   │   │       │   └── route.ts  # Upload da NFS-e (PDF/XML) e avanço de estado
│   │   │   │       └── payment/
│   │   │   │           └── route.ts  # Baixa de pagamento recebido
│   │   │   ├── services/
│   │   │   │   └── route.ts       # CRUD de serviços e upload de entregáveis
│   │   │   ├── clients/
│   │   │   │   └── route.ts       # Gestão de clientes e modelos de cobrança
│   │   │   └── upload/
│   │   │       └── presigned/
│   │   │           └── route.ts   # Gera Presigned URLs para S3/R2 direto do browser
│   │   ├── dashboard/             # Painel Financeiro (A Faturar, A Receber, Recebidos)
│   │   ├── servicos/              # Tela de Lançamento e Acompanhamento de Serviços
│   │   ├── fechamentos/           # Máquina de estados e ciclo de faturamento
│   │   └── layout.tsx             # Shell com sidebar, header e breadcrumbs
│   ├── server/
│   │   ├── actions/
│   │   │   └── closingActions.ts  # Server Actions para mutações com revalidação
│   │   ├── services/
│   │   │   ├── closingService.ts  # Regras de negócio de corte mensal e consolidação
│   │   │   ├── pdfService.ts      # Renderização profissional com Puppeteer / @react-pdf
│   │   │   └── storageService.ts  # Integração AWS S3 / Cloudflare R2 / Supabase
│   │   └── db/
│   │       └── prisma.ts          # Singleton de conexão PrismaClient com connection pooling
│   ├── components/
│   │   ├── closings/
│   │   │   ├── ReceivablesReportPDF.tsx  # Documento PDF formatado para impressão/download
│   │   │   ├── StateMachineBadge.tsx     # Indicador visual do ciclo de cobrança
│   │   │   └── WhatsAppBillingModal.tsx  # Templates de mensagens com 1-clique
│   │   ├── dashboard/
│   │   │   ├── KpiCard.tsx
│   │   │   └── OverdueAlerts.tsx
│   │   └── ui/                    # Componentes base (shadcn/ui + Tailwind)
│   └── lib/
│       ├── formatters.ts          # Máscaras de CNPJ/CPF, moeda BRL e datas
│       └── validations.ts         # Schemas Zod para validação de formulários e payloads
├── .env.example
├── package.json
└── tsconfig.json
`;

export const SERVER_ACTION_ENDPOINT_CODE = `// src/server/services/closingService.ts
// Server Action e Endpoint Handler para compilar serviços do mês e gerar relatório de recebíveis

import { prisma } from '@/server/db/prisma';
import { renderToStream } from '@react-pdf/renderer'; // ou Puppeteer para HTML -> PDF
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

export interface CompileClosingInput {
  clientId: string;
  referenceMonth: string; // "YYYY-MM"
  notes?: string;
}

/**
 * Server Action: Compila os serviços concluídos do mês e cria/atualiza o Fechamento Mensal
 */
export async function compileMonthlyClosingAction(input: CompileClosingInput) {
  const { clientId, referenceMonth, notes } = input;

  return await prisma.$transaction(async (tx) => {
    // 1. Busca dados do Tomador (Cliente)
    const client = await tx.client.findUnique({
      where: { id: clientId },
      include: {
        services: {
          where: {
            status: 'COMPLETED',
            monthlyClosingId: null, // Apenas serviços ainda não faturados
            executionDate: {
              // Filtra o mês de referência
              gte: new Date(\`\${referenceMonth}-01T00:00:00.000Z\`),
              lte: new Date(\`\${referenceMonth}-31T23:59:59.999Z\`),
            },
          },
          include: { attachments: true },
        },
      },
    });

    if (!client) throw new Error('Cliente não encontrado.');

    // 2. Calcula os totais com base no modelo de cobrança
    const servicesAmount = client.services.reduce(
      (sum, s) => sum + Number(s.amount),
      0
    );

    let fixedRateAmount = 0;
    if (client.billingModel === 'FIXED_MONTHLY' || client.billingModel === 'HYBRID') {
      fixedRateAmount = Number(client.baseMonthlyRate);
    }

    const totalAmount = fixedRateAmount + servicesAmount;

    // 3. Upsert no Fechamento Mensal
    const closing = await tx.monthlyClosing.upsert({
      where: {
        clientId_referenceMonth: {
          clientId,
          referenceMonth,
        },
      },
      create: {
        clientId,
        referenceMonth,
        closingDate: new Date(),
        fixedRateAmount,
        servicesAmount,
        totalAmount,
        status: 'DRAFT',
        notes,
      },
      update: {
        fixedRateAmount,
        servicesAmount,
        totalAmount,
        notes,
      },
    });

    // 4. Vincula os serviços selecionados ao fechamento criado
    if (client.services.length > 0) {
      await tx.serviceEntry.updateMany({
        where: {
          id: { in: client.services.map((s) => s.id) },
        },
        data: {
          monthlyClosingId: closing.id,
        },
      });
    }

    return {
      success: true,
      closingId: closing.id,
      totalAmount,
      servicesCount: client.services.length,
    };
  });
}

// ----------------------------------------------------------------------------------
// ROUTE HANDLER: GET /api/closings/[id]/pdf
// Renderiza o PDF formatado do Relatório de Recebíveis com streaming HTTP
// ----------------------------------------------------------------------------------

import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const closingId = params.id;

  const closing = await prisma.monthlyClosing.findUnique({
    where: { id: closingId },
    include: {
      client: true,
      services: {
        include: { attachments: true },
        orderBy: { executionDate: 'asc' },
      },
      invoice: true,
      attachments: true,
    },
  });

  if (!closing) {
    return NextResponse.json({ error: 'Fechamento não encontrado' }, { status: 404 });
  }

  // Dados do Prestador de Serviços configurados
  const providerProfile = {
    businessName: process.env.PROVIDER_BUSINESS_NAME || 'Vectra Soluções e Consultoria Ltda.',
    cnpj: process.env.PROVIDER_CNPJ || '38.492.108/0001-95',
    email: process.env.PROVIDER_EMAIL || 'financeiro@vectratech.com.br',
    pixKey: process.env.PROVIDER_PIX_KEY || '38.492.108/0001-95',
  };

  // Criação do documento PDF (via @react-pdf/renderer ou template HTML)
  // Exemplo de cabeçalho para download inline / attachment:
  const filename = \`Relatorio_Recebiveis_\${closing.client.tradeName}_\${closing.referenceMonth}.pdf\`;

  return new NextResponse('...stream_binario_do_pdf...', {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': \`inline; filename="\${filename}"\`,
      'Cache-Control': 'no-cache',
    },
  });
}
`;
