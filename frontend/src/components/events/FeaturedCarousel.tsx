import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotionSafe } from '../../hooks/useReducedMotionSafe';
import type { Event } from '../../types';
import { button } from '../ui/styles';
import { EventCard } from './EventCard';

export function FeaturedCarousel({ events }: { events: Event[] }) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const reduceMotion = useReducedMotionSafe();
  const [activeIndex, setActiveIndex] = useState(0);

  // Scroll-linked coverflow scale + rotateY calculation
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    let raf = 0;
    const updateCoverflow = () => {
      raf = 0;
      const center = scroller.scrollLeft + scroller.clientWidth / 2;
      let closestIdx = 0;
      let closestDist = Infinity;

      cardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const elCenter = el.offsetLeft + el.offsetWidth / 2;
        const norm = (elCenter - center) / Math.max(el.offsetWidth, 1);
        const clamped = Math.max(-1.4, Math.min(1.4, norm));
        const dist = Math.abs(clamped);

        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = idx;
        }

        if (reduceMotion) {
          el.style.transform = '';
          el.style.opacity = '';
          return;
        }

        const scale = 1 - Math.min(dist * 0.08, 0.14);
        const rotateY = -clamped * 10;
        const opacity = 1 - Math.min(dist * 0.22, 0.35);
        el.style.transform = `perspective(1000px) scale(${scale.toFixed(3)}) rotateY(${rotateY.toFixed(2)}deg)`;
        el.style.opacity = opacity.toFixed(3);
      });

      setActiveIndex(closestIdx);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateCoverflow);
    };

    updateCoverflow();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [events.length, reduceMotion]);

  function scrollByCard(dir: -1 | 1) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const step = Math.max(320, scroller.clientWidth * 0.65);
    scroller.scrollBy({ left: dir * step, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5" aria-hidden>
          {events.map((ev, idx) => (
            <span
              key={ev._id}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIndex ? 'w-7 bg-amber' : 'w-2 bg-white/15'
              }`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className={button('secondary', 'size-10')}
            onClick={() => scrollByCard(-1)}
            aria-label="Previous featured event"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            className={button('secondary', 'size-10')}
            onClick={() => scrollByCard(1)}
            aria-label="Next featured event"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {events.map((event, idx) => (
          <div
            key={event._id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            className="w-[84%] shrink-0 snap-center transition-transform duration-150 ease-out sm:w-[48%] lg:w-[34%]"
          >
            <EventCard event={event} tilt={false} />
          </div>
        ))}
      </div>
    </div>
  );
}
