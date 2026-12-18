import { useState } from 'react';
import { Play } from 'lucide-react';

interface YouTubeThumbnailProps {
  videoId: string;
  title: string;
  className?: string;
}

export function YouTubeThumbnail({ videoId, title, className = '' }: YouTubeThumbnailProps) {
  const [hasError, setHasError] = useState(false);

  if (!videoId || hasError) {
    return (
      <div
        className={`relative flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900 text-slate-300 overflow-hidden ${className}`}
      >
        <div className="flex flex-col items-center gap-1.5 px-3 text-center">
          <Play className="h-6 w-6 text-indigo-400" />
          <span className="text-[11px] font-medium text-slate-300 line-clamp-1">{title || 'Training Video'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative bg-slate-900 overflow-hidden ${className}`}>
      <img
        src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
