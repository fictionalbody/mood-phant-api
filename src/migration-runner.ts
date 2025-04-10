require('ts-node/register');

import { SequelizeStorage, Umzug } from 'umzug';

import { Sequelize } from 'sequelize';

export async function runMigrations(sequelize: Sequelize) {
  const umzug = new Umzug({
    migrations: { glob: 'src/migrations/*.ts' },
    context: sequelize,
    storage: new SequelizeStorage({ sequelize }),
    logger: console,
  });

  try {
    await umzug.up();
    console.log('Migration is completed');
  } catch (error) {
    console.error('Migration error', error);
    process.exit(1);
  }
}
