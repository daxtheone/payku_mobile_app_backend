import dotenv from 'dotenv'
dotenv.config({ path: '.env' })

const config = {
  env: process.env.NODE_ENV || 'dev',
  port: process.env.PAYKU_PORT || 3004,
  DB_USER: process.env.DB_USER,
  DB_PASSWORD: process.env.DB_PASSWORD ?? '',
  host: process.env.DB_HOST,
  DB_NAME: process.env.DB_NAME,
  DB_PORT: process.env.DB_PORT,
  dialect: process.env.DB_DIALECT,
  semilla: process.env.PAYKU_SEMILLA,
};

export default config;

