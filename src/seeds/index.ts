import { seedEmotionDict } from './emotion-dict.seed';

export const initSeeds = async () => {
  await seedEmotionDict();
};
