export function validateNewPassword(password: string, confirmation: string, currentPassword?: string) {
  const passwordError = password.length < 12 ? 'Use at least 12 characters.' : password.length > 128 ? 'Use no more than 128 characters.' : currentPassword && password === currentPassword ? 'Choose a different password from your current one.' : undefined;
  const confirmationError = confirmation !== password ? 'Passwords do not match.' : undefined;
  return { passwordError, confirmationError, valid: !passwordError && !confirmationError };
}
