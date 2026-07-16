import { db, Sequelize } from '../libs/sequelize.js';
const { Op } = Sequelize;
import axios from 'axios';
import { toZonedTime } from 'date-fns-tz';

class UtilsHelper {
  /**
   * Genera una cadena aleatoria de caracteres alfanuméricos con una longitud especificada.
   *
   * @param {number} longitud - La longitud de la cadena aleatoria a generar.
   * @returns {string} - Una cadena aleatoria de la longitud especificada, compuesta por letras minúsculas y dígitos.
   */
  cadenaAleatoria(longitud) {
    const banco = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let aleatoria = '';
    for (let i = 0; i < longitud; i++) {
      aleatoria += banco.charAt(Math.floor(Math.random() * banco.length));
    }
    return aleatoria;
  }

  /**
   * Genera una contraseña aleatoria con una longitud especificada, utilizando un conjunto de caracteres alfanuméricos.
   *
   * @param {number} [length=12] - La longitud de la contraseña a generar. Por defecto es 12 caracteres.
   * @returns {string} - Una cadena que representa la contraseña generada aleatoriamente.
   */
  generatePassword = (length = 12) => {
    let charset =
      'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let password = '';
    for (let i = 0, n = charset.length; i < length; ++i) {
      password += charset.charAt(Math.floor(Math.random() * n));
    }
    return password;
  };

  /**
   * Convierte una fecha a un formato especificado.
   * 
   * Esta función toma una fecha (string o objeto Date) y la convierte a un formato de texto específico.
   * Maneja especialmente el caso de strings en formato YYYY-MM-DD para evitar problemas de zona horaria:
   * cuando recibe un string en este formato, lo parsea manualmente creando la fecha en la zona horaria local,
   * evitando que JavaScript lo interprete como UTC y cause desplazamientos de un día.
   *
   * @param {string|Date} fecha - La fecha que se desea convertir. Puede ser una cadena de texto o un objeto Date.
   * @param {string} [formato='yy-mm-dd'] - El formato en el que se desea la fecha convertida. Puede ser 'dd-mm-yy' o 'yy-mm-dd'.
   * @returns {string} - La fecha convertida en el formato especificado (ej: "2025-11-29" o "29-11-2025").
   * 
   * @example
   * convertirFecha("2025-11-29") // Retorna "2025-11-29"
   * convertirFecha("2025-11-29", "dd-mm-yy") // Retorna "29-11-2025"
   * convertirFecha(new Date(2025, 10, 29)) // Retorna "2025-11-29"
   */
  convertirFecha = (fecha, formato = 'yy-mm-dd') => {
    let fechaObj;
    
    // Si es un string en formato YYYY-MM-DD, parsearlo manualmente para evitar problemas de zona horaria
    if (typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      const [anio, mes, dia] = fecha.split('-').map(Number);
      fechaObj = new Date(anio, mes - 1, dia);
    } else {
      fechaObj = new Date(fecha);
    }
    
    const dia = fechaObj.getDate().toString().padStart(2, '0');
    const mes = (fechaObj.getMonth() + 1).toString().padStart(2, '0');
    const anio = fechaObj.getFullYear();

    if (formato === 'dd-mm-yy') {
      return `${dia}-${mes}-${anio}`;
    } else if (formato === 'yy-mm-dd') {
      return `${anio}-${mes}-${dia}`;
    } else {
      return `${anio}-${mes}-${dia}`;
    }
  };

  /**
   * Obtiene la fecha y hora actuales en formato "YYYY-MM-DD HH:MM:SS" en zona horaria de Chile.
   *
   * @returns {string} - Una cadena que representa la fecha y hora actuales en el formato "YYYY-MM-DD HH:MM:SS".
   */
  getCurrentDateTime = () => {
    const now = new Date();
    const timeZone = 'America/Santiago';
    const zonedDate = toZonedTime(now, timeZone);

    const year = zonedDate.getFullYear();
    const month = String(zonedDate.getMonth() + 1).padStart(2, '0');
    const day = String(zonedDate.getDate()).padStart(2, '0');
    const hours = String(zonedDate.getHours()).padStart(2, '0');
    const minutes = String(zonedDate.getMinutes()).padStart(2, '0');
    const seconds = String(zonedDate.getSeconds()).padStart(2, '0');

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  };
  /**
   * Obtiene la fecha y hora actuales en formato "YYYY-MM-DDTHH:MM:SSZ".
   *
   * @returns {string} - Una cadena que representa la fecha y hora actuales en el formato "YYYY-MM-DD HH:MM:SS UTC para almacenar en la base de datos".
   */
  getCurrentDateTimeUTC = () => {
    const fechaActual = new Date();
    const fechaAjustadaUTC = new Date(
      fechaActual.getTime() - fechaActual.getTimezoneOffset() * 60000
    );
    const fechaISO = fechaAjustadaUTC.toISOString();

    return fechaISO;
  };

