import { ArrowRight, CheckCircle2, Mail, MessageSquare, X } from 'lucide-react';
import { MemberProfile } from '../types/atlas';
import { AtlasBrandLockup } from './StarLogo';

export const OFFICIAL_STAR_EMAIL = 'star.594839@gmail.com';

interface WelcomeModalProps {
  profile: MemberProfile | null;
  deliveryMode: 'sent' | 'popup' | 'pending';
  onClose: () => void;
  onExploreAtlas: () => void;
  onOpenChat: () => void;
}

export function WelcomeModal({
  profile,
  deliveryMode,
  onClose,
  onExploreAtlas,
  onOpenChat,
}: WelcomeModalProps) {
  if (!profile) return null;

  const mailtoSubject = encodeURIComponent(`Welcome to ATLAS by STAR — ${profile.name}`);
  const mailtoBody = encodeURIComponent(
    `Hello STAR team,\n\nI just signed in to ATLAS by STAR.\n\nName: ${profile.name}\nEmail: ${profile.email}\nRole: ${profile.role}\nOrganization: ${profile.organization}\nDomain: ${profile.focusArea}\n\nThank you!`
  );

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
    >
      <div className="animate-star-fade-in w-full max-w-lg rounded-2xl border border-black/10 bg-[#FAF9F6] p-7 shadow-2xl dark:border-white/15 dark:bg-[#0B0F17]">
        <div className="flex items-start justify-between gap-4 border-b border-black/[0.07] pb-5 dark:border-white/[0.09]">
          <div>
            <AtlasBrandLockup size="sm" />
            <h2
              id="welcome-modal-title"
              className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#0B0E14] sm:text-3xl dark:text-[#F4F3EF]"
            >
              Welcome aboard, {profile.name.split(' ')[0]}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#0B0E14]/60 hover:bg-black/5 dark:text-[#F4F3EF]/60 dark:hover:bg-white/10"
            aria-label="Close welcome message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <p className="text-sm leading-relaxed text-[#0B0E14]/75 dark:text-[#F4F3EF]/75">
            Your contributor profile is ready on <strong>ATLAS by STAR</strong>. Explore
            India&apos;s aerospace discovery map, join real-time discussions in Live Chat, and
            connect with organizations across the ecosystem.
          </p>

          {/* Official Mail Correspondence Block */}
          <div className="rounded-xl border border-black/[0.08] bg-white/80 p-4 text-xs dark:border-white/[0.1] dark:bg-[#070A0F]/80">
            <div className="flex items-center gap-2 font-medium text-[#001C55] dark:text-[#60A5FA]">
              {deliveryMode === 'sent' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <Mail className="h-4 w-4 shrink-0" />
              )}
              <span>
                {deliveryMode === 'sent'
                  ? `Welcome email sent from ${OFFICIAL_STAR_EMAIL}`
                  : `Welcome notice from ${OFFICIAL_STAR_EMAIL}`}
              </span>
            </div>
            <p className="mt-2 leading-relaxed text-[#0B0E14]/65 dark:text-[#F4F3EF]/65">
              {deliveryMode === 'sent' ? (
                <>
                  A confirmation has been mailed to <strong>{profile.email}</strong> and logged
                  with <strong>{OFFICIAL_STAR_EMAIL}</strong>.
                </>
              ) : (
                <>
                  Signed in as <strong>{profile.email}</strong>. Official welcome correspondence
                  and member notifications are handled through{' '}
                  <a
                    href={`mailto:${OFFICIAL_STAR_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}`}
                    className="font-medium text-[#001C55] underline underline-offset-2 dark:text-[#60A5FA]"
                  >
                    {OFFICIAL_STAR_EMAIL}
                  </a>
                  .
                </>
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
            <div className="rounded-lg border border-black/[0.06] px-3.5 py-2.5 dark:border-white/[0.08]">
              <p className="font-mono text-[10px] uppercase text-[#0B0E14]/45 dark:text-[#F4F3EF]/45">
                Role
              </p>
              <p className="mt-0.5 font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
                {profile.role}
              </p>
            </div>
            <div className="rounded-lg border border-black/[0.06] px-3.5 py-2.5 dark:border-white/[0.08]">
              <p className="font-mono text-[10px] uppercase text-[#0B0E14]/45 dark:text-[#F4F3EF]/45">
                Domain
              </p>
              <p className="mt-0.5 font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
                {profile.focusArea}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={onExploreAtlas}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-[#001C55] px-5 text-xs font-medium tracking-[0.06em] text-[#F4F3EF] uppercase transition-opacity hover:opacity-90 dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
            >
              <span>Explore Atlas</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-black/15 px-5 text-xs font-medium tracking-[0.06em] text-[#0B0E14] uppercase hover:border-black/35 dark:border-white/18 dark:text-[#F4F3EF] dark:hover:border-white/40"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Open Live Chat</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
