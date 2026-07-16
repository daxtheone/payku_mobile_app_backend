// import { db } from '../libs/sequelize-replica.js';
import { db } from '../libs/sequelize.js';
import boom from '@hapi/boom';
import jwt from 'jsonwebtoken';
import config from '../config/config.js';

function validatortokenHandler(property){
  return async(req, res, next) => {
    try{
    const data = req[property]
    const authorization = data.authorization

    /* lugares de donde puede venir la información (property)   => req.body / req.params / req.query */
    if(authorization === '' || authorization === null || authorization === 'undefined' || (typeof authorization) === 'undefined' ){
      return next(boom.unauthorized("TokenNotFound"));
    }

    //validamos y extraemos el jwt, necesitamos validar que no este vencido
    const {email, accountIdentificador, userIdentificator, sessionIdentificator, rol, exp, isAdmin}  = jwt.verify(authorization, config.semilla)
    /* necesitamos validar que no este vencido y que exista email y los identificadores usados,
    existia key en const {email, accountIdentificador, userIdentificator, key, exp} ,
    lo quite y de aca abajo tambien y actualize con las que si se usan... ¿Esta bien ?
        if(exp <= moment().unix() || !email  || !key){
    */
  // console.log('exp:: ',exp)
  // console.log('email:: ',email)

    // exp <= moment().unix() || !email  || !accountIdentificador  || !userIdentificator
    if(exp <= moment().unix() || !email || !userIdentificator){
      return next(boom.unauthorized("Acceso no autorizado / Token expirado"))
    }

    const userAccount = await db.models.Cu_permiso.findOne({
      attributes: [],
      include: [
        {
          model: db.models.Us_usuario,
          as: 'usuario',
          required:true,
          attributes: ['id', 'estado', 'email', 'identificador', 'cname', 'cnameEstado', 'logiIdentificator', 'tipoanulaciondebito'],
          where: {
            identificador:userIdentificator,
            estado: 1
          }
        },
        {
          model: db.models.Cu_cuenta,
          as: 'cuenta',
          required:true,
          attributes: ['id', 'estado', 'mpmoId', 'identificador', 'complianceValid', 'bancoNumerocuenta', 'logo','declaracionsii', 'razonsocial', 'nombrefantasia', 'morcIdPayout', 'morcIdTransferencia', 'debtor'],
          where: {
            identificador:accountIdentificador,
            estado: 1
          },
          include: [
            {
              model: db.models.Mp_moneda,
              as: 'moneda',
              required: true,
              attributes: ['codigo'],
            },
          ],
        },
      ]
    });
    if (userAccount) {
      //return reply(boom.unauthorized('Acceso no autorizado'), res);

      if (userAccount.cuenta.dataValues.estado !== 1) {
        return next(boom.unauthorized("Acceso no autorizado / Usuario no activo"))
      }
      if (userAccount.cuenta.dataValues.estado !== 1) {
        return next(boom.unauthorized("Acceso no autorizado / Usuario no activo"))
      }
      if (userAccount.usuario.dataValues.estado !== 1) {
        return next(boom.unauthorized("Usuario no activo"))
      }

      if(userAccount.usuario.dataValues.logiIdentificator === 'off' && !isAdmin){ 
        return next(boom.unauthorized("TOKEN_OFF"))
      }

      if(!(sessionIdentificator === userAccount.usuario.dataValues.logiIdentificator )){ 
        // Buscar en lo_login si el sessionIdentificator tiene adad_id (login por admin)
        const loginRecord = await db.models.Lo_login.findOne({
          where: { identificator: sessionIdentificator }
        });
        // Si hay registro y adad_id  es null, retornar error de otra sesión activa (Para login admin no aplicara esto)
        if (loginRecord && loginRecord.adadId === null) {
          return next(boom.unauthorized("OTHER_SESSION_ACTIVE"));
        }
      }
      req.headers.cucuId = userAccount.cuenta.dataValues.id;
      req.headers.identificador = userAccount.cuenta.dataValues.identificador;
      req.headers.monedaID = userAccount.cuenta.dataValues.mpmoId; //id de la moneda de la cuenta
      req.headers.complianceValid = userAccount.cuenta.dataValues.complianceValid;
      req.headers.logo = userAccount.cuenta.dataValues.logo;
      req.headers.cname = userAccount.usuario.dataValues.cname;
      req.headers.cnameEstado = userAccount.usuario.dataValues.cnameEstado;
      req.headers.ususId = userAccount.usuario.dataValues.id;
      req.headers.ususEmail = userAccount.usuario.dataValues.email;
      req.headers.ususIdentificador = userAccount.usuario.dataValues.identificador;
      req.headers.mpmoCodigo = userAccount.cuenta.dataValues.moneda.codigo; //****codigo de moneda */
      req.headers.declaracionsii = userAccount.cuenta.dataValues.declaracionsii
      req.headers.haveBankAccount = (userAccount.cuenta.dataValues.bancoNumerocuenta)?1:0;
      req.headers.razonsocial = userAccount.cuenta.dataValues.razonsocial;
      req.headers.nombreFantansia = userAccount.cuenta.dataValues.nombrefantasia;
      req.headers.morcIdPayout = userAccount.cuenta.dataValues.morcIdPayout;
      req.headers.morcIdTransferencia = userAccount.cuenta.dataValues.morcIdTransferencia;
      req.headers.debtor = userAccount.cuenta.dataValues.debtor;
      req.headers.logiIdentificator = userAccount.usuario.dataValues.logiIdentificator;
      req.headers.tipoanulaciondebito = userAccount.usuario.dataValues.tipoanulaciondebito;
      req.headers.rol = rol || 'user'; // default 'user' para tokens existentes sin rol

    } else if (rol === 'delegado' && accountIdentificador) {
      // Validar acceso delegado: buscar en Cu_permiso_ext -> Cu_permiso -> Cu_cuenta
      const delegatedAccess = await db.models.Cu_permiso_ext.findOne({
        where: { status: 1 },
        include: [
          {
            model: db.models.Us_usuario,
            as: 'usuario',
            required: true,
            attributes: [
              'id',
              'estado',
              'email',
              'identificador',
              'cname',
              'logiIdentificator',
              'tipoanulaciondebito'
            ],
            where: {
              identificador: userIdentificator,
              estado: 1
            }
          },
          {
            model: db.models.Cu_permiso,
            as: 'permiso',
            required: true,
            include: [
              {
                model: db.models.Cu_cuenta,
                as: 'cuenta',
                required: true,
                attributes: [
                  'id',
                  'estado',
                  'mpmoId',
                  'identificador',
                  'complianceValid',
                  'bancoNumerocuenta',
                  'logo',
                  'declaracionsii',
                  'razonsocial',
                  'nombrefantasia',
                  'morcIdPayout',
                  'morcIdTransferencia',
                  'debtor'
                ],
                where: {
                  identificador: accountIdentificador,
                  estado: 1
                },
                include: [
                  {
                    model: db.models.Mp_moneda,
                    as: 'moneda',
                    required: true,
                    attributes: ['codigo'],
                  },
                ],
              }
            ]
          }
        ]
      });

      if (!delegatedAccess) {
        return next(boom.unauthorized("Acceso no autorizado / Sin permiso delegado a esta cuenta"))
      }

      const cuentaDelegada = delegatedAccess.permiso.cuenta;
      const usuarioDelegado = delegatedAccess.usuario;

      if (cuentaDelegada.dataValues.estado !== 1) {
        return next(boom.unauthorized("Acceso no autorizado / Cuenta no activa"))
      }
      if (usuarioDelegado.dataValues.estado !== 1) {
        return next(boom.unauthorized("Usuario no activo"))
      }
      if (usuarioDelegado.dataValues.logiIdentificator === 'off' && !isAdmin) {
        return next(boom.unauthorized("TOKEN_OFF"))
      }
      if (!(sessionIdentificator === usuarioDelegado.dataValues.logiIdentificator)) {
        const loginRecord = await db.models.Lo_login.findOne({
          where: { identificator: sessionIdentificator }
        });
        if (loginRecord && loginRecord.adadId === null) {
          return next(boom.unauthorized("OTHER_SESSION_ACTIVE"));
        }
      }

      req.headers.cucuId = cuentaDelegada.dataValues.id;
      req.headers.identificador = cuentaDelegada.dataValues.identificador;
      req.headers.monedaID = cuentaDelegada.dataValues.mpmoId;
      req.headers.complianceValid = cuentaDelegada.dataValues.complianceValid;
      req.headers.logo = cuentaDelegada.dataValues.logo;
      req.headers.cname = usuarioDelegado.dataValues.cname;
      req.headers.ususId = usuarioDelegado.dataValues.id;
      req.headers.ususEmail = usuarioDelegado.dataValues.email;
      req.headers.ususIdentificador = usuarioDelegado.dataValues.identificador;
      req.headers.mpmoCodigo = cuentaDelegada.dataValues.moneda.codigo;
      req.headers.declaracionsii = cuentaDelegada.dataValues.declaracionsii;
      req.headers.haveBankAccount = (cuentaDelegada.dataValues.bancoNumerocuenta) ? 1 : 0;
      req.headers.razonsocial = cuentaDelegada.dataValues.razonsocial;
      req.headers.nombreFantansia = cuentaDelegada.dataValues.nombrefantasia;
      req.headers.morcIdPayout = cuentaDelegada.dataValues.morcIdPayout;
      req.headers.morcIdTransferencia = cuentaDelegada.dataValues.morcIdTransferencia;
      req.headers.debtor = cuentaDelegada.dataValues.debtor;
      req.headers.logiIdentificator = usuarioDelegado.dataValues.logiIdentificator;
      req.headers.tipoanulaciondebito = usuarioDelegado.dataValues.tipoanulaciondebito;
      req.headers.rol = 'delegado';

    } else {
      // Buscar usuario por email
      const user2 = await db.models.Us_usuario.findOne({
        attributes: [
          'id',
          'identificador',
          'email',
          'estado',
          'cname',
          'cnameEstado',
          'logiIdentificator',
          'tipoanulaciondebito',
          ['usus_acceso', 'access'],
        ],
        where: {
          email: email,
        },
      });

      if (!user2) {
        return next(boom.unauthorized("Acceso no autorizado / Usuario no activo"))
      }

      if (user2.dataValues.estado != 1) {
        return next(boom.unauthorized("Debe verificar su email"))
      }

      // Verificar si es un subusuario con acceso delegado (existe en cu_permiso_ext)
      const delegatedAccessForSubuser = await db.models.Cu_permiso_ext.findOne({
        where: { 
          ususId: user2.dataValues.id,
          status: 1 
        },
        include: [
          {
            model: db.models.Cu_permiso,
            as: 'permiso',
            required: true,
            include: [
              {
                model: db.models.Us_usuario,
                as: 'usuario',
                required: true,
                where: { estado: 1 },
              },
              {
                model: db.models.Cu_cuenta,
                as: 'cuenta',
                required: true,
                attributes: ['id', 'estado', 'mpmoId', 'identificador', 'complianceValid', 'bancoNumerocuenta', 'logo', 'declaracionsii', 'razonsocial', 'nombrefantasia', 'morcIdPayout', 'morcIdTransferencia', 'debtor'],
                where: {
                  estado: 1
                },
                include: [
                  {
                    model: db.models.Mp_moneda,
                    as: 'moneda',
                    required: true,
                    attributes: ['codigo'],
                  },
                ],
              }
            ]
          }
        ]
      });

      // Si el token es delegado pero ya no tiene ningún permiso activo (subusuario eliminado)
      if (rol === 'delegado' && !delegatedAccessForSubuser) {
        return next(boom.unauthorized("Acceso no autorizado / Sin permiso delegado o token expirado"));
      }

      // Si es subusuario con acceso delegado, usar la cuenta delegada
      if (delegatedAccessForSubuser) {
        const cuentaDelegada = delegatedAccessForSubuser.permiso.cuenta;

        if (user2.dataValues.logiIdentificator === 'off' && !isAdmin) {
          return next(boom.unauthorized("TOKEN_OFF"))
        }
        if (!(sessionIdentificator === user2.dataValues.logiIdentificator)) {
          const loginRecord = await db.models.Lo_login.findOne({
            where: { identificator: sessionIdentificator }
          });
          if (loginRecord && loginRecord.adadId === null) {
            return next(boom.unauthorized("OTHER_SESSION_ACTIVE"));
          }
        }

        req.headers.cucuId = cuentaDelegada.dataValues.id;
        req.headers.identificador = cuentaDelegada.dataValues.identificador;
        req.headers.monedaID = cuentaDelegada.dataValues.mpmoId;
        req.headers.complianceValid = cuentaDelegada.dataValues.complianceValid;
        req.headers.logo = cuentaDelegada.dataValues.logo;
        req.headers.cname = user2.dataValues.cname;
        req.headers.cnameEstado = user2.dataValues.cnameEstado;
        req.headers.ususId = user2.dataValues.id;
        req.headers.ususEmail = user2.dataValues.email;
        req.headers.ususIdentificador = user2.dataValues.identificador;
        req.headers.mpmoCodigo = cuentaDelegada.dataValues.moneda.codigo;
        req.headers.declaracionsii = cuentaDelegada.dataValues.declaracionsii;
        req.headers.haveBankAccount = (cuentaDelegada.dataValues.bancoNumerocuenta) ? 1 : 0;
        req.headers.razonsocial = cuentaDelegada.dataValues.razonsocial;
        req.headers.nombreFantansia = cuentaDelegada.dataValues.nombrefantasia;
        req.headers.morcIdPayout = cuentaDelegada.dataValues.morcIdPayout;
        req.headers.morcIdTransferencia = cuentaDelegada.dataValues.morcIdTransferencia;
        req.headers.debtor = cuentaDelegada.dataValues.debtor;
        req.headers.logiIdentificator = user2.dataValues.logiIdentificator;
        req.headers.tipoanulaciondebito = user2.dataValues.tipoanulaciondebito;
        req.headers.rol = 'delegado';
        req.headers.isSubuser = true;
      } else {
        // Usuario sin cuenta y sin acceso delegado
        req.headers.cucuId = null;
        req.headers.identificador = null;
        req.headers.monedaID = null;
        req.headers.complianceValid = null;
        req.headers.logo = null;
        req.headers.cname = user2.dataValues.cname;
        req.headers.cnameEstado = user2.dataValues.cnameEstado;
        req.headers.ususId = user2.dataValues.id;
        req.headers.ususEmail = user2.dataValues.email;
        req.headers.ususIdentificador = user2.dataValues.identificador;
        req.headers.mpmoCodigo = null;
        req.headers.declaracionsii = null;
        req.headers.haveBankAccount = 0;
        req.headers.razonsocial = null;
        req.headers.nombreFantansia = null;
        req.headers.morcIdPayout = null;
        req.headers.morcIdTransferencia = null;
        req.headers.debtor = null;
        req.headers.logiIdentificator = user2.dataValues.logiIdentificator;
        req.headers.tipoanulaciondebito = user2.dataValues.tipoanulaciondebito;
        req.headers.rol = rol || 'user';
        req.headers.isSubuser = false;
      }
    }

  } catch (error) {
    // console.log('error:: ', error);
    return next(boom.unauthorized("Token inválido"))
  }
    next()
  }
}

export default validatortokenHandler
