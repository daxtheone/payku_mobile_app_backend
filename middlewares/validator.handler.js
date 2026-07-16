// import { badRequest } from '@hapi/boom'

function validatorHandler(schema, property){
  return (req, res, next) => {
    const data =
    property === 'request'
      ? {
          params: req.params,
          query: req.query,
          body: req.body
        }
      : req[property];
    /*
      # lugares de donde puede venir la información (property)   => req.body / req.params / req.query
    */
    const {error} = schema.validate(data, { abortEarly: false })
    if(error){
      console.log(error)
      // return next(badRequest(error))
      return res.status(400).json({ error: error.details[0].message.replace(/"/g, ''), status: 'failed' });
    }
    next()
  }
}

export default validatorHandler
