import { db, Sequelize } from '../../libs/sequelize.js';
const { Op } = Sequelize;
import axios from 'axios';
import { toZonedTime } from 'date-fns-tz';

class UtilsHelper {
    /**
   * Genera un password aleatorio (solo letras y números) de largo entre 6 y 12.
   * @param {number} min - mínimo (>= 6)
   * @param {number} max - máximo (<= 12)
   */
  generarPassword(min = 6, max = 12) {
    if (!Number.isInteger(min) || !Number.isInteger(max)) {
      throw new Error("min y max deben ser enteros");
    }
    if (min < 6 || max > 12 || min > max) {
      throw new Error("Rango inválido: min >= 6, max <= 12 y min <= max");
    }

    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

    // Largo aleatorio entre min y max (incluidos)
    const length = min + Math.floor(Math.random() * (max - min + 1));

    // Usa crypto si está disponible (mejor que Math.random)
    const cryptoObj = globalThis.crypto;
    if (cryptoObj?.getRandomValues) {
      const bytes = new Uint32Array(length);
      cryptoObj.getRandomValues(bytes);

      let pass = "";
      for (let i = 0; i < length; i++) {
        pass += chars[bytes[i] % chars.length];
      }
      return pass;
    }

    // Fallback
    let pass = "";
    for (let i = 0; i < length; i++) {
      pass += chars[Math.floor(Math.random() * chars.length)];
    }
    return pass;
  }
}

export { UtilsHelper };
