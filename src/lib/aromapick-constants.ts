export const AROMAPICK_AUDIENCE_VALUES = [
  'for-him',
  'for-her',
  'unisex',
  'gourmand',
] as const;

export const AROMAPICK_AUDIENCES = [
  { value: AROMAPICK_AUDIENCE_VALUES[0], label: 'For him' },
  { value: AROMAPICK_AUDIENCE_VALUES[1], label: 'For her' },
  { value: AROMAPICK_AUDIENCE_VALUES[2], label: 'Unisex' },
  { value: AROMAPICK_AUDIENCE_VALUES[3], label: 'Gourmand' },
] as const;

export const AROMAPICK_PACKAGING = {
  standard: { id: 'standard', name: 'Normal Attar Packing', price: 100 },
  boxes: [
    { id: 'box-2', capacity: 2, name: 'Box it Up — 2 attars', price: 999 },
    { id: 'box-5', capacity: 5, name: 'Box it Up — 5 attars', price: 2000 },
    { id: 'box-10', capacity: 10, name: 'Box it Up — 10 attars', price: 5000 },
  ],
} as const;
