import { Check, KeyRound, Lock, LogIn, Shield, UserCheck, X } from 'lucide-react';
import React, { useState } from 'react';
import { DEMO_USERS } from '../../lib/storage';
import { User } from '../../types';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: User) => void;
  currentUser: User | null;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLogin,
  currentUser,
}) => {
  if (!isOpen) return null;

  const [email, setEmail] = useState(currentUser?.email || 'admin@vectratech.com.br');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Look for matching demo user or create session
    const matched = DEMO_USERS.find(
      u => u.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (matched) {
      onLogin(matched);
      onClose();
    } else {
      // Allow login with any custom email entered by user (e.g. edfreakly@gmail.com)
      const customUser: User = {
        id: `usr-${Date.now()}`,
        name: email.split('@')[0].toUpperCase(),
        email: email.trim(),
        role: 'ADMIN',
        company: 'Vectra Tech Consulting',
      };
      onLogin(customUser);
      onClose();
    }
  };

  const handleQuickLogin = (demoUser: User) => {
    onLogin(demoUser);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-neutral-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-800 flex items-center justify-center text-amber-400">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">Login de Acesso ao Sistema</h3>
              <p className="text-[11px] text-neutral-400">
                Recebíveis Pro · Painel Corporativo
              </p>
            </div>
          </div>
          {currentUser && (
            <button
              onClick={onClose}
              className="p-1 text-neutral-400 hover:text-white rounded"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 text-xs">
          {/* Status info */}
          <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-600 leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold text-neutral-900 mb-1">
              <Shield className="w-3.5 h-3.5 text-blue-600" />
              <span>Acesso Rápido de Demonstração</span>
            </div>
            O sistema disponibiliza perfis pré-configurados para teste imediato. Selecione um perfil abaixo ou insira seu próprio e-mail.
          </div>

          {/* Quick preset logins */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-2">
              Contas de Acesso Disponíveis:
            </div>
            <div className="space-y-2">
              {DEMO_USERS.map(user => {
                const isSelected = currentUser?.id === user.id;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => handleQuickLogin(user)}
                    className={`w-full p-2.5 rounded-lg border text-left flex items-center justify-between transition-all ${
                      isSelected
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50 text-neutral-800'
                    }`}
                  >
                    <div>
                      <div className="font-bold flex items-center gap-1.5">
                        <span>{user.name}</span>
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${
                            isSelected
                              ? 'bg-neutral-800 text-neutral-200'
                              : 'bg-neutral-100 text-neutral-600'
                          }`}
                        >
                          {user.role === 'ADMIN' ? 'Administrador' : user.role === 'FINANCIAL' ? 'Financeiro' : 'Consultor'}
                        </span>
                      </div>
                      <div className={`text-[11px] font-mono mt-0.5 ${isSelected ? 'text-neutral-300' : 'text-neutral-500'}`}>
                        {user.email} · Senha: <strong>admin123</strong>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isSelected ? (
                        <span className="text-[10px] font-semibold text-emerald-400 inline-flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          <span>Ativo</span>
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-blue-600 hover:underline">
                          Entrar &rarr;
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manual Login Form */}
          <form onSubmit={handleSubmit} className="space-y-3 pt-3 border-t border-neutral-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              Ou Entre Manualmente:
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                E-mail Corporativo
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="seu.email@empresa.com.br"
                className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2.5 text-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-neutral-700 mb-1">
                Senha de Acesso
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-neutral-50 border border-neutral-200 rounded-lg p-2.5 text-neutral-900 focus:outline-none font-mono"
              />
            </div>

            {error && (
              <div className="text-[11px] text-red-600 bg-red-50 p-2 rounded border border-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 text-xs font-bold text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg transition-colors shadow-xs inline-flex items-center justify-center gap-2"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Acessar o Sistema</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
