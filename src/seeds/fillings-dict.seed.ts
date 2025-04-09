import { FeelingDict } from 'src/modules/feelings/entities';

export const FEELINGS_DICT_SEED = [
  { name: 'Clenched jaw' },
  { name: 'Tense shoulders' },
  { name: 'Racing heartbeat' },
  { name: 'Lump in throat' },
  { name: 'Butterflies in stomach' },
  { name: 'Warmth in chest' },
  { name: 'Flushed face' },
  { name: 'Deep breathing' },
  { name: 'Weakness' },
  { name: 'Sleepiness' },
  { name: 'Shivering' },
  { name: 'Smile' },
  { name: 'Lightness in body' },
  { name: 'Warm hands' },
  { name: 'Muscle pain' },
];

export async function seedFeelingDict() {
  await Promise.all(
    FEELINGS_DICT_SEED.map((item) =>
      FeelingDict.findOrCreate({
        where: { name: item.name },
        defaults: item,
      }),
    ),
  );
  console.log('Seed FeelingDict is completed.');
}
