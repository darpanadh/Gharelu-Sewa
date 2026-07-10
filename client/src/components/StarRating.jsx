import React, { useState } from 'react';
import { Star } from 'lucide-react';

/**
 * Interactive (or read-only) 1-5 star rating.
 * Controlled via `value` + `onChange`; pass `readOnly` to display only.
 */
const StarRating = ({ value = 0, onChange, readOnly = false, size = 'w-6 h-6' }) => {
  const [hover, setHover] = useState(0);
  const active = hover || value;

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readOnly}
          onClick={() => !readOnly && onChange?.(star)}
          onMouseEnter={() => !readOnly && setHover(star)}
          onMouseLeave={() => !readOnly && setHover(0)}
          className={`${readOnly ? 'cursor-default' : 'cursor-pointer transition-transform hover:scale-110'}`}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
        >
          <Star
            className={`${size} ${
              star <= active ? 'fill-amber-400 text-amber-400' : 'text-gray-600'
            } transition-colors`}
          />
        </button>
      ))}
    </div>
  );
};

export default StarRating;
