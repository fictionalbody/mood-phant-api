import { DataTypes, Sequelize } from 'sequelize';

import { MigrationParams } from 'umzug';

type Migration = (params: MigrationParams<Sequelize>) => Promise<unknown>;

export const up: Migration = async ({ context: sequelize }) => {
  const queryInterface = sequelize.getQueryInterface();

  await queryInterface.addColumn('feelings_dict', 'score', {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  });
};

export const down: Migration = async ({ context: sequelize }) => {
  const queryInterface = sequelize.getQueryInterface();

  await queryInterface.removeColumn('feelings_dict', 'score');
};
