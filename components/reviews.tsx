'use client'

import Image from 'next/image';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import Reveal from '@/components/reveal';
import { reviewsData } from '@/lib/reviews-data';
import type { ReviewsData } from '@/lib/reviews-types';

const GOOGLE_REVIEWS_URL =
  "https://www.google.com/search?sca_esv=18e49b020ebfc0ba&si=AMgyJEtREmoPL4P1I5IDCfuA8gybfVI2d5Uj7QMwYCZHKDZ-E1RZIDQ7oe5OFyiltHGCBto0jtQeXBvAw3cQx2eA16eTyWApE5y613dobLdTydp7w_WJ11qGe8BzUSOXAEMNiIvR-Q2e&q=Ot%C5%8Dto+Reviews&sa=X&ved=2ahUKEwi8leCW7uuRAxXPw_ACHfIEOlsQ0bkNegQIMhAD&cshid=1767322725919210&biw=1512&bih=861&dpr=2";

const MAX_REVIEWS = 6;
const SCROLL_TOLERANCE = 1;

export default function Reviews() {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<number | null>(null);
  const carouselId = useId();
  const headingId = `${carouselId}-heading`;
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollForward, setCanScrollForward] = useState(false);

  const data: ReviewsData = reviewsData;
  const reviews = data?.reviews.slice(0, MAX_REVIEWS) ?? [];

  function updateScrollControls(scroller: HTMLDivElement) {
    const { scrollLeft, scrollWidth, clientWidth } = scroller;
    setCanScrollBack(scrollLeft > SCROLL_TOLERANCE);
    setCanScrollForward(scrollWidth - clientWidth - scrollLeft > SCROLL_TOLERANCE);

    if (targetRef.current !== null && Math.abs(targetRef.current - scrollLeft) <= SCROLL_TOLERANCE) {
      targetRef.current = null;
    }
  }

  function clearScrollTarget() {
    targetRef.current = null;
  }

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const observer = new ResizeObserver(() => {
      clearScrollTarget();
      updateScrollControls(scroller);
    });
    observer.observe(scroller);
    scroller.addEventListener('scrollend', clearScrollTarget);
    return () => {
      observer.disconnect();
      scroller.removeEventListener('scrollend', clearScrollTarget);
    };
  }, []);

  function scrollReviews(direction: 'previous' | 'next' | 'start' | 'end') {
    const scroller = scrollerRef.current;
    const firstCard = scroller?.firstElementChild;
    if (!scroller || !firstCard) return;

    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    const current = targetRef.current ?? scroller.scrollLeft;
    const firstCardLeft = firstCard.getBoundingClientRect().left;
    const positions = Array.from(scroller.children, (card) =>
      Math.min(card.getBoundingClientRect().left - firstCardLeft, maxScroll),
    );

    let target: number;
    switch (direction) {
      case 'start':
        target = 0;
        break;
      case 'end':
        target = maxScroll;
        break;
      case 'previous':
        target = positions.reverse().find((position) => position < current - SCROLL_TOLERANCE) ?? 0;
        break;
      case 'next':
        target = positions.find((position) => position > current + SCROLL_TOLERANCE) ?? maxScroll;
        break;
    }

    if (Math.abs(target - current) <= SCROLL_TOLERANCE) return;
    targetRef.current = target;
    scroller.scrollTo({ left: target });
  }

  function handleCarouselKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    switch (event.key) {
      case 'ArrowLeft':
        scrollReviews('previous');
        break;
      case 'ArrowRight':
        scrollReviews('next');
        break;
      case 'Home':
        scrollReviews('start');
        break;
      case 'End':
        scrollReviews('end');
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <span key={i} className={i < rating ? 'text-navy' : 'text-navy/15'} aria-hidden="true">
        ★
      </span>
    ));
  };

  if (!data || reviews.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="font-lexend text-lg text-navy/70 mb-4">
          No reviews available at this time.
        </p>
        <p className="font-lexend text-sm text-navy/50">
          Run <code className="bg-sky-soft px-2 py-1 rounded">pnpm tsx scripts/fetch-reviews.ts</code> to fetch reviews.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
      {/* Header: copy left, arrows right */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
        <Reveal className="max-w-2xl">
          <span className="font-lexend text-xs md:text-sm tracking-[0.25em] uppercase text-navy/50">
            お客様の声 — Reviews
          </span>
          <h2 id={headingId} className="mt-3 font-league font-bold text-navy text-3xl md:text-4xl lg:text-5xl">
            What Our Guests Are Saying
          </h2>
          <p className="mt-4 max-w-xl font-lexend font-light text-navy/70 text-sm md:text-base leading-relaxed">
            Rated {data.averageRating.toFixed(1)} stars across 230+ Google reviews
            — here&rsquo;s what people are saying.{' '}
            <a
              href={GOOGLE_REVIEWS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-navy underline underline-offset-4 decoration-navy/30 hover:decoration-navy transition-colors whitespace-nowrap"
            >
              See all on Google
            </a>
          </p>
        </Reveal>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => scrollReviews('previous')}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-navy/25 text-navy transition-colors hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy aria-disabled:cursor-default aria-disabled:border-navy/20 aria-disabled:bg-transparent aria-disabled:text-navy/40"
            aria-label="Previous review"
            aria-controls={carouselId}
            aria-disabled={!canScrollBack}
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            onClick={() => scrollReviews('next')}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-navy bg-navy text-white transition-colors hover:bg-navy-light focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy aria-disabled:cursor-default aria-disabled:border-navy/20 aria-disabled:bg-transparent aria-disabled:text-navy/40"
            aria-label="Next review"
            aria-controls={carouselId}
            aria-disabled={!canScrollForward}
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      {/* Card carousel */}
      <div
        ref={scrollerRef}
        id={carouselId}
        role="region"
        aria-labelledby={headingId}
        tabIndex={0}
        onKeyDown={handleCarouselKeyDown}
        onScroll={(event) => updateScrollControls(event.currentTarget)}
        onPointerDown={clearScrollTarget}
        onWheel={(event) => {
          if (event.deltaX || event.shiftKey) clearScrollTarget();
        }}
        className="mt-10 grid grid-flow-col auto-cols-[100%] snap-x snap-mandatory gap-(--review-gap) overflow-x-auto scroll-smooth rounded-2xl pb-4 [--review-gap:1rem] [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy motion-reduce:scroll-auto sm:auto-cols-[calc((100%_-_var(--review-gap))/2)] sm:[--review-gap:1.25rem] md:mt-12 md:[--review-gap:1.5rem] lg:auto-cols-[calc((100%_-_2*var(--review-gap))/3)]"
      >
        {reviews.map((review) => (
          <article
            key={`${review.authorName}-${review.time}`}
            className="flex min-w-0 snap-start flex-col rounded-2xl border border-navy/10 bg-white p-6 shadow-[0_10px_30px_-18px_rgba(18,18,18,0.25)] sm:p-7"
          >
            {/* Reviewer */}
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                {review.profilePhotoUrl ? (
                  <Image
                    src={review.profilePhotoUrl}
                    alt={review.authorName}
                    width={64}
                    height={64}
                    className="rounded-full object-cover w-16 h-16"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-sky flex items-center justify-center">
                    <span className="font-lexend font-medium text-navy text-xl">
                      {review.authorName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <span
                  className="absolute -top-1.5 -left-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-navy text-white font-league font-bold text-xl leading-none"
                  aria-hidden="true"
                >
                  &rdquo;
                </span>
              </div>
              <div className="min-w-0">
                <h3 className="font-league font-semibold text-navy text-lg truncate">
                  {review.authorName}
                </h3>
                <p className="font-lexend text-xs text-navy/50">{review.relativeTime}</p>
              </div>
            </div>

            {/* Divider */}
            <div className="my-4 border-t border-navy/10" aria-hidden="true"></div>

            {/* Rating */}
            <div className="flex items-center gap-2" role="img" aria-label={`${review.rating} out of 5 stars`}>
              <div className="flex text-sm tracking-wide">{renderStars(review.rating)}</div>
              <span className="font-lexend text-xs text-navy/45">({review.rating}.0)</span>
            </div>

            {/* Quote */}
            <p className="mt-3 font-lexend font-light italic text-sm text-navy/75 leading-relaxed line-clamp-5">
              &ldquo;{review.text}&rdquo;
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
