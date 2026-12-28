import React, { useState } from 'react';
import { Wrench } from 'lucide-react';

// The one place car photos are rendered. Photos load lazily unless `priority`
// is set (use it for the photo that is visible on first paint). A car with no
// photo, or a photo that fails to load, shows a plain placeholder: no stock
// image is ever substituted.
export default function CarImage({
  src,
  brand,
  model,
  className = '',
  placeholderClassName = '',
  priority = false,
  width = 800,
  height = 500,
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const label = [brand, model].filter(Boolean).join(' ').trim() || 'Car';

  if (!src || failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={`${label}: photo not available`}
        className={placeholderClassName || 'flex h-full w-full flex-col items-center justify-center gap-1 text-gray-500'}
      >
        <Wrench className="h-8 w-8 text-gray-600 sm:h-10 sm:w-10" aria-hidden="true" />
        <span className="text-xs sm:text-sm">No photo yet</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={label}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}