  /**
   * Convierte una fecha en formato "YYYY-MM-DD" a formato "D-M-YYYY".
   *
   * @param {string} dateString - La fecha en formato "YYYY-MM-DD".
   * @returns {string} - La fecha convertida en formato "D-M-YYYY".
   */
  convertDateFormat = (dateString) => {
    const [year, month, day] = dateString.split('-');
    return `${parseInt(day)}-${parseInt(month)}-${year}`;
  };

  /**
   * Formatear la fecha UTC a timezone Chile en formato YYYY-MM-DD HH:mm:ss
   * @param {string|Date} dateString - La fecha UTC de la base de datos
   * @returns {string} - La fecha convertida a timezone Chile
   */
  formatearFechaLocal = (date, notHours = null) => {
    if (!date) return '';

    let dateFormated;
    if (date instanceof Date) {
      dateFormated = date;
    } else if (typeof date === 'string') {
      dateFormated = new Date(date);
    } else {
      // console.log('Tipo de date no reconocido:', typeof date);
      return date; // Retornar original si no sabemos qué es
    }

    // Verificar si la fecha es válida
    if (isNaN(dateFormated.getTime())) {
      // console.log('Fecha inválida:', date);
      return date; // Retornar original si es inválida
    }
  
    const dia = dateFormated.getDate().toString().padStart(2, '0');
    const mes = (dateFormated.getMonth() + 1).toString().padStart(2, '0');
    const año = dateFormated.getFullYear();
    const hora = dateFormated.getHours().toString().padStart(2, '0');
    const minuto = dateFormated.getMinutes().toString().padStart(2, '0');
    const segundo = dateFormated.getSeconds().toString().padStart(2, '0');
    if (notHours === true) {
      return `${dia}-${mes}-${año}`;
    }else {
      return `${dia}-${mes}-${año} ${hora}:${minuto}:${segundo}`;
    }
  }

  /**
   * Calcula el próximo día hábil a partir de una fecha dada, ignorando sábados, domingos y días feriados.
   *
   * @param {string} fecha - La fecha inicial en formato "YYYY-MM-DD" desde la cual se comenzará a buscar el próximo día hábil.
   * @param {number} diasGte - La cantidad de días hábiles que se desean avanzar desde la fecha inicial. Por defecto, es 1.
   * @returns {Promise<string>} - Retorna una promesa que resuelve en una cadena de texto que representa la fecha del próximo día hábil en formato "YYYY-MM-DD".
   * @throws {Error} - Lanza un error si no se encuentran fechas feriadas o si ocurre un error inesperado durante la ejecución.
   */
  getProxDiaHabil = async (fecha, diasGte = 1) => {
    let temp = '';
    try {
      const fechasFeriadas = await db.models.Rg_feriado.findAll({
        attributes: ['fecha'],
        where: {
          fecha: {
            [Op.gte]: fecha,
          },
        },
      });
      if (!fechasFeriadas) throw new Error(`Sin resultados de Proximo dia habil siguiente`);
      const fechasFeriadasJSON = fechasFeriadas.map((feriado) => feriado.fecha);

      const [ano, mes, dia] = fecha.split('-').map(Number);
      let fechaActual = new Date(ano, mes - 1, dia);
      for (let i = 0; i < diasGte; i++) {
        do {
          fechaActual.setDate(fechaActual.getDate() + 1);
          temp = this.convertirFecha(fechaActual);
        } while (
          fechaActual.getDay() === 6 || // Sábado
          fechaActual.getDay() === 0 || // Domingo
          fechasFeriadasJSON.includes(temp) // Feriado
        );
      }
      return this.convertirFecha(fechaActual);
    } catch (error) {
      console.log(error);
      throw new Error(
        `Upps, ha ocurrido un error inesperado al obtener Proximo dia habil siguiente`
      );
    }
  };

