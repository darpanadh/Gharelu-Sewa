import React from 'react';
import { UserCircle2 } from 'lucide-react';
import StarRating from './StarRating';
import { formatDateTime } from '../utils/bookingStatus';

const ReviewList = ({ reviews = [] }) => {
  if (!reviews.length) {
    return <p className="text-sm text-gray-500 py-4 text-center">No reviews yet.</p>;
  }

  return (
    <div className="space-y-3">
      {reviews.map((r) => (
        <div key={r.id} className="glass-card rounded-xl p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <UserCircle2 className="w-8 h-8 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-200">{r.customer?.name || 'Customer'}</p>
                <p className="text-[11px] text-gray-500">{formatDateTime(r.createdAt)}</p>
              </div>
            </div>
            <StarRating value={r.rating} readOnly size="w-4 h-4" />
          </div>
          {r.comment && <p className="text-sm text-gray-400 mt-2 leading-relaxed">{r.comment}</p>}
        </div>
      ))}
    </div>
  );
};

export default ReviewList;
