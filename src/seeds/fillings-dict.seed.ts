import { FeelingDict } from 'src/modules/feelings/entities';

export const FEELINGS_DICT_SEED = [
  { name: 'Warmth in chest', score: 14 },
  { name: 'Lightness in body', score: 13 },
  { name: 'Smile', score: 12 },
  { name: 'Warm hands', score: 11 },
  { name: 'Deep breathing', score: 10 },
  { name: 'Butterflies in stomach', score: 9 },
  { name: 'Sleepiness', score: 8 },
  { name: 'Tense shoulders', score: 7 },
  { name: 'Flushed face', score: 6 },
  { name: 'Lump in throat', score: 5 },
  { name: 'Clenched jaw', score: 4 },
  { name: 'Racing heartbeat', score: 3 },
  { name: 'Weakness', score: 2 },
  { name: 'Shivering', score: 1 },
  { name: 'Muscle pain', score: 0 },
];

export async function seedFeelingDict() {
  await Promise.all(FEELINGS_DICT_SEED.map((item) => FeelingDict.upsert(item)));
  console.log('Seed FeelingDict is completed.');
}