  /**
   * Verifica si una fecha específica es un día hábil, es decir, que no sea sábado, domingo ni un día feriado.
   *
   * @param {string} fecha - La fecha a verificar en formato "YYYY-MM-DD".
   * @returns {Promise<boolean>} - Retorna una promesa que resuelve en `true` si la fecha es un día hábil, o `false` en caso contrario.
   * @throws {Error} - Lanza un error si ocurre algún problema durante la verificación.
   */
  getDiaHabilActual = async (fecha) => {
    let temp = '';
    try {
      const fechasFeriadas = await db.models.Rg_feriado.findAll({
        attributes: ['fecha'],
        where: { fecha },
      });
      if (!fechasFeriadas) throw new Error(`Sin resultados de Proximo dia habil actual`);
      const fechasFeriadasJSON = fechasFeriadas.map((feriado) => feriado.fecha);

      const [ano, mes, dia] = fecha.split('-').map(Number);
      let fechaActual = new Date(ano, mes - 1, dia);

      temp = this.convertirFecha(fechaActual);

      if (fechaActual.getDay() === 6 || fechaActual.getDay() === 0 || fechasFeriadasJSON.includes(temp)) return false; /* No es un día hábil */

      return true;
    } catch (error) {
      console.log(error);
      throw new Error(`Upps, ha ocurrido un error inesperado al obtener dia habil actual`);
    }
  };

  /**
   * Obtiene el offset de timezone calculado desde el servidor para una fecha y zona horaria específica.
   *
   * @description: Esta función resuelve el problema de compatibilidad entre Sequelize y MySQL2, donde MySQL2 no acepta
   * identificadores de zona horaria como "America/Santiago" sino que requiere offsets en formato ±HH:MM.
   *
   * @param   {Date|string} date      - La fecha para calcular el offset. Puede ser un objeto Date o string de fecha.
   * @param   {string} timeZone       - La zona horaria IANA. Ejemplo: 'America/Santiago', 'Europe/Madrid', etc.
   * @returns {string}                - El offset de timezone en formato ±HH:MM compatible con MySQL2.
   * 
   * @example
   * // Fecha de verano (diciembre)
   * getTimeZoneOffsetHelper(new Date('2024-12-25'), 'America/Santiago') 
   * // Returns: "-03:00"
   * 
   * @example
   * // Fecha de invierno (julio)
   * getTimeZoneOffsetHelper(new Date('2024-07-15'), 'America/Santiago')
   * // Returns: "-04:00"
   * 
   * @example
   * // Fecha actual del servidor
   * getTimeZoneOffsetHelper(new Date(), 'America/Santiago')
   * // Returns: "-03:00" o "-04:00" según la época del año
   * 
  */
  getTimeZoneOffsetHelper = (date=new Date(), timeZone='America/Santiago') => {
    const zonedDate = toZonedTime(date, timeZone);
    const offsetMinutes = -zonedDate.getTimezoneOffset();
    const sign = offsetMinutes >= 0 ? '+' : '-';
    const absOffset = Math.abs(offsetMinutes);
    const hours = String(Math.floor(absOffset / 60)).padStart(2, '0');
    const minutes = String(absOffset % 60).padStart(2, '0');
    return `${sign}${hours}:${minutes}`;
  }

  logFetch = async (url, method, body = '', clientHeaders) => {
    const headers = {
      ...clientHeaders,
      'Content-type': 'application/json; charset=UTF-8',
    };
    if (body) {
      const config = {
        data: body,
        headers: headers,
        method: method,
        url: url,
      };
      try {
        const response = await axios(config);
        return response;
      } catch (error) {
        // console.log('error :>> ', error);
        // throw new Error(`Error en la solicitud: \n' ${error}`);
      }
    } else {
      const config = {
        headers: headers,
        method: method,
        url: url,
      };
      try {
        const response = await axios(config);
        return response.data;
      } catch (error) {
        // console.log('error :>> ', error);
        // throw new Error(`Error en la solicitud: \n' ${error}`);
      }
    }
  };
  buildQueryParams = (params) => {
    const queryParams = {};
    for (const [key, value] of Object.entries(params)) {
      if (value) {
        queryParams[key] = value;
      }
    }
    return new URLSearchParams(queryParams).toString();
  }

