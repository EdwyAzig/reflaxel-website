// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Mail, Lock, Eye, EyeOff, Loader2, LogIn, Sparkles } from 'lucide-react';
import { FormField, FieldInput } from '@cms/components/FormField';
import { AuthUser } from '@cms/components/auth';
import { DEMO_CREDENTIALS } from '@cms/demo/demoConfig';
import { api } from '@cms/services/api';
import { setActiveDemoUser } from '@cms/demo/demoConfig';
import {
  DEMO_APP_NAME,
  DEMO_APP_SHORT,
  DEMO_APP_TAGLINE,
  DEMO_COMPANY,
  DEMO_LOGO,
  DEMO_LOGO_LIGHT,
} from '@cms/demo/demoBranding';
import '@cms/cms-boot.css';
import '@cms/flexius-demo.css';
import '@cms/index.css';
import { initCmsDemoTheme } from './initCmsDemoTheme';

type LoginStep = 'intro' | 'email' | 'password' | 'submit' | 'done';

/** Types text smoothly via rAF — no stutter from setInterval. */
function useSmoothTypewriter(text: string, active: boolean, durationMs: number) {
  const [value, setValue] = useState('');

  useEffect(() => {
    if (!active) {
      setValue('');
      return;
    }

    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const len = Math.floor(progress * text.length);
      setValue(text.slice(0, len));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setValue(text);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, active, durationMs]);

  return value;
}

interface DemoLoginGateProps {
  onEnter: (user: AuthUser) => void;
}

