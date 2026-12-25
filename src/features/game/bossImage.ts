const images = import.meta.glob<string>('../../assets/bosses/*.webp', { eager: true, query: '?url', import: 'default' });

/** Undefined until the picture of the boss exists. */
export const bossImage = (id: string): string | undefined => images[`../../assets/bosses/${id}.webp`];
