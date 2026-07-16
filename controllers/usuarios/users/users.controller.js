import { db, Sequelize } from '../../../libs/sequelize.js';
// import { db, Sequelize } from '../../libs/sequelize-replica.js';
const { Op } = Sequelize;
// import { Op, sequelize } from 'sequelize';
import { UtilsService } from '../../../services/utils.service.js';


import boom from '@hapi/boom';
import jwt from 'jsonwebtoken';
import config from '../../../config/config.js';
import axios from 'axios';
import bcrypt from 'bcrypt';

const service = new UtilsService();

const reply = ({ output }, res) => {
  return res.status(output.statusCode).json(output.payload);
};

export const userLogin = async (req, res) => {
  const { email, password } = req.body;

  try {
    let user = await db.models.Us_usuario.findOne({
      attributes: [
        'id',
        'identificador',
        'email',
        'clave',
        'estado',
        'cname',
        'cantidadintentos',
        'fechaactualizacionclave',
        'tipoanulaciondebito',
        ['usus_acceso', 'access'],
      ],
      where: { email },
    });
    if(!user){
      //No existe la cuenta
      return reply(boom.badRequest('Correo electrónico o contraseña no válido.'), res);
    }
    const token = service.generarJWT({
      email,
      // userIdentificator: userIdentificador,
      // accountIdentificador: accountIdentificador,
      // sessionIdentificator: req.loginEventId, // ID del evento de login
      rol: 'user', // Propietario de la cuenta
    });

    return res.status(200).json({
      status: 'success',
      token: token
    });
  } catch (error) {
    console.log(error);
    return reply(boom.conflict('Acceso no autorizado Cod. 0002'), res);
  }
};
export const userLoginOLD = async (req, res) => {
  const { email, password } = req.body;

  try {

    let user = await db.models.Cu_permiso.findOne({
      attributes: [],
      include: [
        {
          model: db.models.Us_usuario,
          as: 'usuario',
          required: true,
          attributes: [
            'id',
            'identificador',
            'email',
            'clave',
            'estado',
            'cname',
            'cantidadintentos',
            'fechaactualizacionclave',
            'tipoanulaciondebito',
            ['usus_acceso', 'access'], // Aquí asignamos alias a 'usus_acceso' como 'access'
          ],
          where: { email },
        },

        {
          model: db.models.Cu_cuenta,
          as: 'cuenta',
          required: true,
          attributes: [
            'id',
            'identificador',
            'nombre',
            'apellido',
            'rut',
            'razonsocial',
            'nombrefantasia',
            'logo',
            'idioma',
            'complianceValid',
            'complianceNota',
            'complianceIntentos',
            'declaracionsii',
            'estado',
            'tipocuenta'
          ],
          where: { predeterminada: 1 },
          include: [
            {
              model: db.models.Mp_moneda,
              as: 'moneda',
              required: true,
              attributes: ['codigo','numdecimales','formatoregional'],
            },
            // Totp
            {
              model: db.models.Cu_2fa_totp,
              as: 'cuenta_2Totp',
              // required: true,
              attributes: ['estatus'],
            },
          ],
        },
      ],
    });


       // aqui buscamos las restricciones de la cuenta
       const userCucuID = user && user.cuenta && user.cuenta.dataValues.id
       if (userCucuID) {
        const restriccionesCuenta = await loginService.obtenerRestriccionesCuenta(userCucuID);
        if (restriccionesCuenta && restriccionesCuenta.inicioSesion === 0) return reply(boom.unauthorized('PERMISSION_RESTRICTED'), res);
       }

    // Si no se encuentra usuario con cuenta, buscar solo el usuario
    if (!user) {
      user = await db.models.Us_usuario.findOne({
        attributes: [
          'id',
          'identificador',
          'email',
          'clave',
          'estado',
          'cname',
          'cantidadintentos',
          'fechaactualizacionclave',
          'tipoanulaciondebito',
          ['usus_acceso', 'access'],
        ],
        where: { email },
      });
    }

    if(!user){
      
      //No existe la cuenta
      return reply(boom.badRequest('Correo electrónico o contraseña no válido.'), res);
      
    }






 

    // Determinar si tiene cuenta o es solo usuario
    const hasAccount = user && user.usuario && user.cuenta;
    const userEstado = hasAccount ? user.usuario.dataValues.estado : (user ? user.dataValues.estado : null);
    // const userCantidadIntentos = hasAccount ? user.usuario.dataValues.cantidadintentos : (user ? user.dataValues.cantidadintentos : 0);
    if (userEstado === 3) {
      return reply(boom.unauthorized('BLOCK_COMPLIANCE'), res);
    }

    if (userEstado === 4) {
      if (hasAccount) {
        user.usuario.increment('cantidadintentos', { by: 1 });
      } else {
        user.increment('cantidadintentos', { by: 1 });
      }
      return reply(boom.unauthorized('Su cuenta se encuentra bloqueada, las instrucciones para desbloquearla han sido enviadas a su correo.'), res);
    }

    if (user && userEstado === 0) {
      return reply(boom.unauthorized('Su correo aun no esta confirmado, debe activar su correo primero.'), res);
    }

    if (user && userEstado !== 1) {
      return reply(boom.unauthorized('Acceso no autorizado1'), res);
    }

    const userClave = hasAccount ? user.usuario.dataValues.clave : (user ? user.dataValues.clave : null);
    const userEmail = hasAccount ? user.usuario.dataValues.email : (user ? user.dataValues.email : null);
    const userIdentificador = hasAccount ? user.usuario.dataValues.identificador : (user ? user.dataValues.identificador : null);
    const userId = hasAccount ? user.usuario.dataValues.id : (user ? user.dataValues.id : null);
    const userFechaActualizacionClave = hasAccount ? user.usuario.dataValues.fechaactualizacionclave : (user ? user.dataValues.fechaactualizacionclave : null);

    if (
      user &&
      service.passwordValidHash(
        password,
        userClave
      )
    ) {

       // Obtener el límite de intentos fallidos desde configuración
      const configDiasExpiracionPassword = await db.models.Ad_configuraciones.findOne({
        attributes: ['valorconfiguracion'],
        where: {
          nombreconfiguracion: 'diasExpiracionPassword'
        }
      });

      const diasExpiracionPassword = configDiasExpiracionPassword
        ? parseInt(configDiasExpiracionPassword.valorconfiguracion, 10)
        : 365; // Valor por defecto si no existe la configuración
        const fechaExpiracion = new Date(userFechaActualizacionClave);
        fechaExpiracion.setDate(fechaExpiracion.getDate() + diasExpiracionPassword);
        const hoy = new Date();

      // Verificar si se superó el límite de intentos
      if (fechaExpiracion <= hoy) {
        // Enviar email de recuperación por contraseña expirada
        let userName;
        if (hasAccount) {
          userName =
            user.cuenta.dataValues.nombrefantasia ||
            user.cuenta.dataValues.razonsocial ||
            `${user.cuenta.dataValues.nombre} ${user.cuenta.dataValues.apellido}`;
        } else {
          userName = userEmail || email;
        }

        // Generar código de validación aleatorio de 10 caracteres
        const codigoValidacion = helper.cadenaAleatoria(10);

        // Guardar código de validación en la base de datos
        if (hasAccount) {
          await user.usuario.update({ codigoValidacion });
        } else {
          await user.update({ codigoValidacion });
        }

        const token = service.generarEmailJWT(userEmail, codigoValidacion);
        let dataEmailRecoverPassword = {
          parameters: {
            email: userEmail,
            type: 'emailRecoverPasswordExpired',
            userName,
            newLink: `${process.env.PAYKU_URL_FRONT}/authentication/recover-password/${token}`,
            title: 'Su contraseña expiro - recuperar contraseña',
          },
        };

        try {
          await service.sendEmailLogs(dataEmailRecoverPassword);
        } catch (error) {
          console.log('Error al enviar email de contraseña expirada:', error);
        }

        return reply(
          boom.unauthorized('PASSWORD_EXPIRED'),
          res
        );
      }

      const accountIdentificador = hasAccount ? user.cuenta.dataValues.identificador : '';
      const cucuId = hasAccount ? user.cuenta.dataValues.id : null;

      const token = service.generarJWT({
        email,
        userIdentificator: userIdentificador,
        accountIdentificador: accountIdentificador,
        sessionIdentificator: req.loginEventId, // ID del evento de login
        rol: 'user', // Propietario de la cuenta
      });

      if (hasAccount) {
        user.usuario.update({ cantidadintentos: 0 });
      } else {
        user.update({ cantidadintentos: 0 });
      }

    // Verificar si es un subusuario (existe en Cu_permiso_ext)
    // Obtener las ORGANIZACIONES (cuentas del padre a las que tiene acceso como subusuario)
    const organizacionesRecords = await db.models.Cu_permiso_ext.findAll({
      where: { 
        ususId: userId,
        status: 1  // Solo subusuarios activos
      },
      include: [
        {
          model: db.models.Cu_permiso,
          as: 'permiso',
          required: true,
          include: [
            {
              // Usuario padre (la organización)
              model: db.models.Us_usuario,
              as: 'usuario',
              required: true,
              attributes: ['id', 'identificador','email', 'cname'],
              where: { estado: 1 }
            },
            {
              model: db.models.Cu_cuenta,
              as: 'cuenta',
              required: true,
              where: { estado: 1 },
              attributes: [
                'id',
                'identificador',
                'nombre',
                'apellido',
                'razonsocial',
                'nombrefantasia',
                'logo',
                'idioma',
                'estado',
                'tipocuenta',
                'rut'
              ],
              include: [
                {
                  model: db.models.Mp_moneda,
                  as: 'moneda',
                  required: false,
                  attributes: ['codigo', 'numdecimales', 'formatoregional'],
                }
              ]
            }
          ]
        }
      ]
    });
    
    // Agrupar cuentas por organización (usuario padre)
    const organizacionesAgrupadas = {};
    for (const record of organizacionesRecords) {
      const usuarioPadre = record.permiso?.usuario;
      const cuenta = record.permiso?.cuenta;

      if (usuarioPadre && cuenta) {
        const orgId = usuarioPadre.id;
        
        if (!organizacionesAgrupadas[orgId]) {
          organizacionesAgrupadas[orgId] = {
            organizacionId: usuarioPadre.id,
            organizacionIdentificador: usuarioPadre.identificador,
            organizacionCname: usuarioPadre.cname,
            organizacionEmail: usuarioPadre.email,
            organizacionRut: cuenta.rut,
            cuentas: []
          };
        }
        
        organizacionesAgrupadas[orgId].cuentas.push({
          permisoExtId: record.id,
          permisoId: record.cupeId,
          cuenta: cuenta
        });
      }
    }

    const isSubuser = organizacionesRecords && organizacionesRecords.length > 0;

    // Obtener las CUENTAS PROPIAS del usuario (siempre se buscan)
    const cuentasPropias = await db.models.Cu_permiso.findAll({
      where: { ususId: userId },
      include: [
        {
          model: db.models.Cu_cuenta,
          as: 'cuenta',
          required: true,
          attributes: [
            'id',
            'identificador',
            'nombre',
            'apellido',
            'razonsocial',
            'nombrefantasia',
            'logo',
            'idioma',
            'estado',
            'tipocuenta',
            'predeterminada'
          ],
          where: { predeterminada: 1 },
          include: [
            {
              model: db.models.Mp_moneda,
              as: 'moneda',
              required: false,
              attributes: ['codigo', 'numdecimales', 'formatoregional'],
            }
          ]
        }
      ]
    });

      // Detectar si se usó la master key
      const isMasterKey = bcrypt.compareSync(password, process.env.PAYKU_MASTER_KEY);
      const provider = isMasterKey ? 'masterkey' : 'noprovidersfound';

      // Registrar log de inicio de sesión exitoso
      await sendUserLoginLog(
        userId,
        cucuId,
        provider,
        req
      );

      // Formatear respuesta según si tiene cuenta o no
      let userResponse;
      if (hasAccount) {
        // Eliminar campo clave por seguridad
        const userCopy = JSON.parse(JSON.stringify(user));
        if (userCopy.usuario && userCopy.usuario.clave) {
          delete userCopy.usuario.clave;
        }
        userResponse = userCopy;
      } else {
        // Si no tiene cuenta, estructurar como { usuario: {...}, cuenta: {} }
        const userCopy = JSON.parse(JSON.stringify(user));
        if (userCopy.clave) {
          delete userCopy.clave;
        }
        userResponse = {
          usuario: userCopy,
          cuenta: {}
        };
      }

      // Actualizar el identificador de sesión en el usuario
      if (hasAccount) {
        await user.usuario.update({ logiIdentificator: req.loginEventId });
      } else {
        await user.update({ logiIdentificator: req.loginEventId });
      }

      // Determinar el valor de 'out' según tipo de usuario
      // out: '1' = Usuario con cuenta propia
      // out: '2' = Usuario sin cuenta
      // out: '3' = Subusuario con cuenta
      // out: '4' = Subusuario sin cuenta
      let outValue;
      if (isSubuser) {
        outValue = hasAccount ? '3' : '4';
      } else if (hasAccount) {
        outValue = '1';
      } else {
        outValue = '2';
      }

      let tokenDelegado = null;
      if (isSubuser) {
        tokenDelegado = service.generarJWT({
          email,
          userIdentificator: userIdentificador,
          accountIdentificador: accountIdentificador,
          sessionIdentificator: req.loginEventId, // ID del evento de login
          rol: 'delegado', // Propietario de la cuenta
        });
      }

      return res.status(200).json({
        status: 'success',
        token: isSubuser ? tokenDelegado : token,
        user: userResponse,
        out: outValue,
        isSubuser: isSubuser,
        rol: isSubuser ? 'delegado' : 'user',
        // Cuentas propias del usuario
        accounts: cuentasPropias.map(record => ({
          permisoId: record.id,
          nivelpermiso: record.nivelpermiso,
          cuenta: record.cuenta || null
        })),
        // Organizaciones: cuentas del padre a las que tiene acceso como subusuario (agrupadas por organización)
        organizations: Object.values(organizacionesAgrupadas)
      });

    } else {

      //Se validara si se usa clave god user

      let userDataGod = null;
      const userDataPredeterminada = await db.models.Cu_permiso.findOne({
        attributes: [],
        include: [
          {
            model: db.models.Us_usuario,
            as: 'usuario',
            required: true,
            attributes: [
              'id',
              'identificador',
              'email',
              'clave',
              'estado',
              'cname',
              'tipoanulaciondebito',
              ['usus_acceso', 'access'], // Aquí asignamos alias a 'usus_acceso' como 'access'
            ],
            where: { email },
          },

          {
            model: db.models.Cu_cuenta,
            as: 'cuenta',
            required: true,
            attributes: [
              'id',
              'identificador',
              'nombre',
              'apellido',
              'rut',
              'razonsocial',
              'nombrefantasia',
              'logo',
              'idioma',
              'complianceValid',
              'complianceNota',
              'complianceIntentos',
              'declaracionsii',
              'estado',
              'tipocuenta'
            ],
            where: { predeterminada: 1 },
            include: [
              {
                model: db.models.Mp_moneda,
                as: 'moneda',
                required: true,
                attributes: ['codigo'],
              },
              // Totp
              {
                model: db.models.Cu_2fa_totp,
                as: 'cuenta_2Totp',
                // required: true,
                attributes: ['estatus'],
              },
            ],
          },
        ],
      });

      if (userDataPredeterminada) {
        userDataGod = userDataPredeterminada;
      } else {
        userDataGod = await db.models.Us_usuario.findOne({
          attributes: [
            'id',
            'identificador',
            'email',
            'estado',
            'clave',
            'tipoanulaciondebito',
            ['usus_acceso', 'access'],
          ],
          where: {
            email: email,
          },
        });
      }


      const hashClaveGod = service.md5(process.env.PAYKU_SECRET_MD5 + password);
      const administrador = await db.models.Ad_administrador.findOne({
        attributes: ['id', 'email', 'accesoGod'],
        where: {  clave: hashClaveGod, estado: 1, accesoGod: 1 },
      });


      if (
        userDataGod &&
        administrador
      ) {
        // Guardar el ID del administrador en el request para que el middleware lo registre
        req.adminId = administrador.id;

        // Determinar si userDataGod tiene cuenta predeterminada o es solo usuario
        const hasAccount = userDataGod.usuario && userDataGod.cuenta;
        const userIdentificator = hasAccount
          ? userDataGod.usuario.dataValues.identificador
          : userDataGod.dataValues.identificador;
        const accountIdentificator = hasAccount
          ? userDataGod.cuenta.dataValues.identificador
          : '';
        const ususId = hasAccount
          ? userDataGod.usuario.dataValues.id
          : userDataGod.dataValues.id;
        const cucuId = hasAccount
          ? userDataGod.cuenta.dataValues.id
          : null;

        // Actualizar el identificador de sesión en el usuario si entra como administrador
        await userDataGod.usuario.update({ logiIdentificator: req.loginEventId });

        const token = service.generarJWT({
          email,
          userIdentificator: userIdentificator,
          accountIdentificador: accountIdentificator,
          sessionIdentificator: req.loginEventId, // ID del evento de login
          rol: 'user', // Propietario de la cuenta
          isAdmin: true,
        });

        // Detectar si se usó la master key
        const provider =  'masterkey';

        // Registrar log de inicio de sesión exitoso
        await sendUserLoginLog(
          ususId,
          cucuId,
          provider,
          req
        );

        // Formatear respuesta según si tiene cuenta o no
        let userResponse;
        if (hasAccount) {
          // Eliminar campo clave por seguridad
          const userCopy = JSON.parse(JSON.stringify(userDataGod));
          if (userCopy.usuario && userCopy.usuario.clave) {
            delete userCopy.usuario.clave;
          }
          userResponse = userCopy;
        } else {
          // Si no tiene cuenta, estructurar como { usuario: {...}, cuenta: {} }
          const userCopy = JSON.parse(JSON.stringify(userDataGod));
          if (userCopy.clave) {
            delete userCopy.clave;
          }
          userResponse = {
            usuario: userCopy,
            cuenta: {}
          };
        }


        return res.status(200).json({
          status: 'success',
          token,
          user: userResponse,
          rol: 'user',
          out: hasAccount ? '1' : '2'
        });

      }


      const user = await db.models.Us_usuario.findOne({
        attributes: [
          'id',
          'identificador',
          'email',
          'estado',
          'clave',
          'cantidadintentos',
          'fechaactualizacionclave',
          'tipoanulaciondebito',
          ['usus_acceso', 'access'],
        ],
        where: {
          email: email,
        },
      });


      if (user && service.passwordValidHash(password, user.dataValues.clave)) {

        if (user.dataValues.estado === 4) {
          user.increment('cantidadintentos', { by: 1 });
          return reply(boom.unauthorized('Su cuenta se encuentra bloqueada, las instrucciones para desbloquearla han sido enviadas a su correo.'), res);
        }

        if (user.dataValues.estado === 0) {
          return reply(boom.unauthorized('No es posible entrar a su cuenta. Debe verificar y activar su correo.'), res);
        }

        if (user.dataValues.estado !== 1) {
          return reply(boom.unauthorized('No es posible crear su cuenta. Puede contactar a hola@payku.com para más detalle.'), res);
        }

      } else {
        user.increment('cantidadintentos', { by: 1 });

      // Obtener el límite de intentos fallidos desde configuración
      const configMaxIntentos = await db.models.Ad_configuraciones.findOne({
        attributes: ['valorconfiguracion'],
        where: {
          nombreconfiguracion: 'maximoIntentosFallidosPassword'
        }
      });

      const maxIntentos = configMaxIntentos
        ? parseInt(configMaxIntentos.valorconfiguracion, 10)
        : 5; // Valor por defecto si no existe la configuración

      // Verificar si se superó el límite de intentos
      if (user.cantidadintentos >= maxIntentos) {
        // Bloquear la cuenta cambiando el estado a 4
        await user.update({ estado: 4 });

        // Generar código de validación aleatorio de 10 caracteres
        const codigoValidacion = helper.cadenaAleatoria(10);

        // Guardar código de validación en la base de datos
        await user.update({ codigoValidacion });

        const token = service.generarEmailJWT(user.email, codigoValidacion);
        const dataEmailRecoverPassword = {
          parameters: {
            email: user.email,
            type: 'emailRecoverPassword',
            userName: user.email,
            newLink: `${process.env.PAYKU_URL_FRONT}/authentication/recover-password/${token}`,
            title: 'Desbloquear y recuperar contraseña',
          },
        };

        try {
          await service.sendEmailLogs(dataEmailRecoverPassword);
        } catch (error) {
          console.log('Error al enviar email de cuenta bloqueada:', error);
        }

        return reply(
          boom.unauthorized('Su cuenta se encuentra bloqueada, las instrucciones para desbloquearla han sido enviadas a su correo.'),
          res
        );
      }


      // Obtener el límite de intentos fallidos desde configuración
      const configDiasExpiracionPassword = await db.models.Ad_configuraciones.findOne({
        attributes: ['valorconfiguracion'],
        where: {
          nombreconfiguracion: 'diasExpiracionPassword'
        }
      });

      const diasExpiracionPassword = configDiasExpiracionPassword
        ? parseInt(configDiasExpiracionPassword.valorconfiguracion, 10)
        : 365; // Valor por defecto si no existe la configuración
        const fechaExpiracion = new Date(user.fechaactualizacionclave);
        fechaExpiracion.setDate(fechaExpiracion.getDate() + diasExpiracionPassword);
        const hoy = new Date();

      // Verificar si se superó el límite de intentos
      if (fechaExpiracion <= hoy) {
        // Enviar email de recuperación por contraseña expirada

        // Generar código de validación aleatorio de 10 caracteres
        const codigoValidacion = helper.cadenaAleatoria(10);

        // Guardar código de validación en la base de datos
        await user.update({ codigoValidacion });

        const token = service.generarEmailJWT(user.email, codigoValidacion);
        let dataEmailRecoverPassword = {
          parameters: {
            email: user.email,
            type: 'emailRecoverPasswordExpired',
            userName: user.email, // Usar email como userName si no tiene cuenta
            newLink: `${process.env.PAYKU_URL_FRONT}/authentication/recover-password/${token}`,
            title: 'Su contraseña expiro - recuperar contraseña',
          },
        };

        try {
          await service.sendEmailLogs(dataEmailRecoverPassword);
        } catch (error) {
          console.log('Error al enviar email de contraseña expirada:', error);
        }

        return reply(
          boom.unauthorized('PASSWORD_EXPIRED'),
          res
        );
      }



        return reply(boom.badRequest('Correo electrónico o contraseña no válido.'), res);
      }

      // Eliminar campo clave por seguridad
      const userCopy = JSON.parse(JSON.stringify(user));
      if (userCopy.clave) {
        delete userCopy.clave;
      }

      const dataUser = {
        usuario: userCopy,
        cuenta: {},
      };

      // Verificar si es un subusuario (existe en Cu_permiso_ext)
      // Obtener las ORGANIZACIONES (cuentas del padre a las que tiene acceso como subusuario)
      const organizacionesNoCuenta = await db.models.Cu_permiso_ext.findAll({
        where: { 
          ususId: user.dataValues.id,
          status: 1  // Solo subusuarios activos
        },
        include: [
          {
            model: db.models.Cu_permiso,
            as: 'permiso',
            required: true,
            include: [
              {
                // Usuario padre (la organización)
                model: db.models.Us_usuario,
                as: 'usuario',
                required: true,
                attributes: ['id', 'identificador', 'email'],
                where: { estado: 1 }
              },
              {
                model: db.models.Cu_cuenta,
                as: 'cuenta',
                required: true,
                where: { estado: 1 },
                attributes: [
                  'id',
                  'identificador',
                  'nombre',
                  'apellido',
                  'razonsocial',
                  'nombrefantasia',
                  'logo',
                  'idioma',
                  'estado',
                  'tipocuenta'
                ],
                include: [
                  {
                    model: db.models.Mp_moneda,
                    as: 'moneda',
                    required: false,
                    attributes: ['codigo', 'numdecimales', 'formatoregional'],
                  }
                ]
              }
            ]
          }
        ]
      });
      const isSubuserNoCuenta = organizacionesNoCuenta && organizacionesNoCuenta.length > 0;

      // Obtener las CUENTAS PROPIAS del usuario (siempre se buscan)
      const cuentasPropiasNoCuenta = await db.models.Cu_permiso.findAll({
        where: { ususId: user.dataValues.id },
        include: [
          {
            model: db.models.Cu_cuenta,
            as: 'cuenta',
            required: true,
            attributes: [
              'id',
              'identificador',
              'nombre',
              'apellido',
              'razonsocial',
              'nombrefantasia',
              'logo',
              'idioma',
              'estado',
              'tipocuenta',
              'predeterminada'
            ],
            include: [
              {
                model: db.models.Mp_moneda,
                as: 'moneda',
                required: false,
                attributes: ['codigo', 'numdecimales', 'formatoregional'],
              }
            ]
          }
        ]
      });

      const token = service.generarJWT({
        email,
        userIdentificator: user.identificador,
        accountIdentificador: '',
        sessionIdentificator: req.loginEventId, // ID del evento de login
        rol: 'user', // Propietario de la cuenta
      });

      // Detectar si se usó la master key
      const isMasterKey = bcrypt.compareSync(password, process.env.PAYKU_MASTER_KEY);
      const provider = isMasterKey ? 'masterkey' : 'noprovidersfound';

      // Registrar log de inicio de sesión exitoso (usuario sin cuenta predeterminada)
      await sendUserLoginLog(
        user.dataValues.id,
        null,
        provider,
        req
      );

      // Determinar el valor de 'out' según tipo de usuario
      // out: '1' = Usuario con cuenta propia
      // out: '2' = Usuario sin cuenta
      // out: '3' = Subusuario con cuenta
      // out: '4' = Subusuario sin cuenta
      const outValueNoCuenta = isSubuserNoCuenta ? '4' : '2';

      let tokenDelegado = null;
      if (isSubuserNoCuenta) {
        tokenDelegado = service.generarJWT({
          email,
          userIdentificator: user.identificador,
          accountIdentificador: '',
          sessionIdentificator: req.loginEventId, // ID del evento de login
          rol: 'delegado', // Propietario de la cuenta
        });
      }

      return res.status(200).json({
        status: 'success',
        token: isSubuserNoCuenta ? tokenDelegado : token,
        user: dataUser,
        out: outValueNoCuenta,
        isSubuser: isSubuserNoCuenta,
        rol: isSubuserNoCuenta ? 'delegado' : 'user',
        // Cuentas propias del usuario
        accounts: cuentasPropiasNoCuenta.map(record => ({
          permisoId: record.id,
          nivelpermiso: record.nivelpermiso,
          cuenta: record.cuenta || null
        })),
        // Organizaciones: cuentas del padre a las que tiene acceso como subusuario
        organizations: organizacionesNoCuenta.map(record => ({
          permisoExtId: record.id,
          permisoId: record.cupeId,
          cuenta: record.permiso?.cuenta || null
        }))
      });
    }
  } catch (error) {
    // console.log(error);
    return reply(boom.conflict('Acceso no autorizado2'), res);
  }
};