export function DemoLoginGate({ onEnter }: DemoLoginGateProps) {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [step, setStep] = useState<LoginStep>(prefersReducedMotion ? 'submit' : 'intro');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [pulseBtn, setPulseBtn] = useState(false);
  const submittedRef = useRef(false);

  const emailTyping = useSmoothTypewriter(
    DEMO_CREDENTIALS.email,
    step === 'email',
    650,
  );

  const passwordTyping = useSmoothTypewriter(
    DEMO_CREDENTIALS.password,
    step === 'password',
    400,
  );

  useEffect(() => {
    initCmsDemoTheme();
  }, []);

  // Single timeline — no chained hooks fighting each other
  useEffect(() => {
    if (prefersReducedMotion) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    timers.push(setTimeout(() => setStep('email'), 450));
    timers.push(setTimeout(() => setStep('password'), 450 + 650 + 180));
    timers.push(setTimeout(() => {
      setStep('submit');
      setPulseBtn(true);
    }, 450 + 650 + 180 + 400 + 180));

    return () => timers.forEach(clearTimeout);
  }, [prefersReducedMotion]);

  const submitLogin = useCallback(async () => {
    if (submittedRef.current || loading) return;
    submittedRef.current = true;
    setLoading(true);
    try {
      const res = await api.login(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password);
      setActiveDemoUser(res.user as AuthUser);
      setStep('done');
      setExiting(true);
      setTimeout(() => onEnter(res.user as AuthUser), 320);
    } catch {
      submittedRef.current = false;
      setLoading(false);
    }
  }, [loading, onEnter]);

  useEffect(() => {
    if (step !== 'submit' || loading) return;
    const t = setTimeout(() => void submitLogin(), prefersReducedMotion ? 120 : 420);
    return () => clearTimeout(t);
  }, [step, loading, submitLogin, prefersReducedMotion]);

  const displayEmail =
    step === 'intro'
      ? ''
      : step === 'email'
        ? emailTyping
        : DEMO_CREDENTIALS.email;

  const displayPassword =
    step === 'intro' || step === 'email'
      ? ''
      : step === 'password'
        ? passwordTyping
        : DEMO_CREDENTIALS.password;

  const statusText =
    step === 'intro'
      ? tr("Preparazione accesso…")
      : step === 'email'
        ? tr("Inserimento email…")
        : step === 'password'
          ? tr("Inserimento password…")
          : loading
            ? tr("Accesso in corso…")
            : tr("Accesso automatico…");

  return (
    <div
      className={`fixed inset-0 flex min-h-[100dvh] transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="hidden lg:flex lg:w-[46%] xl:w-1/2 relative flex-col justify-center items-center p-10 xl:p-14 text-white overflow-hidden flexius-login-panel">
        <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full">
          <img
            src={DEMO_LOGO}
            alt={DEMO_APP_NAME}
            className="w-full max-w-[320px] h-auto object-contain mb-10"
          />
          <p className="text-sm font-semibold tracking-[0.2em] uppercase flexius-brand-accent mb-3">
            {DEMO_APP_SHORT}
          </p>
          <p className="text-slate-400 text-base leading-relaxed">
             {tr("Ambiente demo — gestione ordini, clienti e magazzino per il tuo showroom.")} </p>
          <p className="text-slate-600 text-xs mt-8 tracking-wide">{DEMO_APP_TAGLINE}</p>
        </div>
        <p className="absolute bottom-6 left-0 right-0 text-center text-slate-600 text-xs z-10">
          {DEMO_COMPANY}
        </p>
      </div>

      <div
        className="flex-1 flex items-center justify-center p-6 sm:p-10"
        style={{ background: 'var(--surface-bg, #f1f5f9)' }}
      >
        <div className="w-full max-w-md">
          <div className="lg:hidden text-center mb-8">
            <img src={DEMO_LOGO_LIGHT} alt={DEMO_APP_NAME} className="h-14 w-auto mx-auto mb-3 object-contain" />
            <h1 className="text-lg font-bold text-slate-900">{DEMO_APP_NAME}</h1>
            <p className="text-xs text-slate-500 mt-1">{DEMO_APP_TAGLINE}</p>
          </div>

          {step === 'intro' && (
            <div className="mb-6 flex items-center gap-2 rounded-xl px-4 py-3 text-sm flexius-demo-banner">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{tr("Accesso demo — credenziali inserite automaticamente")}</span>
            </div>
          )}

          <div className="card-static p-8 sm:p-10 shadow-lg">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-slate-900">{tr("Bentornato")}</h2>
              <p className="text-slate-500 text-sm mt-1 transition-opacity duration-200">{statusText}</p>
            </div>

            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                void submitLogin();
              }}
            >
              <FormField label="Email" htmlFor="demo-email" icon={Mail}>
                <FieldInput
                  id="demo-email"
                  type="email"
                  autoComplete="off"
                  hasIconLeft
                  readOnly
                  value={displayEmail}
                  placeholder={tr("nome@azienda.it")}
                  className={`transition-shadow duration-200 ${
                    step === 'email' ? 'ring-2 ring-indigo-400/50 shadow-sm' : ''
                  }`}
                />
              </FormField>

              <FormField
                label={tr("Password")}
                htmlFor="demo-password"
                icon={Lock}
                iconRight={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="field-action"
                    tabIndex={-1}
                    aria-label={showPassword ? tr("Nascondi password") : tr("Mostra password")}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                }
              >
                <FieldInput
                  id="demo-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="off"
                  hasIconLeft
                  hasIconRight
                  readOnly
                  value={displayPassword}
                  placeholder="••••••••"
                  className={`transition-shadow duration-200 ${
                    step === 'password' ? 'ring-2 ring-indigo-400/50 shadow-sm' : ''
                  }`}
                />
              </FormField>

              <button
                type="submit"
                disabled={loading || step === 'intro'}
                className={`btn-primary w-full justify-center py-3.5 text-base transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed ${
                  pulseBtn && !loading ? 'scale-[1.01]' : ''
                }`}
              >
                {loading ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <>
                    <LogIn size={18} />
                     {tr("Accedi")} </>
                )}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-slate-400 mt-6">
             {tr("Demo ·")} {DEMO_CREDENTIALS.email} / {DEMO_CREDENTIALS.password}
          </p>
        </div>
      </div>
    </div>
  );
}
