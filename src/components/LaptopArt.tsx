
import { useEffect, useState } from 'react';
import { API_BASE_URL } from '@/services/http';

const palettes = [
  ['#dbeafe', '#60a5fa', '#1d4ed8'],
  ['#dcfce7', '#4ade80', '#166534'],
  ['#ffe4e6', '#fb7185', '#9f1239'],
  ['#fef3c7', '#fbbf24', '#92400e'],
  ['#ede9fe', '#a78bfa', '#5b21b6'],
  ['#cffafe', '#22d3ee', '#155e75'],
];

function getImageUrl(src?: string | null) {
  if (!src) return '';

  if (/^https?:\/\//i.test(src)) {
    return src;
  }

  return `${API_BASE_URL.replace(/\/+$/, '')}/${src.replace(/^\/+/, '')}`;
}

export function LaptopArt({ seed = 1, className = '' }: { seed?: number; className?: string }) {
  const [back, screen, base] = palettes[Math.abs(seed) % palettes.length];

  return (
    <svg viewBox="0 0 320 200" className={className} role="img" aria-hidden="true">
      <rect width="320" height="200" fill={back} />
      <rect x="54" y="28" width="212" height="132" rx="12" fill="#ffffff" />
      <rect x="66" y="40" width="188" height="108" rx="6" fill={screen} />
      <path d="M36 166h248l-16 16H52z" fill={base} />
    </svg>
  );
}

export function ProductImage({
  src,
  alt,
  seed,
  className = '',
}: {
  src?: string | null;
  alt: string;
  seed: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const imageUrl = getImageUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (!imageUrl || failed) {
    return <LaptopArt seed={seed} className={className} />;
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
