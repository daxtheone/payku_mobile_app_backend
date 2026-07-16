// import { db } from '../libs/sequelize-replica.js';
import { db } from '../libs/sequelize.js';
import boom from '@hapi/boom';
import jwt from 'jsonwebtoken';
import config from '../config/config.js';
import moment from 'moment';

function validatortokenUserHandler(property){
  return async(req, res, next) => {
    try{
    const data = req[property]
    const authorization = data.authorization

    /* lugares de donde puede venir la información (property)   => req.body / req.params / req.query */
    if(authorization === '' || authorization === null || authorization === 'undefined' || (typeof authorization) === 'undefined' ){
      return next(boom.unauthorized("TokenNotFound"));
    }

    //validamos y extraemos el jwt, necesitamos validar que no este vencido
    const {email, userIdentificator, exp}  = jwt.verify(authorization, config.semilla)
    /* necesitamos validar que no este vencido y que exista email y los identificadores usados,
    existia key en const {email, accountIdentificador, userIdentificator, key, exp} ,
    lo quite y de aca abajo tambien y actualize con las que si se usan... ¿Esta bien ?
        if(exp <= moment().unix() || !email  || !key){
    */
    if(exp <= moment().unix() || !email  || !userIdentificator){
      return next(boom.unauthorized("Acceso no autorizado / Token expirado"))
    }

    const user = await db.models.Us_usuario.findOne({
      attributes: [
        'id',
        'identificador',
        'email',
        'estado',
        ['usus_acceso', 'access'],
      ],
      where: {
        email: email,
      },
    });

    if (user.dataValues.estado !== 1) {
      return next(boom.unauthorized("Usuario no activo"))
    }

    req.headers.ususId = user.dataValues.id;
    req.headers.ususEmail = user.dataValues.email;
    req.headers.ususIdentificador = user.dataValues.identificador;

  } catch (error) {
    return next(boom.unauthorized("Token inválido"))
  }
    next()
  }
}

export default validatortokenUserHandler
