// require('ts-node/register');

import { DataTypes, Sequelize } from 'sequelize';

import { AUTH_PROVIDERS } from '../common/constants';
import { MigrationParams } from 'umzug';

type Migration = (params: MigrationParams<Sequelize>) => Promise<unknown>;

const up: Migration = async ({ context: sequelize }) => {
  await sequelize.getQueryInterface().addColumn('users', 'provider', {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: AUTH_PROVIDERS.LOCAL,
  });

  await sequelize.getQueryInterface().addColumn('users', 'providerId', {
    type: DataTypes.STRING,
    allowNull: true,
  });
};

const down: Migration = async ({ context: sequelize }) => {
  await sequelize.getQueryInterface().removeColumn('users', 'providerId');
  await sequelize.getQueryInterface().removeColumn('users', 'provider');
};

module.exports = { up, down };
