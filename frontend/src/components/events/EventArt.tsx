import { Mic2, Presentation, Drama, Trophy } from 'lucide-react';
import { useState } from 'react';
import type { Category } from '../../types';

// Strict 3-colour palette artwork (Ink #0B0A1A, Electric Violet #6C4DFF, Amber #FFB020).
const ART: Record<
  Category,
  { icon: typeof Mic2; gradient: string; glow: string }
> = {
  concert: {
    icon: Mic2,
    gradient: 'from-[#0B0A1A] via-[#6C4DFF] to-[#8F7BFF]',
    glow: 'from-[#FFB020]/30 to-transparent',
  },
  conference: {
    icon: Presentation,
    gradient: 'from-[#0B0A1A] via-[#1D1A3D] to-[#6C4DFF]',
    glow: 'from-[#8F7BFF]/35 to-transparent',
  },
  sports: {
    icon: Trophy,
    gradient: 'from-[#14122B] via-[#6C4DFF] to-[#FFB020]',
    glow: 'from-[#FFB020]/35 to-transparent',
  },
  theatre: {
    icon: Drama,
    gradient: 'from-[#0B0A1A] via-[#4D34C9] to-[#FFB020]',
    glow: 'from-[#8F7BFF]/30 to-transparent',
  },
};

interface Props {
  category: Category;
  imageUrl: string;
  className?: string;
}

export function EventArt({ category, imageUrl, className = '' }: Props) {
  const [failedUrl, setFailedUrl] = useState('');
  const { icon: Icon, gradient, glow } = ART[category];

  return (
    <div className={`relative overflow-hidden bg-linear-135 ${gradient} ${className}`}>
      {/* Volumetric stage light beams */}
      <div
        className={`absolute -top-1/3 left-1/5 h-[160%] w-1/5 rotate-25 bg-linear-to-b ${glow} blur-xl`}
      />
      <div className="absolute -top-1/3 right-1/4 h-[160%] w-1/12 -rotate-20 bg-linear-to-b from-white/20 to-transparent blur-lg" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,176,32,0.18),transparent_55%)]" />
      <Icon
        className="absolute right-[6%] -bottom-[8%] size-2/3 max-h-56 max-w-56 text-white/15"
        strokeWidth={1}
        aria-hidden
      />
      {imageUrl && imageUrl !== failedUrl && (
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          onError={() => setFailedUrl(imageUrl)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  );
}
