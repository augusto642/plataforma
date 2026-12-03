'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '../../components/AuthView';
import styles from '../../components/AuthView.module.css';
import { OAuthButtons } from '../../components/OAuthButtons';
import { PasswordToggleButton } from '../../components/PasswordToggleButton';
import { validateRegisterFields, type RegisterFieldErrors } from '../../components/auth-validation';
import { useAuth } from '../../context/AuthContext';
import { track, trackPageview } from '../../lib/analytics';
import {
  captureUtmFromUrl,
  clearStoredDiagnosticToken,
  readAttributionProps,
  readPlanIntentProps,
  readStoredDiagnosticToken,
  readStoredUtm,
} from '../../lib/attribution';
import { clearOnboardingChoices } from '../../lib/onboardingChoices';
import { evaluatePasswordStrength } from './components/PasswordStrengthMeter';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const fieldId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLParagraphElement>(null);
  const hintRef = useRef<HTMLElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [errorTick, setErrorTick] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});

  useEffect(() => {
    captureUtmFromUrl();
    trackPageview();
    router.prefetch('/perfil-inicial');
    router.prefetch('/dashboard');
  }, [router]);

  const charCount = Array.from(password).length;
  const passwordMeetsMinimum = charCount >= 8;
  const strength = evaluatePasswordStrength(password);

  useGSAP(
    () => {
      if (errorTick === 0) return;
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
    { dependencies: [errorTick] },
  );

  useGSAP(
    () => {
      if (!passwordMeetsMinimum || !hintRef.current) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(
        hintRef.current,
        { scale: 0.96, opacity: 0.55 },
        { scale: 1, opacity: 1, duration: 0.32, ease: 'sine.out', clearProps: 'transform,opacity' },
      );
    },
    { dependencies: [passwordMeetsMinimum] },
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const validation = validateRegisterFields({
      email,
      password,
      adultConfirmed,
      termsAccepted,
      privacyAcknowledged,
    });

    if (validation.email || validation.password || validation.consent) {
      setFieldErrors(validation);
      setError(validation.email || validation.password || validation.consent || '');
      setErrorTick((t) => t + 1);
      return;
    }

    setFieldErrors({});
    setError('');
    setPending(true);
    const attribution = { ...readPlanIntentProps(), ...readAttributionProps(), source: 'register' };
    track('signup_submit', 'register_submit', attribution);
    try {
      const result = await register({
        email: email.trim(),
        password,
        adultConfirmed,
        termsAccepted,
        privacyAcknowledged,
        deferLearningProfile: true,
        ...readStoredUtm(),
        ...readStoredDiagnosticToken(),
      });
      if (!result.success) {
        setError(result.error || 'Não foi possível criar sua conta. Tente novamente.');
        setErrorTick((t) => t + 1);
        return;
      }
      track('signup_success', 'register_submit', attribution);
      clearStoredDiagnosticToken();
      clearOnboardingChoices();
      router.replace('/perfil-inicial');
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout mode="register">
      <div className={styles.intro}>
        <h1>Crie sua conta</h1>
        <p className={styles.description}>Preencha seu e-mail e crie uma senha. O perfil inicial fica opcional para depois.</p>
      </div>

      {error && (
        <p ref={alertRef} id={`${fieldId}-error`} className={styles.error} role="alert">
          {error}
        </p>
      )}

      <form ref={formRef} className={styles.form} method="post" noValidate onSubmit={submit}>
        <div className={styles.field}>
          <label htmlFor={`${fieldId}-email`}>E-mail</label>
          <input
            id={`${fieldId}-email`}
            className={styles.input}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="seu.email@exemplo.com"
            maxLength={254}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? `${fieldId}-email-error` : undefined}
            required
          />
          {fieldErrors.email && (
            <small id={`${fieldId}-email-error`} className={styles.fieldErrorText}>
              {fieldErrors.email}
            </small>
          )}
        </div>

        <div className={styles.field}>
          <div className={styles.fieldHeader}>
            <label htmlFor={`${fieldId}-password`}>Senha</label>
          </div>
          <div className={styles.passwordWrap}>
            <input
              id={`${fieldId}-password`}
              className={`${styles.input} ${styles.passwordInput}`}
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Mínimo de 8 caracteres"
              minLength={8}
              maxLength={128}
              value={password}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={`${fieldId}-password-hint${fieldErrors.password ? ` ${fieldId}-password-error` : ''}`}
              onChange={(event) => {
                setPassword(event.target.value);
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }}
              required
            />
            <PasswordToggleButton
              controlsId={`${fieldId}-password`}
              visible={showPassword}
              onToggle={() => setShowPassword(!showPassword)}
              className={styles.passwordToggleBtn}
            />
          </div>

          <div className={styles.strengthWrap}>
            <div className={styles.strengthBars} aria-hidden="true">
              {[1, 2, 3, 4].map((seg) => {
                const active = seg <= strength.level;
                const activeCls =
                  strength.level === 1
                    ? styles.strengthSegActive1
                    : strength.level === 2
                      ? styles.strengthSegActive2
                      : strength.level === 3
                        ? styles.strengthSegActive3
                        : styles.strengthSegActive4;
                return <span key={seg} className={`${styles.strengthSeg} ${active ? activeCls : ''}`} />;
              })}
            </div>
            <div className={styles.strengthRow}>
              <small
                ref={hintRef}
                id={`${fieldId}-password-hint`}
                aria-live="polite"
                className={passwordMeetsMinimum ? styles.validHint : undefined}
              >
                {passwordMeetsMinimum ? '✓ Mínimo de 8 caracteres atingido.' : 'Use pelo menos 8 caracteres.'}
              </small>
              {password.length > 0 && <span>{strength.text}</span>}
            </div>
          </div>

          {fieldErrors.password && (
            <small id={`${fieldId}-password-error`} className={styles.fieldErrorText}>
              {fieldErrors.password}
            </small>
          )}
        </div>

        <fieldset
          className={styles.consentsGroup}
          data-invalid={Boolean(fieldErrors.consent)}
          aria-describedby={fieldErrors.consent ? `${fieldId}-consent-error` : undefined}
        >
          <legend className="sr-only">Confirmações obrigatórias de cadastro e LGPD</legend>

          <label className={styles.consent}>
            <input
              type="checkbox"
              name="adultConfirmed"
              checked={adultConfirmed}
              onChange={(event) => {
                setAdultConfirmed(event.target.checked);
                if (fieldErrors.consent) setFieldErrors((prev) => ({ ...prev, consent: undefined }));
              }}
              required
            />
            <span>
              Confirmo que tenho 18 anos ou mais para participar do alfa externo.{' '}
              <Link href="/politica-de-idade" target="_blank" rel="noopener noreferrer">
                Política de idade
              </Link>
            </span>
          </label>

          <label className={styles.consent}>
            <input
              type="checkbox"
              name="termsAccepted"
              checked={termsAccepted}
              onChange={(event) => {
                setTermsAccepted(event.target.checked);
                if (fieldErrors.consent) setFieldErrors((prev) => ({ ...prev, consent: undefined }));
              }}
              required
            />
            <span>
              Li e aceito os{' '}
              <Link href="/termos" target="_blank" rel="noopener noreferrer">
                Termos de Uso
              </Link>
              .
            </span>
          </label>

          <label className={styles.consent}>
            <input
              type="checkbox"
              name="privacyAcknowledged"
              checked={privacyAcknowledged}
              onChange={(event) => {
                setPrivacyAcknowledged(event.target.checked);
                if (fieldErrors.consent) setFieldErrors((prev) => ({ ...prev, consent: undefined }));
              }}
              required
            />
            <span>
              Li e estou ciente da{' '}
              <Link href="/privacidade" target="_blank" rel="noopener noreferrer">
                Política de Privacidade
              </Link>
              .
            </span>
          </label>

          {fieldErrors.consent && (
            <small id={`${fieldId}-consent-error`} className={styles.fieldErrorText}>
              {fieldErrors.consent}
            </small>
          )}
        </fieldset>

        <button type="submit" className={styles.primary} disabled={pending} aria-busy={pending}>
          {pending ? 'Criando conta…' : 'Criar conta'}
        </button>
      </form>

      <OAuthButtons
        appearance="access"
        dividerText="ou crie sua conta com"
        requireConsent={true}
        externalConsent={{ adultConfirmed, termsAccepted, privacyAcknowledged }}
        onMissingConsent={() => {
          const msg = validateRegisterFields({
            email: 'placeholder@nexuscode.dev',
            password: 'placeholder-password',
            adultConfirmed,
            termsAccepted,
            privacyAcknowledged,
          }).consent;
          if (msg) {
            setFieldErrors((prev) => ({ ...prev, consent: msg }));
            setError(msg);
            setErrorTick((t) => t + 1);
          }
        }}
      />
    </AuthLayout>
  );
}
