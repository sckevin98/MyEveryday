export function Chest({ size }: { size: number }) {
  return (
    <svg className="chest" width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect x="8" y="30" width="48" height="26" rx="3" fill="#8a5a2b" />
      <path d="M8 38h48M8 47h48" stroke="#6b4320" strokeWidth="1.5" />
      <path d="M14 30h5v26h-5zM45 30h5v26h-5z" fill="#e0b04a" />
      <g className="chest-lid">
        <path d="M8 31V24a14 14 0 0 1 14-14h20a14 14 0 0 1 14 14v7z" fill="#a56b33" />
        <path d="M14 31V13.500l5-3V31zM45 31V10.500l5 3V31z" fill="#e0b04a" />
        <rect x="8" y="28" width="48" height="3" fill="#e0b04a" />
        <rect x="27" y="25" width="10" height="12" rx="2" fill="#f3cf73" />
        <circle cx="32" cy="31" r="2" fill="#6b4320" />
      </g>
    </svg>
  );
}
