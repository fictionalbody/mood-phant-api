import { DataTypes, Sequelize } from 'sequelize';

import { MigrationParams } from 'umzug';

type Migration = (params: MigrationParams<Sequelize>) => Promise<unknown>;

const up: Migration = async ({ context: sequelize }) => {
  await sequelize.getQueryInterface().changeColumn('users', 'password', {
    type: DataTypes.STRING,
    allowNull: true,
  });
};

const down: Migration = async ({ context: sequelize }) => {
  await sequelize.getQueryInterface().changeColumn('users', 'password', {
    type: DataTypes.STRING,
    allowNull: false,
  });
};

module.exports = { up, down };