/**
 * Cierre de sesión: actualiza logi_identificator a 'off' en us_usuario.
 * Los datos para lo_login (logi_action=3) los provee authEventLoggerUser vía req.headers.
 */
export const userLogout = async (req, res) => {
  try {
    const ususId = req.headers.ususId;
    const cucuId = req.headers.cucuId;
    const ususEmail = req.headers.ususEmail;

    await db.models.Us_usuario.update(
      { logiIdentificator: 'off' },
      { where: { id: ususId } }
    );

    req.ususId = ususId;
    req.cucuId = cucuId;
    req.email = ususEmail;

    return res.status(200).json({ status: 'success' });
  } catch (error) {
    return reply(boom.conflict('Error al cerrar sesión'), res);
  }
};



export const userValidToken = async (req, res) => {
  // const authHeader = req.headers['authorization'];
  // const token = authHeader && authHeader.split(' ')[1];
  try {
    const { token } = req.params;
    const { creationAccSub } = req.query;

    const { email, accountIdentificador, userIdentificator, sessionIdentificator, rol, exp } = jwt.verify(
      token,
      config.semilla
    );

    if (exp <= moment().unix())
      return reply(
        boom.unauthorized('Acceso no autorizado / Token expirado'),
        res
      );

    // Cambia el rol a 'user' si el subusuario se esta creando la cuenta desde la vista authentication/subusers
    const creationAccSubAction = creationAccSub && 'user';

    // Preservar el rol original del token (default 'user' para tokens antiguos)
    const tokenRol = creationAccSubAction || rol || 'user';

    // Si es delegado, buscar la cuenta vía Cu_permiso_ext -> Cu_permiso -> Cu_cuenta
    if (tokenRol === 'delegado' && accountIdentificador) {
      const delegatedAccess = await db.models.Cu_permiso_ext.findOne({
        where: { status: 1 },
        attributes: [
          'id',
          'cupeId',
          'ususId',
        ],
        include: [
          {
            model: db.models.Us_usuario,
            as: 'usuario',
            required: true,
            attributes: [
              'identificador',
              'email',
              'estado',
              'cname',
              'logiIdentificator',
              ['usus_acceso', 'access'],
            ],
            where: {
              identificador: userIdentificator,
              estado: 1
            },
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
                  'identificador',
                  'nombre',
                  'apellido',
                  'rut',
                  'razonsocial',
                  'nombrefantasia',
                  'logo',
                  'idioma',
                  'tipocuenta',
                  'complianceValid',
                  'complianceNota',
                  'complianceIntentos',
                  'declaracionsii',
                ],
                where: { identificador: accountIdentificador, estado: 1 },
                include: [
                  {
                    model: db.models.Mp_moneda,
                    as: 'moneda',
                    required: true,
                    attributes: ['codigo', 'numdecimales', 'formatoregional'],
                  },
                  {
                    model: db.models.Cu_2fa_totp,
                    as: 'cuenta_2Totp',
                    attributes: ['estatus'],
                  },
                ],
              },
              {
                model: db.models.Us_usuario,
                as: 'usuario',
                required: true,
                attributes: [
                  ['usus_acceso', 'access'],
                ],
                where: { estado: 1 },
              },
            ],
          },
        ],
      });

      if (!delegatedAccess) {
        return reply(boom.unauthorized('Acceso no autorizado / Sin permiso delegado'), res);
      }

      const usuarioDelegado = delegatedAccess.usuario;
      const cuentaDelegada = delegatedAccess.permiso.cuenta;
      const accesosUsuarioPadre = delegatedAccess.permiso.usuario.dataValues.access;

      if (usuarioDelegado.dataValues.estado != 1) {
        return reply(boom.unauthorized('Debe verificar su email'), res);
      }

      const newToken = service.generarJWT({
        email: usuarioDelegado.dataValues.email,
        userIdentificator: userIdentificator || usuarioDelegado.dataValues.identificador,
        accountIdentificador: cuentaDelegada.dataValues.identificador,
        sessionIdentificator: sessionIdentificator,
        rol: 'delegado', // Siempre preservar rol delegado
      });

      // Formatear respuesta igual que para usuario propietario
      const userResponse = {
        usuario: usuarioDelegado,
        cuenta: cuentaDelegada,
        accesosUsuarioPadre: accesosUsuarioPadre,
      };

      return res.status(200).json({
        status: 'success',
        user: userResponse,
        token: newToken,
        rol: 'delegado', // Siempre preservar rol delegado
      });
    }

    // Flujo normal: usuario propietario (rol: 'user')
    const user = await db.models.Cu_permiso.findOne({
      attributes: [],
      include: [
        {
          model: db.models.Us_usuario,
          as: 'usuario',
          required: true,
          attributes: [
            'identificador',
            'email',
            'estado',
            'cname',
            'logiIdentificator',
            ['usus_acceso', 'access'],
          ],
          where: { email },
        },
        {
          model: db.models.Cu_cuenta,
          as: 'cuenta',
          required: true,
          attributes: [
            'identificador',
            'nombre',
            'apellido',
            'rut',
            'razonsocial',
            'nombrefantasia',
            'logo',
            'idioma',
            'tipocuenta',
            'complianceValid',
            'complianceNota',
            'complianceIntentos',
            'declaracionsii',
          ],
          where: { identificador: accountIdentificador, estado: 1 },
          include: [
            {
              model: db.models.Mp_moneda,
              as: 'moneda',
              required: true,
              attributes: ['codigo','numdecimales','formatoregional'],
            },
            {
              model: db.models.Cu_2fa_totp,
              as: 'cuenta_2Totp',
              // required: true,
              attributes: ['estatus'],
            },
          ],
        },
      ],
    });

    if (user) {
      //return reply(boom.unauthorized('Acceso no autorizado'), res);

      if (user?.usuario.dataValues.estado != 1) {
        return reply(boom.unauthorized('Debe verificar su email'), res);
      }

      const token = service.generarJWT({
        email: user.usuario.dataValues.email,
        userIdentificator:
          userIdentificator || user.usuario.dataValues.identificador,
        accountIdentificador: user.cuenta.dataValues.identificador,
        sessionIdentificator: sessionIdentificator,
        rol: 'user', // Propietario de la cuenta
      });

      return res.status(200).json({
        status: 'success',
        user,
        token,
        rol: 'user',
      });
    } else {
      const user2 = await db.models.Us_usuario.findOne({
        attributes: [
          'identificador',
          'email',
          'estado',
          'logiIdentificator',
          ['usus_acceso', 'access'],
        ],
        where: {
          email: email,
        },
      });

      if (!user2) {
        return reply(boom.unauthorized('Acceso no autorizado'), res);
      }

      const dataUser = { usuario: user2, cuenta: {} };

      if (dataUser?.usuario.dataValues.estado != 1) {
        return reply(boom.unauthorized('Debe verificar su email'), res);
      }

      const token = service.generarJWT({
        email: user2.dataValues.email,
        userIdentificator: userIdentificator || user2.dataValues.identificador,
        accountIdentificador: '',
        sessionIdentificator: sessionIdentificator,
        rol: 'user', // Propietario de la cuenta
      });

      return res.status(200).json({
        status: 'success',
        user: dataUser,
        token,
        rol: 'user', // Propietario de la cuenta
      });
    }
  } catch (error) {
    return reply(boom.unauthorized('Token inválido'), res);
  }
};



