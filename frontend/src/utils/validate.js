export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function isValidEmail(value) {
  return EMAIL_REGEX.test(String(value || '').trim());
}

export function isValidPassword(value) {
  const text = String(value || '');
  return text.length >= 8 && text.length <= 72 && /[A-Za-z]/.test(text) && /\d/.test(text);
}

export function isValidHex(value) {
  return HEX_REGEX.test(String(value || '').trim());
}

export function validateRegisterForm({ nombre, correo, contrasena, confirmacion }) {
  const errors = {};
  if (String(nombre || '').trim().length < 2) errors.nombre = 'Ingresa tu nombre completo.';
  if (!isValidEmail(correo)) errors.correo = 'Ingresa un correo electrónico válido.';
  if (!isValidPassword(contrasena)) {
    errors.contrasena = 'La contraseña debe tener 8+ caracteres, una letra y un número.';
  }
  if (contrasena !== confirmacion) errors.confirmacion = 'Las contraseñas no coinciden.';
  return errors;
}

export function validateLoginForm({ correo, contrasena }) {
  const errors = {};
  if (!isValidEmail(correo)) errors.correo = 'Ingresa un correo electrónico válido.';
  if (!contrasena) errors.contrasena = 'Ingresa tu contraseña.';
  return errors;
}

export function validateRecoverForm({ correo, token, nuevaContrasena, confirmacion }) {
  const errors = {};
  if (!isValidEmail(correo)) errors.correo = 'Ingresa un correo electrónico válido.';
  if (token !== undefined) {
    if (!token) errors.token = 'Pega el token de recuperación.';
    if (!isValidPassword(nuevaContrasena)) {
      errors.nuevaContrasena = 'La nueva contraseña debe tener 8+ caracteres, una letra y un número.';
    }
    if (nuevaContrasena !== confirmacion) errors.confirmacion = 'Las contraseñas no coinciden.';
  }
  return errors;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
