export const STAR_LOGO_SRC =
  '/assets/aistudio/ChatGPT_Image_Sep_1__2026__09_34_28_PM_4f0debfc.png';

interface StarLogoProps {
  className?: string;
}

export function StarLogo({ className = 'h-4 w-auto' }: StarLogoProps) {
  return (
    <img
      src={STAR_LOGO_SRC}
      alt="STAR"
      referrerPolicy="no-referrer"
      className={`block shrink-0 select-none object-contain mix-blend-multiply dark:mix-blend-normal dark:brightness-0 dark:invert ${className}`}
    />
  );
}

interface AtlasBrandLockupProps {
  size?: 'sm' | 'md' | 'lg';
}

export function AtlasBrandLockup({ size = 'md' }: AtlasBrandLockupProps) {
  const atlasClasses =
    size === 'lg'
      ? 'text-[22px] sm:text-[26px] tracking-[0.06em] leading-none'
      : size === 'sm'
      ? 'text-[12px] tracking-[0.05em] leading-none'
      : 'text-[16px] tracking-[0.06em] leading-none';

  const byClasses =
    size === 'lg'
      ? 'text-[13px] sm:text-[14px] mx-2.5 leading-none'
      : size === 'sm'
      ? 'text-[10.5px] mx-1.5 leading-none'
      : 'text-[11.5px] mx-2 leading-none';

  const logoClasses =
    size === 'lg'
      ? 'h-[23px] sm:h-[26px] w-auto'
      : size === 'sm'
      ? 'h-[14px] w-auto'
      : 'h-[18px] w-auto';

  return (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap">
      <span
        className={`font-logo font-normal text-[#001C55] dark:text-[#60A5FA] ${atlasClasses}`}
      >
        ATLAS
      </span>
      <span
        className={`font-sans font-medium tracking-[0.04em] text-[#0B0E14]/55 lowercase dark:text-[#F4F3EF]/55 ${byClasses}`}
      >
        by
      </span>
      <StarLogo className={logoClasses} />
    </span>
  );
}
