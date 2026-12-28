"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/context/auth";
import { useToast } from "@/context/toast";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Review } from "@/lib/types";
import { Stars } from "./Stars";

interface ReviewSectionProps {
  productId: string;
  productSlug: string;
  rating: number;
  reviewCount: number;
  reviews: Review[];
}

const AVATAR_COLORS = ["#FFD6E0", "#FFE8B3", "#C9E9FF", "#D4F5E9", "#E8DCFF", "#FFE0CC"];

function ReviewForm({ productId, mine }: { productId: string; mine?: Review }) {
  const router = useRouter();
  const toast = useToast();
  const [stars, setStars] = useState(mine?.rating ?? 5);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(mine?.comment ?? "");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await api(`/api/products/${productId}/reviews`, { method: "POST", body: { rating: stars, comment } });
      toast.show(mine ? "Your review was updated" : "Thanks for your review!", "success", "⭐");
      router.refresh();
    } catch (error) {
      toast.show(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="review-form" onSubmit={submit}>
      <h3>{mine ? "Update your review" : "Write a review"}</h3>
      <div className="star-picker" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={stars === n}
            aria-label={`${n} star${n === 1 ? "" : "s"}`}
            className={(hover || stars) >= n ? "on" : ""}
            onMouseEnter={() => setHover(n)}
            onClick={() => setStars(n)}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        required
        minLength={3}
        maxLength={1000}
        rows={4}
        placeholder="What did your little one love about it?"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? "Posting…" : mine ? "Update review" : "Post review"}
      </button>
    </form>
  );
}

export function ReviewSection({ productId, productSlug, rating, reviewCount, reviews }: ReviewSectionProps) {
  const { user } = useAuth();
  const mine = user ? reviews.find((r) => r.user.id === user.id) : undefined;

  const distribution = [5, 4, 3, 2, 1].map((n) => ({
    stars: n,
    count: reviews.filter((r) => r.rating === n).length,
  }));

  return (
    <section className="reviews" id="reviews">
      <div className="reviews-summary card">
        <h2>Reviews</h2>
        <div className="reviews-score">
          <strong>{rating.toFixed(1)}</strong>
          <div>
            <Stars rating={rating} size={22} />
            <p className="muted">
              Based on {reviewCount} review{reviewCount === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <ul className="rating-bars">
          {distribution.map((d) => (
            <li key={d.stars}>
              <span>{d.stars}★</span>
              <span className="bar">
                <span style={{ width: `${reviews.length ? (d.count / reviews.length) * 100 : 0}%` }} />
              </span>
              <span className="muted">{d.count}</span>
            </li>
          ))}
        </ul>

        {user ? (
          <ReviewForm key={mine?.id ?? "new"} productId={productId} mine={mine} />
        ) : (
          <div className="review-login">
            <p>Played with this toy? Share your thoughts with other families.</p>
            <Link href={`/login?next=/product/${productSlug}`} className="btn btn-outline">
              Sign in to write a review
            </Link>
          </div>
        )}
      </div>

      <div className="review-list">
        {reviews.length === 0 ? (
          <div className="empty-mini">
            <span aria-hidden>📝</span>
            <p>No reviews yet. Be the first to share how much fun this toy is!</p>
          </div>
        ) : (
          reviews.map((r, i) => (
            <article key={r.id} className="review-card">
              <div className="review-head">
                <span className="avatar" style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}>
                  {r.user.name.charAt(0).toUpperCase()}
                </span>
                <div>
                  <strong>{r.user.name}</strong>
                  <div className="review-sub">
                    <Stars rating={r.rating} size={14} />
                    <span className="muted small">{formatDate(r.createdAt)}</span>
                  </div>
                </div>
              </div>
              <p>{r.comment}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
