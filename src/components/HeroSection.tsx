import { ArrowRight, MessageSquare } from 'lucide-react';
import { AtlasBrandLockup } from './StarLogo';

interface HeroSectionProps {
  onExploreAtlas: () => void;
  onOpenChat: () => void;
  onJoinStarAtlas: () => void;
  transitioning: boolean;
}

export function HeroSection({
  onExploreAtlas,
  onOpenChat,
  onJoinStarAtlas,
  transitioning,
}: HeroSectionProps) {
  return (
    <section
      aria-label="ATLAS by STAR Hero"
      className="relative flex min-h-[100svh] w-full flex-col justify-between pt-16"
    >
      {/* Breathing spacer */}
      <div className="h-8 sm:h-12" aria-hidden="true" />

      {/* Central Quiet Zone — Clean Editorial Headline & Actions */}
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-6 py-12 text-center">
        <div
          className={`transition-all duration-500 ease-out ${
            transitioning ? 'scale-[0.97] opacity-0' : 'scale-100 opacity-100'
          }`}
        >
          <div className="mb-7 flex justify-center">
            <AtlasBrandLockup size="lg" />
          </div>

          <h1
            className="mx-auto max-w-[16ch] font-display text-[clamp(2.45rem,5.4vw,4.55rem)] font-semibold leading-[1.03] tracking-[-0.03em] text-[#0B0E14] dark:text-[#F4F3EF]"
            style={{ textWrap: 'balance' }}
          >
            India&apos;s Aerospace Gateway
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[#0B0E14]/70 sm:text-lg dark:text-[#F4F3EF]/72">
            Where aerospace innovators, organizations and ideas connect.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <button
              type="button"
              onClick={onExploreAtlas}
              className="cta-glow-primary group inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-full px-7 py-3 text-[13px] font-medium tracking-[0.1em] text-[#F4F3EF] uppercase transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#001C55] active:scale-[0.99] dark:text-[#0B0E14]"
            >
              <span className="whitespace-nowrap">Explore Atlas</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-black/18 bg-[#F4F3EF]/85 px-7 py-3 text-[13px] font-medium tracking-[0.1em] text-[#0B0E14] uppercase backdrop-blur-sm transition-colors duration-150 hover:border-black/40 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#001C55] dark:border-white/22 dark:bg-[#070A0F]/80 dark:text-[#F4F3EF] dark:hover:border-white/45 dark:hover:bg-[#111827]"
            >
              <MessageSquare className="h-4 w-4" />
              <span className="whitespace-nowrap">Live Chat</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onJoinStarAtlas}
            className="mt-6 text-xs font-medium text-[#0B0E14]/60 underline-offset-4 transition-colors hover:text-[#001C55] hover:underline dark:text-[#F4F3EF]/60 dark:hover:text-[#60A5FA]"
          >
            Join ATLAS by STAR
          </button>
        </div>
      </div>

      {/* Calm Bottom Ecosystem Strip */}
      <div className="relative z-10 w-full border-t border-black/[0.06] bg-[#F4F3EF]/72 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#070A0F]/72">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-5 py-4 sm:flex-row sm:px-8">
          <p className="font-mono text-[11px] tracking-[0.16em] text-[#0B0E14]/58 uppercase dark:text-[#F4F3EF]/58">
            Built to connect India&apos;s aerospace ecosystem
          </p>
          <AtlasBrandLockup size="sm" />
        </div>
      </div>
    </section>
  );
}
