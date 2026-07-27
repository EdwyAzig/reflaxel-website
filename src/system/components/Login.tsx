import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import { api } from '@cms/services/api';
import { AuthUser } from './auth';
import { FormField, FieldInput } from './FormField';
import logoWhite from '../Logo_White.png';

interface LoginProps {
  onLogin: (user: AuthUser) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Inserisci email e password');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.login(email.trim(), password);
      onLogin(res.user);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Accesso non riuscito';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex min-h-screen">
      <div
        className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12 text-white overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0f1523 0%, #1e293b 50%, #0f172a 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-20 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-indigo-500/15 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10">
          <img src={logoWhite} alt="Aldem" className="h-10 w-auto opacity-90" />
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <h2 className="text-4xl font-black leading-tight tracking-tight">
            Gestionale Flexius
          </h2>
          <p className="text-slate-400 text-lg leading-relaxed">
            Accedi per gestire preventivi, contatti e clienti del tuo showroom.
          </p>
        </div>

        <p className="relative z-10 text-slate-600 text-sm">
          © {new Date().getFullYear()} Aldem SRL
        </p>
      </div>

      <div
        className="flex-1 flex items-center justify-center p-6 sm:p-10"
        style={{ background: 'var(--surface-bg, #f1f5f9)' }}
      >
        <div className="w-full max-w-md">
          <div className="lg:hidden text-center mb-8">
            <div
              className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
              style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)' }}
            >
              <img src={logoWhite} alt="Aldem" className="h-8 w-auto" />
            </div>
            <h1 className="text-2xl font-black text-slate-900">Aldem CMS</h1>
          </div>

          <div className="card-static p-8 sm:p-10 shadow-lg">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-900">Bentornato</h2>
              <p className="text-slate-500 text-sm mt-1">Accedi con le tue credenziali</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <FormField label="Email" htmlFor="email" icon={Mail}>
                <FieldInput
                  id="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  hasIconLeft
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null); }}
                  placeholder="nome@aldem.it"
                />
              </FormField>

              <FormField
                label="Password"
                htmlFor="password"
                icon={Lock}
                iconRight={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="field-action"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Nascondi password' : 'Mostra password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                }
              >
                <FieldInput
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  hasIconLeft
                  hasIconRight
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(null); }}
                  placeholder="La tua password"
                />
              </FormField>

              {error && <div className="field-alert">{error}</div>}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full justify-center py-3.5 text-base disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <>
                    <LogIn size={18} />
                    Accedi
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-slate-400 mt-6">
            Accesso riservato al personale autorizzato
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
