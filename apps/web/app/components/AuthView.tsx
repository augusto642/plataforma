'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import React, { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { validateLoginFields } from './auth-validation';
import { AuthWorkspacePreview } from './AuthWorkspacePreview';
import Logo from './Logo';
import { OAuthButtons } from './OAuthButtons';
import { PasswordToggleButton } from './PasswordToggleButton';
import { oauthErrorMessage } from '../lib/oauth-errors';
import { prefillRecoveryEmail } from '../lib/recovery-email';
import { useAuth } from '../context/AuthContext';
import styles from './AuthView.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP);
  gsap.ticker.lagSmoothing(0);
}

interface AuthViewProps {
  onAuth: (user: { id: string; name: string; email: string; role: string }) => void;
}

// A moldura não controla formulários, sessão, etapas ou redirecionamentos.
export function AuthLayout({
  mode,
  children,
}: {
  mode: 'login' | 'register';
  children: React.ReactNode;
}) {
  const register = mode === 'register';
  const rootRef = useRef<HTMLDivElement>(null);
  const switcherRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const hasMounted = useRef(false);

  const [animationsEnabled, setAnimationsEnabled] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setAnimationsEnabled(!mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useGSAP(
    () => {
      if (!animationsEnabled) {
        gsap.set('[data-auth-enter]', { clearProps: 'transform,opacity' });
        return;
      }

      gsap.fromTo(
        '[data-auth-enter]',
        { y: 8, opacity: 0.35 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        },
      );
    },
    { dependencies: [animationsEnabled], scope: rootRef },
  );

  useGSAP(
    () => {
      const nav = switcherRef.current;
      const bar = indicatorRef.current;
      if (!nav || !bar) return;
      const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (!active) return;

      const vars = { x: active.offsetLeft, width: active.offsetWidth };
      if (!hasMounted.current || !animationsEnabled) {
        gsap.set(bar, vars);
      } else {
        gsap.to(bar, { ...vars, duration: 0.38, ease: 'power2.out', overwrite: 'auto' });
      }
      hasMounted.current = true;
    },
    { dependencies: [mode, animationsEnabled], scope: switcherRef },
  );

  return (
    <div ref={rootRef} className={styles.access}>
      <a href="#main-auth" className={styles.skipLink}>
        Pular para o conteúdo
      </a>

      <header className={styles.header} data-auth-enter>
        <Link href="/" className={styles.homeLink} aria-label="Nexus Code — início">
          <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={152} height={36} />
        </Link>
        <Link href="/" className={styles.backLink}>
          <span aria-hidden="true">←</span> Voltar ao início
        </Link>
      </header>

      <main id="main-auth" tabIndex={-1} className={styles.layout}>
        <AuthWorkspacePreview mode={mode} />

        <div className={styles.card} data-auth-enter>
          <nav ref={switcherRef} className={styles.switcher} aria-label="Acesso à plataforma">
            <span ref={indicatorRef} className={styles.switcherIndicator} aria-hidden="true" />
            <Link href="/login" aria-current={!register ? 'page' : undefined}>
              Entrar
            </Link>
            <Link href="/register" aria-current={register ? 'page' : undefined}>
              Criar conta
            </Link>
          </nav>
          <div className={styles.cardBody}>{children}</div>
        </div>
      </main>

      <footer className={styles.footer}>
        <span>© 2026 Nexus Code</span>
        <nav className={styles.footerLinks} aria-label="Links legais e navegação">
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos</Link>
          <Link href="/politica-de-idade">Política de idade</Link>
          <Link href="/">Voltar ao início</Link>
        </nav>
      </footer>
    </div>
  );
}

export default function AuthView({ onAuth }: AuthViewProps) {
  const { login } = useAuth();
  const pathname = usePathname();
  // A IDE também usa AuthView como tela de acesso; mantenha sua moldura atual.
  const branded = pathname === '/login' || pathname === '/login/';
  const searchParams = useSearchParams();
  const fieldId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const oauthErrorCode = searchParams.get('oauth_error');
  const oauthError = oauthErrorMessage(oauthErrorCode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [needsAgeConfirmation, setNeedsAgeConfirmation] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(oauthError);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [errorTick, setErrorTick] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useGSAP(
    () => {
      if (errorTick === 0 || !branded) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (alertRef.current) {
        gsap.fromTo(
          alertRef.current,
          { y: -4, opacity: 0.35 },
          { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out', clearProps: 'transform,opacity' },
        );
      }
      if (formRef.current) {
        gsap
          .timeline({ overwrite: 'auto' })
          .to(formRef.current, { x: -3, duration: 0.08, ease: 'sine.inOut' })
          .to(formRef.current, { x: 3, duration: 0.08, ease: 'sine.inOut' })
          .to(formRef.current, { x: -2, duration: 0.07, ease: 'sine.inOut' })
          .to(formRef.current, { x: 0, duration: 0.08, ease: 'power2.out', clearProps: 'transform' });
      }
    },
    { dependencies: [errorTick, branded] },
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (branded) {
      const validation = validateLoginFields(email, password);
      if (validation.email || validation.password) {
        setFieldErrors(validation);
        setAuthError(validation.email || validation.password || null);
        setErrorTick((t) => t + 1);
        return;
      }
      setFieldErrors({});
    }

    setIsLoading(true);

    try {
      const result = await login(email.trim(), password, adultConfirmed);

      if (!result.success) {
        if (result.errorCode === 'AUTH_ADULT_ELIGIBILITY_REQUIRED') setNeedsAgeConfirmation(true);
        setAuthError(
          branded && result.errorCode === 'AUTH_INVALID_CREDENTIALS'
            ? 'E-mail ou senha incorretos. Confira os dados ou redefina sua senha.'
            : result.error || 'Falha ao autenticar.',
        );
        setErrorTick((t) => t + 1);
        return;
      }

      onAuth({
        id: result.user?.id || email,
        email: result.user?.email || email,
        name: result.user?.name || email.split('@')[0] || 'Desenvolvedor',
        role: result.user?.role || 'student',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Falha ao autenticar.';
      setAuthError(message);
      setErrorTick((t) => t + 1);
    } finally {
      setIsLoading(false);
    }
  };

  const errorBannerId = `${fieldId}-auth-error`;

  const content = (
    <>
      {branded ? (
        <div className={styles.intro}>
          <h1>Entre na Nexus Code</h1>
          <p className={styles.description}>Entre com seu e-mail ou conta vinculada.</p>
        </div>
      ) : (
        <div className="pb-6 mb-6 border-b border-border-subtle">
          <h1 className="font-headline text-headline-sm font-bold text-white">Entrar na Nexus Code</h1>
          <p className="text-xs text-dark-on-surface-variant mt-1">Entre com seu e-mail ou conta vinculada.</p>
        </div>
      )}

      {authError && (
        <div
          ref={alertRef}
          id={errorBannerId}
          role="alert"
          className={
            branded
              ? styles.error
              : 'mb-5 p-3.5 rounded-lg bg-red-950/40 border border-red-800/50 text-red-300 text-xs'
          }
        >
          {authError}
        </div>
      )}

      {!branded && (
        <>
          <div className="mb-6">
            <OAuthButtons dividerText={null} />
          </div>

          <div className="relative flex items-center mb-6">
            <div className="w-full border-t border-border-subtle" />
            <span className="absolute left-1/2 -translate-x-1/2 shrink-0 whitespace-nowrap bg-dark-surface-container-low px-3 font-code text-xs text-dark-on-surface-variant">
              ou com e-mail
            </span>
          </div>
        </>
      )}

      <form ref={formRef} method="post" noValidate={branded} onSubmit={handleLogin} className={branded ? styles.form : 'space-y-4'}>
        <div className={branded ? styles.field : undefined}>
          <label
            htmlFor={`${fieldId}-email`}
            className={branded ? undefined : 'block font-label text-xs font-semibold text-white mb-1.5'}
          >
            E-mail
          </label>
          <input
            id={`${fieldId}-email`}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }}
            placeholder="seu.email@exemplo.com"
            aria-invalid={branded ? Boolean(fieldErrors.email || authError) : undefined}
            aria-describedby={branded && authError ? errorBannerId : undefined}
            required
            className={branded ? styles.input : legacyInput}
          />
        </div>

        <div className={branded ? styles.field : undefined}>
          <div className={branded ? styles.fieldHeader : 'flex items-center justify-between mb-1.5'}>
            <label
              htmlFor={`${fieldId}-password`}
              className={branded ? undefined : 'font-label text-xs font-semibold text-white'}
            >
              Senha
            </label>
          </div>
          {branded ? (
            <div className={styles.passwordWrap}>
              <input
                id={`${fieldId}-password`}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }}
                placeholder="Sua senha"
                aria-invalid={Boolean(fieldErrors.password || authError)}
                aria-describedby={authError ? errorBannerId : undefined}
                required
                className={`${styles.input} ${styles.passwordInput}`}
              />
              <PasswordToggleButton
                controlsId={`${fieldId}-password`}
                visible={showPassword}
                onToggle={() => setShowPassword(!showPassword)}
                className={styles.passwordToggleBtn}
              />
            </div>
          ) : (
            <div className="relative">
              <input
                id={`${fieldId}-password`}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }}
                placeholder="Sua senha"
                required
                className={`${legacyInput} pr-12`}
              />
              <PasswordToggleButton
                controlsId={`${fieldId}-password`}
                visible={showPassword}
                onToggle={() => setShowPassword(!showPassword)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/[0.07] hover:text-white aria-pressed:text-[#a78bfa] focus-visible:outline-2 focus-visible:outline-[#a78bfa]"
              />
            </div>
          )}
          {branded && (
            <Link href="/recuperar-senha" className={styles.helpLink} onNavigate={() => prefillRecoveryEmail(email)}>
              Esqueci minha senha
            </Link>
          )}
        </div>

        {(!branded || needsAgeConfirmation) && (
          <label
            className={
              branded ? styles.consent : 'flex items-start gap-2.5 text-xs leading-relaxed text-dark-on-surface-variant'
            }
          >
            <input
              type="checkbox"
              checked={adultConfirmed}
              onChange={(event) => setAdultConfirmed(event.target.checked)}
              className={branded ? undefined : 'mt-0.5 h-4 w-4 shrink-0 accent-[#8257E5]'}
            />
            <span>
              Confirmo que tenho 18 anos ou mais para participar do alfa externo.{' '}
              <Link
                href="/politica-de-idade"
                target="_blank"
                rel="noopener noreferrer"
                className={branded ? undefined : 'text-primary underline'}
              >
                Política de idade
              </Link>
            </span>
          </label>
        )}

        <button
          type="submit"
          disabled={isLoading}
          aria-busy={isLoading}
          className={
            branded
              ? styles.primary
              : 'w-full py-3 bg-primary hover:bg-dark-primary text-white font-label text-sm font-bold rounded transition-colors flex items-center justify-center gap-2 mt-4 disabled:opacity-50'
          }
        >
          <span>{isLoading ? 'Entrando…' : 'Entrar'}</span>
        </button>
      </form>

      {branded && <OAuthButtons appearance="access" requireConsent={oauthErrorCode === 'legal_consent_required'} />}
    </>
  );

  if (branded) return <AuthLayout mode="login">{content}</AuthLayout>;

  return (
    <div className="min-h-screen bg-dark-surface text-dark-on-surface font-body antialiased flex flex-col justify-between">
      <header className="h-20 px-8 flex items-center justify-between">
        <Logo />
        <div className="text-body-sm text-dark-on-surface-variant font-label">
          Não tem conta?{' '}
          <Link href="/register" className="text-primary hover:text-dark-primary font-semibold ml-1">
            Criar conta
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-dark-surface-container-low border border-border-strong rounded-xl p-8 relative">
          {content}
        </div>
      </main>

      <footer className="h-16 border-t border-border-subtle px-8 flex items-center justify-center text-xs font-code text-dark-on-surface-variant">
        © 2026 Nexus Code
      </footer>
    </div>
  );
}

const legacyInput =
  'w-full px-3.5 py-2.5 bg-dark-surface-container border border-border-subtle focus:border-primary focus:ring-1 focus:ring-primary rounded text-white text-xs font-body outline-none transition-colors placeholder:text-dark-on-surface-variant/60';
