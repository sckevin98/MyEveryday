const images = import.meta.glob<string>('../../assets/character/*.webp', { eager: true, query: '?url', import: 'default' });

/** Undefined until the picture of the rank exists. */
export const characterImage = (rank: string): string | undefined => images[`../../assets/character/${rank}.webp`];
