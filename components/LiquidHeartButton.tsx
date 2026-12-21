"use client";

import { useId, useState } from "react";

interface LiquidHeartButtonProps {
  paintingId: string;
  initialLiked?: boolean;
  initialLikes?: number;
  liked?: boolean;
  likes?: number;
  size?: "sm" | "md";
  onChange?: (paintingId: string, liked: boolean, likes: number) => void;
}

const HEART_PATH =
  "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

export function LiquidHeartButton({
  paintingId,
  initialLiked = false,
  initialLikes = 0,
  liked: controlledLiked,
  likes: controlledLikes,
  size = "sm",
  onChange,
}: LiquidHeartButtonProps) {
  const clipId = useId();
  const [internalLiked, setInternalLiked] = useState(initialLiked);
  const [internalLikes, setInternalLikes] = useState(initialLikes);
  const [busy, setBusy] = useState(false);
  const [animating, setAnimating] = useState(false);

  const liked = controlledLiked ?? internalLiked;
  const likes = controlledLikes ?? internalLikes;

  async function handleToggle(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;

    const prevLiked = liked;
    const prevLikes = likes;
    const nextLiked = !prevLiked;
    const nextLikes = Math.max(0, prevLikes + (nextLiked ? 1 : -1));

    setInternalLiked(nextLiked);
    setInternalLikes(nextLikes);
    onChange?.(paintingId, nextLiked, nextLikes);

    if (nextLiked) {
      setAnimating(true);
      setTimeout(() => setAnimating(false), 650);
    }

    setBusy(true);
    try {
      const response = await fetch(
        `/api/paintings/${encodeURIComponent(paintingId)}/like`,
        { method: "POST" }
      );
      if (!response.ok) {
        throw new Error("Like request failed.");
      }
      const data = (await response.json()) as {
        liked: boolean;
        likes: number;
      };
      setInternalLiked(data.liked);
      setInternalLikes(data.likes);
      onChange?.(paintingId, data.liked, data.likes);
    } catch {
      // Revert optimistic state on error
      setInternalLiked(prevLiked);
      setInternalLikes(prevLikes);
      onChange?.(paintingId, prevLiked, prevLikes);
    } finally {
      setBusy(false);
    }
  }

  const iconSize = size === "md" ? "h-5 w-5" : "h-4 w-4";
  const pillPadding =
    size === "md"
      ? "px-3.5 py-2 text-xs gap-2"
      : "px-2.5 py-1 text-[11px] gap-1.5";

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      aria-pressed={liked}
      aria-label={
        liked
          ? `Unlike artwork (${likes} likes)`
          : `Like artwork (${likes} likes)`
      }
      className={`group inline-flex items-center rounded-full border transition-all duration-300 ${pillPadding} ${
        liked
          ? "border-rose-300 bg-rose-50/90 text-rose-700 shadow-xs"
          : "border-border bg-surface/70 text-muted hover:border-rose-200 hover:bg-rose-50/50 hover:text-rose-600"
      }`}
    >
      <span
        className={`relative inline-flex items-center justify-center transition-transform duration-300 ${iconSize} ${
          animating ? "scale-125" : "group-hover:scale-110"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-full w-full overflow-visible">
          <defs>
            <clipPath id={clipId}>
              <path d={HEART_PATH} />
            </clipPath>
            <linearGradient
              id={`${clipId}-grad`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="55%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#be123c" />
            </linearGradient>
          </defs>

          {/* Liquid fill rising inside heart clipPath */}
          <g clipPath={`url(#${clipId})`}>
            <g
              className="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: liked ? "translateY(0px)" : "translateY(26px)",
              }}
            >
              {/* Back lighter wave */}
              <path
                d="M-24 4 Q -18 1 -12 4 T 0 4 T 12 4 T 24 4 T 36 4 T 48 4 L 48 30 L -24 30 Z"
                fill="#fda4af"
                opacity="0.7"
                className={liked ? "animate-liquid-wave-slow" : ""}
              />
              {/* Front rich crimson liquid wave */}
              <path
                d="M-24 5 Q -18 8 -12 5 T 0 5 T 12 5 T 24 5 T 36 5 T 48 5 L 48 30 L -24 30 Z"
                fill={`url(#${clipId}-grad)`}
                className={liked ? "animate-liquid-wave" : ""}
              />
            </g>
          </g>

          {/* Crisp heart outline */}
          <path
            d={HEART_PATH}
            fill="none"
            stroke="currentColor"
            strokeWidth={liked ? "1.6" : "1.75"}
            className="transition-colors duration-300"
          />
        </svg>
      </span>
      <span className="font-medium tabular-nums">{likes}</span>
    </button>
  );
}
