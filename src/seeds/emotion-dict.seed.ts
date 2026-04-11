import { EntityManager } from '@mikro-orm/postgresql';
import { EmotionDict } from 'src/modules/emotions/entities/emotion-dict.entity';

export const EMOTION_DICT_SEED = [
  { name: 'Calm' },
  { name: 'Happy' },
  { name: 'Energetic' },
  { name: 'Frisky' },
  { name: 'Mood swings' },
  { name: 'Irritated' },
  { name: 'Sad' },
  { name: 'Anxious' },
  { name: 'Depressed' },
  { name: 'Feeling guilty' },
  { name: 'Obsessive thoughts' },
  { name: 'Low energy' },
  { name: 'Apathetic' },
  { name: 'Confused' },
  { name: 'Very self-critical' },
];

export async function seedEmotionDict(em: EntityManager) {
  for (const item of EMOTION_DICT_SEED) {
    const existing = await em.findOne(EmotionDict, { name: item.name });
    if (!existing) {
      em.create(EmotionDict, item);
    }
  }
  await em.flush();
  console.log('Seed EmotionDict is completed.');
}
