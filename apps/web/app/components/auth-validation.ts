export interface RegisterValidationInput {
  email: string;
  password: string;
  adultConfirmed: boolean;
  termsAccepted: boolean;
  privacyAcknowledged: boolean;
}

export interface RegisterFieldErrors {
  email?: string;
  password?: string;
  consent?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmailFormat(rawEmail: string): boolean {
  return EMAIL_PATTERN.test(rawEmail.trim());
}

export function validateRegisterFields(input: RegisterValidationInput): RegisterFieldErrors {
  const errors: RegisterFieldErrors = {};

  if (!input.email.trim()) {
    errors.email = 'Informe seu e-mail para criar a conta.';
  } else if (!isValidEmailFormat(input.email)) {
    errors.email = 'Informe um e-mail válido (ex.: nome@exemplo.com).';
  }

  const charCount = Array.from(input.password).length;
  if (charCount === 0) {
    errors.password = 'Crie uma senha de acesso.';
  } else if (charCount < 8) {
    errors.password = `Use pelo menos 8 caracteres (faltam ${8 - charCount}).`;
  }

  const missing: string[] = [];
  if (!input.termsAccepted) missing.push('Termos de Uso');
  if (!input.privacyAcknowledged) missing.push('Política de Privacidade');
  if (!input.adultConfirmed) missing.push('confirmação de 18 anos ou mais');

  if (missing.length > 0) {
    errors.consent = `Para continuar, marque: ${missing.join(', ')}.`;
  }

  return errors;
}

export function validateLoginFields(email: string, password: string): { email?: string; password?: string } {
  const errors: { email?: string; password?: string } = {};
  if (!email.trim()) {
    errors.email = 'Informe o e-mail da sua conta.';
  } else if (!isValidEmailFormat(email)) {
    errors.email = 'Informe um e-mail válido (ex.: nome@exemplo.com).';
  }

  if (!password) {
    errors.password = 'Informe sua senha para entrar.';
  }

  return errors;
}
