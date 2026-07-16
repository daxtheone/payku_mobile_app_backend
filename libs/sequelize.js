import Sequelize from "sequelize";
import setupModels from '../db/models/index.js';
import dotenv from 'dotenv'
// import { MySqlDialect } from '@sequelize/mysql';
dotenv.config({ path: '.env' })
import { UtilsHelper } from '../helpers/utils.helper.js';

const helper = new UtilsHelper();
const timeZoneOffset = helper.getTimeZoneOffsetHelper();


const db = new Sequelize(process.env.DB_NAME, null, null, {
  // Note: connection options that are not specified in "replication" will be inherited from the top level options
  // database: process.env.DB_NAME,
  dialect: process.env.DB_DIALECT,
  port: process.env.DB_PORT,
  // charset: 'utf8mb4',
  //logQueryParameters: true,   // 👈 NECESARIO para que muestre los valores en log
  //benchmark: true,// 👈 NECESARIO para que muestre los valores en log
  replication: {
    read: [
      {
        host: process.env.DB_HOST_REPLICA,
        username: process.env.DB_USER_REPLICA,
        password: process.env.DB_PASSWORD_REPLICA,
      },
    ],
    write: {
      host: process.env.DB_HOST,
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    },
  },
  // timezone: '-03:00',
  /* timezone: 'America/Santiago',
  define: {
    timestamps: true,
    charset: 'utf8',
    dialectOptions: {
      collate: 'utf8_general_ci',
    },
  }, */
  timezone: timeZoneOffset,
  dialectOptions: {
    typeCast: function (field, next) {
      if (field.type === 'DATETIME' || field.type === 'DATE') {
        return field.string();
      }
      return next();
    },
  },
  define: {
    timestamps: true,
    charset: 'utf8',
    collate: 'utf8_general_ci',
  },
  retry: {
    max: 10,
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
});


// const db = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD ?? '', {
//   host: process.env.DB_HOST,
//   port: process.env.DB_PORT,
//   dialect: MySqlDialect,
//   define: {
//     timestamps: true,
//     timezone: '-03:00'
//   },
//   pool: {
//     max: 10,
//     min: 0,
//     acquire: 30000,
//     idle: 10000
//   },
// })
const models = {};
setupModels(db, models);

export { db, models, Sequelize };
