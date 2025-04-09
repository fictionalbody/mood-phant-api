import { seedEmotionDict } from './emotion-dict.seed';
import { seedFeelingDict } from './fillings-dict.seed';

export const initSeeds = async () => {
  await seedEmotionDict();
  await seedFeelingDict();
};
