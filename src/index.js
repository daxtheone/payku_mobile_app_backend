import express from 'express';
import cors from 'cors'
import { logErrors, errorHandler, boomErrorHandler } from '../middlewares/error.handler.js'
import routerApi from '../routes/index.js'
import bodyParser from "body-parser";
import fs from 'fs';
import https from 'https';
import http from 'http';
import path from 'path';

/**
 * ------------------------CONFIGURACION INICIAR APP---------------------------------------
 */
// se coloco este
    const app = express();
    // Middleware de contexto de petición (DEBE ser el primero para capturar todas las requests)
    app.use(express.json({ limit: "50mb" }))
    app.use(bodyParser.json({ limit: "50mb" }))
    app.use(bodyParser.urlencoded({ limit: "50mb", extended: true, parameterLimit: 50000 }))

// Función para validar subdominios de Payku
const isPaykuDomain = (origin) => {
    if (!origin) return false;

    // Dominios permitidos con todos sus subdominios
    const allowedDomains = [
        /^https?:\/\/([a-zA-Z0-9-]+\.)*payku\.cl$/,
        /^https?:\/\/([a-zA-Z0-9-]+\.)*payku\.com$/,
        /^https?:\/\/([a-zA-Z0-9-]+\.)*payku\.net$/
    ];

    return allowedDomains.some(domain => domain.test(origin));
};

const corsOptions = {
    origin: (origin, callback) => {
        // Permitir requests sin origin (aplicaciones móviles, Postman, etc.)
        if (!origin) return callback(null, true);

        // En desarrollo, permitir localhost
        if (
          process.env.PAYKU_ENV !== 'PROD' ||
          process.env.PAYKU_ENV !== 'DEV'
        ) {
          if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
            return callback(null, true);
          }
        }

        // Validar dominios de Payku
        if (isPaykuDomain(origin)) {
            return callback(null, true);
        }

        // Rechazar otros orígenes
        callback(new Error('Not allowed by CORS'));
    },
    credentials: true, // Permitir cookies y headers de autenticación
    optionsSuccessStatus: 200, // Para compatibilidad con navegadores legacy
    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'Accept',
        'Origin',
        'Access-Control-Request-Method',
        'Access-Control-Request-Headers',
        'X-API-Key',
        'X-Client-Version',
        'X-referer'
    ],
    exposedHeaders: [
        'X-Total-Count',
        'X-Page-Count',
        'X-Rate-Limit',
        'X-Rate-Remaining'
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    maxAge: 86400
}
app.use(cors(corsOptions));
/**
 * ------------------------CONFIGURACION INICIAR APP---------------------------------------
 */


/**
 * ------------------------ROUTE APP---------------------------------------
 */
routerApi(app)
app.use(logErrors)
app.use(boomErrorHandler)
app.use(errorHandler)

/**
 * ------------------------ROUTE GENERAL---------------------------------------
 */
app.get('/', (req, res) => {
    res.removeHeader('X-Powered-By');
    res.status(200).json({
          status: "Forbidden"
    })
})
app.get('/YzGm98Oq2cZYbEJLxP7w-healthz', (req, res) => {
    res.status(200).json({
        status: "Ready"
    })
})

app.use((req, res) => {
    res.removeHeader('X-Powered-By');
    res.status(404).json({
        error: "Not Found"
    })
})
/**
 * ------------------------ROUTE GENERAL---------------------------------------
 */

// SERVER UP
/*
const currentDirectory = process.cwd();
const keyPath = path.join(currentDirectory, process.env.PAYKU_CERTIFICATEKEY);
const certPath = path.join(currentDirectory, process.env.PAYKU_CERTIFICATECRT);
const credentials = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath)
};
const port = process.env.PAYKU_PORT || 3004;
const server = (process.env.PAYKU_ENV == 'PROD' || process.env.PAYKU_ENV == 'DEV') ? https.Server(credentials, app) : http.Server(app)
*/
const port = process.env.PAYKU_PORT || 3004;
const server =  http.Server(app)




server.listen(port, (err) => {
    if (err) throw err
    console.log(`Server Up - PORT ${port}`)
})


