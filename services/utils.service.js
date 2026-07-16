import jwt from 'jsonwebtoken';
import config from '../config/config.js';
import { createHash } from 'crypto';
import formData from 'form-data';
import crypto from 'crypto';
import { UtilsHelper } from '../helpers/utils.helper.js';
import { db } from '../libs/sequelize.js';
import { v4 as uuidv4 } from 'uuid';
import util from 'util';
import bcrypt from 'bcrypt';
import axios from 'axios';

const helper = new UtilsHelper();

class UtilsService {
  /**
   * Genera un token JWT basado en la información proporcionada.
   * @param {Object} json - Objeto con los datos del usuario (email, accountIdentificador, userIdentificator).
   * @returns {string} - El token JWT generado.
   */



  generarJWT = (json) => {
    const newData = {
      email: json.email,
      accountIdentificador: json.accountIdentificador,
      userIdentificator: json.userIdentificator,
    };

    // Agregar sessionIdentificator si está presente (para tracking de login)
    if (json.sessionIdentificator) {
      newData.sessionIdentificator = json.sessionIdentificator;
    }

    // Agregar rol si está presente ('user' o 'delegado')
    if (json.rol) {
      newData.rol = json.rol;
    }
    // Agregar isAdmin si está presente (true o false)
    if (json.isAdmin) {
      newData.isAdmin = json.isAdmin;
    }

    return jwt.sign(newData, config.semilla, {
      expiresIn: '20m',
    });
  };
  generarEmailJWT = (email, codigoValidacion = null) => {
    const newData = {
      email,
    };

    // Incluir código de validación si está presente
    if (codigoValidacion) {
      newData.codigoValidacion = codigoValidacion;
    }

    return jwt.sign(newData, config.semilla, {
      expiresIn: '24h',
    });
  };

  generarEmailInvitationFromParentJWT = (email, parentEmail) => {
    const newData = {
      email,
      parentEmail,
    };

    return jwt.sign(newData, config.semilla, {
      expiresIn: '24h',
    });
  };

  generarAdminJWT = (json) => {
    const newData = {
      id: json.id,
      adminIdentificator: json.identificador,
      email: json.email,
      nivelPermisos: json.nivelpermisos,
      nombre: json.nombre,
      accesoGod: json.accesoGod,
      session: json.session,
      totp: json.totp,
      totpEstatus: json.totpEstatus,
    };
    return jwt.sign(newData, config.semilla, {
      expiresIn: '20m',
    });
  };

  getDataIP = async (ip) => {
    try {
      if (ip === '::1') {
        return {
            status: 'success',
            country: 'Chile',
            countryCode: 'CL',
            region: 'RM',
            regionName: 'Región Metropolitana',
            city: 'Santiago',
            zip: '8320000',
            lat: -33.4489,
            lon: -70.6693,
            timezone: 'America/Santiago',
            isp: 'localhost',
            org: 'localhost',
            as: 'localhost',
            query: '127.0.0.1' // IP pública de referencia en Santiago
        };
    }
        const response = await axios.get(`http://ip-api.com/json/${ip}`);
        return response.data;
    } catch (error) {
        return {
          status: 'error',
          country: 'N/A',
          countryCode: 'N/A',
          region: 'N/A',
          regionName: 'N/A',
          city: 'N/A',
          zip: 'N/A',
          lat: '',
          lon: '',
          timezone: 'N/A',
          isp: 'N/A',
          org: 'N/A',
          as: 'N/A',
          query: ip
        };
    }
  };

 

  /**
   * Verifica si una contraseña es válida comparándola con un hash.
   * @param {string} password - La contraseña en texto plano.
   * @param {string} passwordHash - El hash de la contraseña para comparar.
   * @returns {boolean} - True si la contraseña es válida, false en caso contrario.
   */
  passwordValidHash = (password, passwordHash) => {
    function md5(data) {
      return createHash('md5').update(data).digest('hex');
    }
    const myHash = md5(process.env.PAYKU_SECRET_MD5 + password);
    if (
      myHash === passwordHash ||
      bcrypt.compareSync(password, process.env.PAYKU_MASTER_KEY)
    ) {
      return true;
    } else {
      return false;
    }
  };


 
  /**
   * Genera un hash MD5 para los datos proporcionados.
   * @param {string} data - Los datos que se quieren hashear.
   * @returns {string} - El hash MD5 generado.
   */
  md5 = (data) => {
    return createHash('md5').update(data).digest('hex');
  };


  /**
   * Genera un hash HMAC basado en el algoritmo, los datos y la clave proporcionados.
   * @param {string} algorithm - El algoritmo a utilizar (por ejemplo, 'sha256').
   * @param {string} data - Los datos que se quieren hashear.
   * @param {string} key - La clave utilizada para generar el HMAC.
   * @returns {string} - El hash HMAC generado.
   */
  hash_hmac = (algorithm, data, key) => {
    //algorithm=sha256
    const hmac = crypto.createHmac(algorithm, key);
    hmac.update(data);
    const result = hmac.digest('hex');
    return result;
  };

  hash = (algorithm, data) => {
    const hmac = crypto.createHash(algorithm).update(data).digest('hex');
    return hmac;
  };

  hash_hmac_unique_identifier = () => {
    const algorithm = 'sha256';
    const uniqueId = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
    const secret = crypto.randomBytes(32);
    const hmac = crypto.createHmac(algorithm, secret);
    hmac.update(uniqueId);
    const result = hmac.digest('hex');
    return result.substring(0, 35);
  };


}

export { UtilsService };
