const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email is required.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) {
    return 'Password is required.';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  return null;
}

export function validateCompanyName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return 'Company name must be at least 2 characters.';
  }
  if (trimmed.length > 120) {
    return 'Company name must be 120 characters or less.';
  }
  return null;
}

export function validateSlug(slug: string): string | null {
  const trimmed = slug.trim();
  if (!trimmed) {
    return 'Workspace slug is required.';
  }
  if (!SLUG_REGEX.test(trimmed)) {
    return 'Use lowercase letters, numbers, and hyphens only.';
  }
  return null;
}
