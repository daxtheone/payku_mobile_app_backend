import { Router } from 'express';
import validatorHandler from '../../../middlewares/validator.handler.js';
import {
  authenticateUserSchema,
 // validTokenUserSchema,
} from '../../../schemas/usuarios/users/users.schema.js';
import {
  userLogin,
  userLogout,
  userValidToken,
} from '../../../controllers/usuarios/users/users.controller.js';
import validatortokenHandler from '../../../middlewares/validatorToken.handler.js';

const router = Router();

// ************************************** RUTAS GET **************************************


// ************************************** RUTAS POST **************************************

router.post('/login',
  // validatorHandler(authenticateUserSchema, 'body'),
  userLogin
);

router.post('/logout',
  validatortokenHandler('headers'),
  //authEventLoggerUser(),
  userLogout
);

export default router;
