const images = import.meta.glob<string>('../../assets/ranks/*.webp', { eager: true, query: '?url', import: 'default' });

export function RankBadge({ rank, size }: { rank: string; size: number }) {
  return <img className="rank-badge" src={images[`../../assets/ranks/${rank}.webp`]} width={size} height={size} alt={`Rang ${rank}`} />;
}
