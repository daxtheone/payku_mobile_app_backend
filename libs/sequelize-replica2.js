import Sequelize from "sequelize";
import setupModels from '../db/models/index.js';
import dotenv from 'dotenv'
dotenv.config({ path: '.env' })

const db = new Sequelize(process.env.DB_NAME_REPLICA, process.env.DB_USER_REPLICA, process.env.DB_PASSWORD_REPLICA ?? '', {
  host: process.env.DB_HOST_REPLICA,
  port: process.env.DB_PORT_REPLICA,
  dialect: process.env.DB_DIALECT_REPLICA,
  define: {
    timestamps: true,
    timezone: '-03:00'
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000
  },
})
const modelsReplica = {};
setupModels(db, modelsReplica);

export { db, modelsReplica, Sequelize };
