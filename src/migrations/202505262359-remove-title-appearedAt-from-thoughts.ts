import { DataTypes, Sequelize } from 'sequelize';

import { MigrationParams } from 'umzug';

type Migration = (params: MigrationParams<Sequelize>) => Promise<unknown>;

export const up: Migration = async ({ context: sequelize }) => {
  const queryInterface = sequelize.getQueryInterface();

  await queryInterface.removeColumn('thoughts', 'title');
  await queryInterface.removeColumn('thoughts', 'appearedAt');
};

export const down: Migration = async ({ context: sequelize }) => {
  const queryInterface = sequelize.getQueryInterface();

  await queryInterface.addColumn('thoughts', 'title', {
    type: DataTypes.STRING,
    allowNull: false,
    validate: { len: [1, 60] },
  });

  await queryInterface.addColumn('thoughts', 'appearedAt', {
    type: DataTypes.DATE,
    allowNull: false,
  });
};
