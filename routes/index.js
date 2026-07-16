import { Router } from 'express';

// userRouter
import usersRouter from './usuarios/users/users.routes.js'

const routerApi = (app) => {
  const router = Router();
  app.use('/v1/', router);

  // Archivos con endpoints del sistema USUARIO
  router.use('/users/users', usersRouter);
  
};


export default routerApi;
