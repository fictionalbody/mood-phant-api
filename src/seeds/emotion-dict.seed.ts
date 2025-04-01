import { EmotionDict } from '../modules/emotions/entities/emotion-dict.entity';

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

export async function seedEmotionDict() {
  await Promise.all(
    EMOTION_DICT_SEED.map((item) =>
      EmotionDict.findOrCreate({
        where: { name: item.name },
        defaults: item,
      }),
    ),
  );
  console.log('Seed EmotionDict is completed.');
}
