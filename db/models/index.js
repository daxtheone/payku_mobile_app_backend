import usuariosDef from './us_usuario.model.js';

// Para agregar un modelo nuevo: importarlo arriba y añadirlo aquí
const definitions = [
  usuariosDef
];


function setupModels(sequelize, models) {
    // Fase 1: inicializar todos los modelos
    for (const { schema, Model } of definitions) {
      const initializedModel = Model.init(schema, Model.config(sequelize));
      models[initializedModel.name] = initializedModel;
    }

  // Fase 2: asociaciones (todos los modelos ya están en `models`)
  for (const { Model } of definitions) {
    if (typeof Model.associate === 'function') {
      Model.associate(models);
    }
  }
}

export default setupModels;
