const images = import.meta.glob<string>('../../assets/character/*.webp', { eager: true, query: '?url', import: 'default' });
const attacks = import.meta.glob<string>('../../assets/attack/*.webp', { eager: true, query: '?url', import: 'default' });

/** Undefined until the picture of the rank exists. */
export const characterImage = (rank: string): string | undefined => images[`../../assets/character/${rank}.webp`];

/** Mid-strike, for the final blow; undefined until the picture exists. */
export const attackImage = (rank: string): string | undefined => attacks[`../../assets/attack/${rank}.webp`];
