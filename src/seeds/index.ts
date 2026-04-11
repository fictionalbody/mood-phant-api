import { EntityManager } from '@mikro-orm/postgresql';
import { seedEmotionDict } from './emotion-dict.seed';
import { seedFeelingDict } from './fillings-dict.seed';

export const initSeeds = async (em: EntityManager) => {
  await seedEmotionDict(em);
  await seedFeelingDict(em);
};
