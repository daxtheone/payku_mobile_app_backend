import Joi from 'joi';

/* Este esquema no permite parámetros, query ni body.
  Se utiliza para endpoints que no requieren parámetros, query ni body.
  Nota: evitar usars si el lado del cliente tiene paginación o filtro.
*/
export const emptyRequestSchema = Joi.object({
  params: Joi.object({}).unknown(false),
  query: Joi.object({}).unknown(false),
  body: Joi.object({}).unknown(false)
})
.unknown(false)
.messages({
  'object.unknown': 'Este endpoint no acepta parámetros, query ni body'
});


const OnlyNumberMessage = (campo) => `El ${campo} debe contener solo números`;

export const requestSchema = Joi.object({
  limit: Joi.string().pattern(/^\d+$/).optional().messages({
    'string.pattern.base': OnlyNumberMessage('limit')
  }),
  offset: Joi.string().pattern(/^\d+$/).optional().messages({
    'string.pattern.base': OnlyNumberMessage('offset')
  })
});
