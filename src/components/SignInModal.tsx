import { signInWithPopup } from 'firebase/auth';
import { X } from 'lucide-react';
import { useState } from 'react';
import { auth, googleProvider } from '../lib/firebase';
import { SignInPayload } from '../types/atlas';

interface SignInModalProps {
  open: boolean;
  onClose: () => void;
  onSignInComplete: (payload: SignInPayload) => Promise<void>;
}

export function SignInModal({ open, onClose, onSignInComplete }: SignInModalProps) {
  const [role, setRole] = useState('Aerospace Engineer');
  const [organization, setOrganization] = useState('');
  const [focusArea, setFocusArea] = useState('Orbital Systems');
  const [location, setLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleGoogleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      if (!user?.email) {
        throw new Error('Google account did not return an email address.');
      }

      await onSignInComplete({
        name: (user.displayName || user.email.split('@')[0] || 'STAR Member').trim(),
        email: user.email.trim(),
        role: role.trim() || 'Contributor',
        organization: organization.trim() || 'Independent',
        focusArea,
        location: location.trim() || 'India',
      });
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not complete Google sign-in. Please try again.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-black/10 bg-[#FAF9F6] p-6 shadow-xl dark:border-white/15 dark:bg-[#0B0F17]">
        <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] pb-4 dark:border-white/[0.08]">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#001C55] uppercase dark:text-[#60A5FA]">
              Live Cloud Account
            </p>
            <h2
              id="signin-title"
              className="mt-1 font-display text-2xl font-semibold text-[#0B0E14] dark:text-[#F4F3EF]"
            >
              Join ATLAS by STAR
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#0B0E14]/60 hover:bg-black/5 dark:text-[#F4F3EF]/60 dark:hover:bg-white/10"
            aria-label="Close sign in dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleGoogleSignIn} className="mt-5 space-y-3.5 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B0E14]/75 dark:text-[#F4F3EF]/75">
                Role
              </label>
              <input
                type="text"
                maxLength={80}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#0B0E14] focus:border-[#001C55] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B0E14]/75 dark:text-[#F4F3EF]/75">
                City / Region
              </label>
              <input
                type="text"
                maxLength={80}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City"
                className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#0B0E14] focus:border-[#001C55] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B0E14]/75 dark:text-[#F4F3EF]/75">
                Organization
              </label>
              <input
                type="text"
                maxLength={100}
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#0B0E14] focus:border-[#001C55] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#0B0E14]/75 dark:text-[#F4F3EF]/75">
                Primary domain
              </label>
              <select
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
                className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#0B0E14] focus:border-[#001C55] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
              >
                <option>Orbital Systems</option>
                <option>Launch Vehicles</option>
                <option>Propulsion</option>
                <option>Avionics & GNC</option>
                <option>Ground Systems</option>
                <option>Space Policy & Law</option>
                <option>Research & Academia</option>
              </select>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-[#0B0E14]/55 dark:text-[#F4F3EF]/55">
            Sign in securely with Google. Your account and profile stay signed in across reloads and
            devices until you click Sign Out, and you&apos;ll receive a welcome message via{' '}
            <span className="font-medium text-[#001C55] dark:text-[#60A5FA]">
              star.594839@gmail.com
            </span>
            .
          </p>

          {error && <p className="text-xs text-rose-700 dark:text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-full border border-black/15 px-5 py-2 text-xs font-medium text-[#0B0E14] hover:border-black/35 disabled:opacity-50 dark:border-white/15 dark:text-[#F4F3EF] dark:hover:border-white/35"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#001C55] px-6 py-2 text-xs font-medium tracking-[0.06em] text-[#F4F3EF] uppercase hover:opacity-90 disabled:opacity-60 dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
            >
              {submitting ? 'Signing in...' : 'Continue with Google'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
