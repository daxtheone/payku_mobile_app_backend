import { Model, DataTypes } from 'sequelize'
// import { Cu_cuenta } from './cu_cuenta.model.js';
// import { Cu_permiso } from './cu_permiso.model';

const US_USUARIO_TABLE = 'us_usuario'

const us_usuarioSchema = {
    id: {
      autoIncrement: true,
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      field:"usus_id",
      comment: "",
    },
    identificador: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field:"usus_identificador",
      comment: "",
    },
    email: {
      type: DataTypes.STRING(250),
      allowNull: true,
      field:"usus_email",
      comment: "",
    },
    emailAnterior: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Si fue cambiado el correo, se registra el anterior",
      field:"usus_email_anterior",
    },
    clave: {
      type: DataTypes.STRING(250),
      allowNull: true,
      field:"usus_clave",
      comment: "",
    },
    fechaactualizacionclave: {
      type: DataTypes.DATE,
      allowNull: true,
      field:"usus_fechaactualizacionclave",
      comment: "Fecha de la ultima actualización de la clave",
    },
    telefono: {
      type: DataTypes.STRING(250),
      allowNull: true,
      field:"usus_telefono",
      comment: "",
    },
    telefonoCodeverificacion: {
      type: DataTypes.STRING(20),
      allowNull: true,
      field:"usus_telefono_codeverificacion",
      comment: "",
    },
    telefonoValid: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      field:"usus_telefono_valid",
      comment: "",
    },
    fecharegistro: {
      type: DataTypes.DATE,
      allowNull: true,
      field:"usus_fecharegistro",
      comment: "",
    },
    estado: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "/0=Sin comprobrar correo, 1= correo comprobado, 2= eliminado por cliente, 3= alerta fraude, 4=bloqueado por intentos fallidos",
      field:"usus_estado",
    },
    codigoValidacion: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: "Codigo de validacion, para poder cambiar de correo electronido",
      field:"usus_codigo_validacion",
    },
    tokenActivacion: {
      type: DataTypes.STRING(250),
      allowNull: true,
      field:"usus_token_activacion",
      comment: "",
    },
    cantidadintentos: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      field:"usus_cantidadintentos",
      comment: "",
    },
    logiIdentificator: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "null",
      field:"logi_identificator",
      comment: "",
    },
    acceso: {
      type: DataTypes.STRING(50),
      allowNull: true,
      defaultValue: "1,2",
      comment: "1=eventos,  2=suscripciones por plan,  3=suscripciones por consumo  Ejemplo 1,2,3   ",
      field:"usus_acceso",
    },
    cname: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field:"usus_cname",
      comment: "",
    },
    cnameEstado: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "0= Asignado Default, 1= Editado (Por Usuario), 2= Solicitud de cambio de nombre (Si se solicita por usuario, se debe asignar este estado)",
      field:"usus_cname_estado",
    },
    montolimite: {
      type: DataTypes.DECIMAL(30,10),
      allowNull: true,
      defaultValue: 150000.0000000000,
      field:"usus_montolimite",
      comment: "",
    },
    cantidadcobrosdia: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 1000,
      field:"usus_cantidadcobrosdia",
      comment: "",
    },
    cantidadcobroscliente: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 100,
      field:"usus_cantidadcobroscliente",
      comment: "",
    },
    terceraclave: {
      type: DataTypes.STRING(10),
      allowNull: true,
      field:"usus_terceraclave",
      comment: "",
    },
    fechaterceraclave: {
      type: DataTypes.DATE,
      allowNull: true,
      field:"usus_fechaterceraclave",
      comment: "",
    },
    fundacion: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: " 1 = TRUE / 0 = FALSE",
      field:"usus_fundacion",
    },
    suscripcionunica: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 1,
      comment: "1= si cada correo es unico por cliente, 2 = acepta repetir el correo",
      field:"usus_suscripcionunica",
    },
    autorizadoParaCobro: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field:"usus_autorizado_para_cobro",
      comment: "",
    },
    tipoanulaciondebito: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "0 =  Payku le pide los datos al pagador / 1 = El comercio ingresa los datos bancario de su cliente",
      field:"usus_tipoanulaciondebito",
    }
  }


class Us_usuario extends Model {

  static associate(models) {
    /*
    this.hasMany(models.Cu_permiso, {
      foreignKey: 'usus_id',
      as: 'permisos',
    });

    this.belongsToMany(models.Cu_cuenta, { through: models.Cu_permiso,  as: 'cuenta',  foreignKey: 'usus_id' });
    */

  }

  static config(sequelize) {
    return {
      sequelize,
      tableName: US_USUARIO_TABLE,
      modelName: 'Us_usuario',
      timestamps: false
    }
  }
}

export default{ TABLE_NAME:US_USUARIO_TABLE, schema:us_usuarioSchema, Model:Us_usuario }
