export function validatePassword(
  password: string,
  confirmPassword: string
): string | null {
  if (Array.from(password).length < 12) {
    return "Password must contain at least 12 characters.";
  }

  if (new TextEncoder().encode(password).length > 72) {
    return "Password exceeds the maximum allowed length.";
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must contain an uppercase letter.";
  }

  if (!/[a-z]/.test(password)) {
    return "Password must contain a lowercase letter.";
  }

  if (!/[0-9]/.test(password)) {
    return "Password must contain a number.";
  }

  if (!/[^A-Za-z0-9\s]/.test(password)) {
    return "Password must contain a special character.";
  }

  if (password !== confirmPassword) {
    return "Passwords do not match.";
  }

  return null;
}