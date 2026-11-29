/** E-mail normalizado (minúsculas, sem espaços). */
export function normalizeAuthEmail(email: string): string {
  return email.trim().toLowerCase();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidAuthEmail(email: string): boolean {
  return EMAIL_RE.test(normalizeAuthEmail(email));
}

/** Qualquer e-mail com formato válido (sem restrição de domínio). */
export function isAllowedAuthEmail(email: string): boolean {
  return isValidAuthEmail(email);
}

export function authEmailDomainErrorMessage(): string {
  return 'Informe um e-mail válido.';
}

/** Lança se o e-mail não tiver formato válido. */
export function assertAllowedAuthEmail(email: string): string {
  const normalized = normalizeAuthEmail(email);
  if (!isAllowedAuthEmail(normalized)) {
    throw new Error(authEmailDomainErrorMessage());
  }
  return normalized;
}
