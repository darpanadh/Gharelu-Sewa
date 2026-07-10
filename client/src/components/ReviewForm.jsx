import React, { useState } from 'react';
import { Send } from 'lucide-react';
import StarRating from './StarRating';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

/**
 * Review submission form for a completed booking.
 * Calls onSubmitted(review) after a successful POST /api/reviews.
 */
const ReviewForm = ({ bookingId, onSubmitted }) => {
  const { success, error } = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating < 1) {
      error('Please select a star rating');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/reviews', { bookingId, rating, comment: comment.trim() || undefined });
      success('Thanks for your review!');
      onSubmitted?.(res.data.review);
    } catch (err) {
      error(err.response?.data?.error || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card rounded-xl p-4 space-y-3">
      <div>
        <p className="text-sm font-medium text-gray-300 mb-2">Rate this service</p>
        <StarRating value={rating} onChange={setRating} />
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
        placeholder="Share details of your experience (optional)…"
        className="glass-input w-full px-3 py-2 rounded-xl text-sm placeholder-gray-500 resize-none"
      />
      <button
        type="submit"
        disabled={submitting}
        className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 disabled:opacity-50 transition-all"
      >
        {submitting ? (
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <Send className="w-4 h-4" />
        )}
        Submit Review
      </button>
    </form>
  );
};

export default ReviewForm;
