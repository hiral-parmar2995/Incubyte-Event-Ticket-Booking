import heroLiveConcert from '../assets/images/hero_live_concert_1797149834675.jpg';
import concertNight from '../assets/images/event_concert_night_1797149835816.jpg';
import techSummit from '../assets/images/event_tech_summit_1797149836668.jpg';
import stadiumMatch from '../assets/images/event_stadium_match_1797149835695.jpg';
import theatrePlay from '../assets/images/event_theatre_play_1797149834556.jpg';

export const HERO_STAGE_IMAGE = heroLiveConcert;

const CATEGORY_IMAGES: Record<string, string[]> = {
  concert: [concertNight, heroLiveConcert],
  conference: [techSummit],
  sports: [stadiumMatch],
  theatre: [theatrePlay],
};

/**
 * Deterministically maps an event to a real venue photograph matching its category.
 */
export function getEventImage(category: string, code = ''): string {
  const key = category.toLowerCase();
  const candidates = CATEGORY_IMAGES[key];
  if (!candidates || candidates.length === 0) {
    return heroLiveConcert;
  }
  const hash = code.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return candidates[hash % candidates.length] ?? heroLiveConcert;
}

const FALLBACK_GRADIENTS: Record<string, string> = {
  concert: 'from-zinc-900 via-stone-800 to-zinc-950',
  conference: 'from-zinc-900 via-neutral-800 to-zinc-950',
  sports: 'from-emerald-950 via-zinc-900 to-zinc-950',
  theatre: 'from-rose-950 via-zinc-900 to-zinc-950',
};

export function getEventFallbackGradient(category: string): string {
  return FALLBACK_GRADIENTS[category.toLowerCase()] ?? 'from-zinc-900 to-zinc-950';
}