  getConfigIvaMoneda = async (mpmo_codigo) => {
    try {
      if (!mpmo_codigo) throw new Error(`No se indico codigo de moneda para obtener IVA`);
      const configuracionIvaMonedas =
      await db.models.Ad_configuracion.findOne({
        attributes: ['detalle'],
        where: { id: 24 },
      });
      if (!configuracionIvaMonedas) throw new Error(`La configuración de IVA no existe`);
      const monedaJson = JSON.parse(configuracionIvaMonedas.detalle);
      if (!(monedaJson[mpmo_codigo])) {
        throw new Error(`No se encontró el código ${mpmo_codigo} en la configuración de IVA`);
      }
      return monedaJson[mpmo_codigo];
    } catch (error) {
      console.log(error);
      throw new Error(`Upps, ha ocurrido un error inesperado al obtener la configuración de IVA`);
    }
  };
  
  getConfigMontoMinimoMoneda = async (mpmo_codigo) => {
    try {
      if (!mpmo_codigo) throw new Error(`No se indico codigo de moneda para obtener IVA`);
      const configuracionMinMoneda =
      await db.models.Ad_configuracion.findOne({
        attributes: ['detalle'],
        where: { id: 25 },
      });
      if (!configuracionMinMoneda) throw new Error(`La configuración minimo moneda no existe`);
      const monedaJson = JSON.parse(configuracionMinMoneda.detalle);
      if (!(monedaJson[mpmo_codigo])) {
        throw new Error(`No se encontró el código ${mpmo_codigo} en la configuración de mínimo moneda`);
      }
      return monedaJson[mpmo_codigo];
    } catch (error) {
      console.log(error);
      throw new Error(`Upps, ha ocurrido un error inesperado al obtener la configuración mínimo moneda`);
    }
  };
  getSupplierName = (supplier) => {
    let supplierName;
    let listSupplierNames = [];
    supplier.forEach(valor => {
      switch (valor) {
        case '1':
          supplierName = 'Radar'
          break
        case '2':
          supplierName = 'Defered_todos'
          break
        case '3':
          supplierName = 'Security'
          break
        case '4':
          supplierName = 'shinkansen'
          break
        case '5':
          supplierName = 'VEPUY 1xBet - TheSoluthions'
          break
        case '6':
          supplierName = 'VEPUY Predeterminado'
          break
        case '7':
          supplierName = 'BCI PNOL'
          break
        case '8':
          supplierName = 'Shinkansen Peru'
          break
        case '9':
          supplierName = 'Gmoney Peru'
          break
      }
      listSupplierNames.push(supplierName)
    })

    return listSupplierNames.join(', ');
  }

  /**
   * Función para convertir estado.
   *
   * @param {Number} estado - 1 o 5
   * @returns {String} - 'Activa' o 'Suspendida' o 'Error'
  */
  getEstadoText = (estado) => {
    switch (estado) {
      case 1: return 'Activa';
      case 5: return 'Suspendida';
      default: return 'Error';
    }
  };

  /**
   * Función para convertir frecuencia.
   *
   * @param {Number} frecuencia - 1, 2, 3 o 4
   * @returns {String} - 'Diario' o 'Semanal' o 'Mensual' o 'Anual' o 'Error'
  */
  getFrecuenciaText = (frecuencia) => {
    switch (frecuencia) {
      case 1: return 'Diario';
      case 2: return 'Semanal';
      case 3: return 'Mensual';
      case 4: return 'Anual';
      default: return 'Error';
    }
  };

  /**
   * Función para convertir tipo de monto.
   *
   * @param {Number} estado - 1 o 2
   * @returns {String} - 'Fijo' o 'Variable' o 'Error'
  */
  getTipoMontoText = (tipomonto) => {
    switch (tipomonto) {
      case 1: return 'Fijo';
      case 2: return 'Variable';
      default: return 'Error';
    }
  };

  validTokenInvitation = (fechaCreacion) => {
    const fechaISO = fechaCreacion;
    const formattedDate = new Date(fechaISO).getTime();

    return Date.now() > formattedDate + (24 * 60 * 60 * 1000);
  };
}

export { UtilsHelper };
