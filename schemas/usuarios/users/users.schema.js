import Joi from 'joi';


export const ipPattern = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

// 2. PREVENIR TOKENS LARGOS SOSPECHOSOS (colaboradores/SSRF)
    // Ejemplo bloqueado: "test@abc123def456789012.oastify.com" (token largo hexadecimal)
    // Ejemplo bloqueado: "user@1234567890abcdef1234.interact.sh"
    // Ejemplo permitido: "admin@subdomain.empresa.com" (subdominio normal)
    // Ejemplo permitido: "test@mi-empresa.com" (guiones normales)
export const suspiciousTokenPattern = /^[a-f0-9]{16,}\./;

export const emailAntiSSRF = Joi.string()
  .email()
  .min(5)
  .max(60)
  .custom((value, helpers) => {
    const email = value.toLowerCase();
    const domain = email.split('@')[1];

    if (!domain) {
      return helpers.error('string.email');
    }

    if (ipPattern.test(domain)) {
      return helpers.error('email.ip.not.allowed');
    }

    if (suspiciousTokenPattern.test(domain)) {
      return helpers.error('email.suspicious.format');
    }

    // 3. ASEGURAR TLD VÁLIDO (debe tener punto y extensión)
    // Ejemplo bloqueado: "usuario@localhost" (sin TLD)
    // Ejemplo bloqueado: "test@servidor" (sin punto)
    // Ejemplo permitido: "user@empresa.com" (TLD válido)
    // Ejemplo permitido: "admin@servidor.local" (con punto y extensión)
    if (!domain.includes('.') || domain.split('.').length < 2) {
      return helpers.error('email.invalid.domain');
    }

    return value;
  })
  .messages({
    'string.min': 'El email debe tener al menos {#limit} caracteres.',
    'string.max': 'El email no puede tener más de {#limit} caracteres.',
    'string.email': 'El formato del correo electrónico no es válido.',
    'email.ip.not.allowed': 'El formato del correo electrónico no es válido.',
    'email.suspicious.format': 'El formato del correo electrónico no es válido.',
    'email.invalid.domain': 'El formato del correo electrónico no es válido.'
  });


export const authenticateUserSchema = Joi.object({
  email: emailAntiSSRF.required(),
  password: Joi.string().min(6).max(26).required().messages({
    'string.min': 'El nombre debe tener al menos {#limit} caracteres.',
    'string.max': 'El nombre no puede tener más de {#limit} caracteres.',
  }),
  // gReCaptchaToken: Joi.string().required(),
});

