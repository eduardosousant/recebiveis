import { Check, Code2, Copy, Database, FileCode, FolderTree, Layers, Terminal } from 'lucide-react';
import React, { useState } from 'react';
import { 
  FOLDER_STRUCTURE_DOC, 
  PRISMA_SCHEMA_CODE, 
  SERVER_ACTION_ENDPOINT_CODE, 
  SQL_DDL_CODE 
} from '../../lib/architectureDocs';

export const ArchitectureView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'prisma' | 'sql' | 'folders' | 'serverAction'>('prisma');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (code: string, key: string) => {
    navigator.clipboard.writeText(code);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 bg-neutral-100 px-2.5 py-1 rounded-md mb-2">
            <Database className="w-3.5 h-3.5 text-neutral-800" />
            <span>Engenharia & Arquitetura Full-Stack</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Documentação Técnica do Sistema
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Schemas relacionais, DDL PostgreSQL, estrutura modular de pastas e Server Action compiladora de relatórios.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const code =
                activeTab === 'prisma'
                  ? PRISMA_SCHEMA_CODE
                  : activeTab === 'sql'
                  ? SQL_DDL_CODE
                  : activeTab === 'folders'
                  ? FOLDER_STRUCTURE_DOC
                  : SERVER_ACTION_ENDPOINT_CODE;
              handleCopy(code, activeTab);
            }}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-neutral-900 rounded-lg hover:bg-neutral-800 transition-colors inline-flex items-center gap-1.5 shadow-xs"
          >
            {copiedKey === activeTab ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copiado com Sucesso!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar Código da Aba</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tabs de Seleção */}
      <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-xl border border-neutral-200/80 overflow-x-auto">
        <button
          onClick={() => setActiveTab('prisma')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
            activeTab === 'prisma'
              ? 'bg-white text-neutral-900 shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Database className="w-3.5 h-3.5 text-blue-600" />
          <span>1. Schema Prisma (PostgreSQL)</span>
        </button>

        <button
          onClick={() => setActiveTab('sql')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
            activeTab === 'sql'
              ? 'bg-white text-neutral-900 shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Terminal className="w-3.5 h-3.5 text-amber-600" />
          <span>2. SQL DDL Nativo</span>
        </button>

        <button
          onClick={() => setActiveTab('folders')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
            activeTab === 'folders'
              ? 'bg-white text-neutral-900 shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <FolderTree className="w-3.5 h-3.5 text-emerald-600" />
          <span>3. Estrutura de Pastas</span>
        </button>

        <button
          onClick={() => setActiveTab('serverAction')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
            activeTab === 'serverAction'
              ? 'bg-white text-neutral-900 shadow-xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Code2 className="w-3.5 h-3.5 text-purple-600" />
          <span>4. Server Action & PDF Route</span>
        </button>
      </div>

      {/* Code Display Area */}
      <div className="bg-neutral-950 text-neutral-100 rounded-xl overflow-hidden border border-neutral-800 shadow-lg">
        {/* Terminal Header */}
        <div className="bg-neutral-900 px-4 py-3 border-b border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-green-500/80 inline-block" />
            <span className="text-xs font-mono text-neutral-400 ml-2">
              {activeTab === 'prisma'
                ? 'prisma/schema.prisma'
                : activeTab === 'sql'
                ? 'migrations/0001_initial_schema.sql'
                : activeTab === 'folders'
                ? 'project_architecture_tree.txt'
                : 'src/server/services/closingService.ts'}
            </span>
          </div>

          <button
            onClick={() => {
              const code =
                activeTab === 'prisma'
                  ? PRISMA_SCHEMA_CODE
                  : activeTab === 'sql'
                  ? SQL_DDL_CODE
                  : activeTab === 'folders'
                  ? FOLDER_STRUCTURE_DOC
                  : SERVER_ACTION_ENDPOINT_CODE;
              handleCopy(code, activeTab);
            }}
            className="text-xs font-mono text-neutral-400 hover:text-white inline-flex items-center gap-1.5 px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 transition-colors"
          >
            {copiedKey === activeTab ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span>Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>

        {/* Code Content */}
        <pre className="p-5 font-mono text-xs overflow-x-auto leading-relaxed max-h-[600px] text-neutral-200">
          <code>
            {activeTab === 'prisma' && PRISMA_SCHEMA_CODE}
            {activeTab === 'sql' && SQL_DDL_CODE}
            {activeTab === 'folders' && FOLDER_STRUCTURE_DOC}
            {activeTab === 'serverAction' && SERVER_ACTION_ENDPOINT_CODE}
          </code>
        </pre>
      </div>

      {/* Explicações e Decisões de Arquitetura */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-neutral-200">
          <div className="font-bold text-xs uppercase tracking-wider text-neutral-500 mb-2">
            Modelagem Relacional & Integridade
          </div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Relacionamentos 1:N com chaves estrangeiras com restrição <code className="text-neutral-900 bg-neutral-100 px-1 py-0.5 rounded">ON DELETE RESTRICT</code> para impedir exclusão acidental de tomadores com histórico financeiro e <code className="text-neutral-900 bg-neutral-100 px-1 py-0.5 rounded">ON DELETE CASCADE</code> para anexos fiscais.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-neutral-200">
          <div className="font-bold text-xs uppercase tracking-wider text-neutral-500 mb-2">
            Máquina de Estados Confiável
          </div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            O fechamento consolida o mês impedindo duplicidade através do índice único <code className="text-neutral-900 bg-neutral-100 px-1 py-0.5 rounded">@@unique([clientId, referenceMonth])</code>. Transições estritas garantem que uma NF só seja emitida após validação prévia.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-neutral-200">
          <div className="font-bold text-xs uppercase tracking-wider text-neutral-500 mb-2">
            Storage e Armazenamento S3
          </div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Arquivos de comprovação técnica, relatórios consolidados em PDF e XMLs de NFS-e são indexados na tabela <code className="text-neutral-900 bg-neutral-100 px-1 py-0.5 rounded">Attachment</code> com presigned URLs seguras e storage desacoplado.
          </p>
        </div>
      </div>
    </div>
  );
};
