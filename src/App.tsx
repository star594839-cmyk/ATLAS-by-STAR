import { onAuthStateChanged, signOut } from 'firebase/auth';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { InteractiveStarField } from './components/constellation/InteractiveStarField';
import { LivingConstellationHandle } from './components/constellation/LivingConstellationCanvas';
import { HeroSection } from './components/HeroSection';
import { IndiaDiscoveryMap } from './components/IndiaDiscoveryMap';
import { LiveChatView } from './components/LiveChatView';
import { Navbar } from './components/Navbar';
import {
  CollaborateView,
  EventsView,
  OpportunitiesView,
  OrganizationsView,
  ProfileView,
  StarNetworkView,
} from './components/PlatformViews';
import { SignInModal } from './components/SignInModal';
import { AtlasBrandLockup } from './components/StarLogo';
import { OFFICIAL_STAR_EMAIL, WelcomeModal } from './components/WelcomeModal';
import {
  addCollaboration,
  addEvent,
  addOpportunity,
  addOrganization,
  deleteCollaboration,
  deleteEvent,
  deleteOpportunity,
  deleteOrganization,
  fetchChatPosts,
  loadUserProfile,
  logWelcomeEvent,
  saveUserProfile,
  subscribeChatPosts,
  subscribeCollaborations,
  subscribeEvents,
  subscribeOpportunities,
  subscribeOrganizations,
} from './lib/atlasStore';
import { auth } from './lib/firebase';
import {
  AtlasPage,
  ChatPost,
  CollaborationEntry,
  EventEntry,
  MemberProfile,
  OpportunityEntry,
  RegisteredOrganization,
  SignInPayload,
} from './types/atlas';

function readThemePreference(): boolean {
  try {
    const raw = window.localStorage.getItem('star-atlas-dark');
    return raw ? Boolean(JSON.parse(raw)) : false;
  } catch {
    return false;
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<AtlasPage>('home');
  const [isDark, setIsDark] = useState<boolean>(readThemePreference);
  const [transitioning, setTransitioning] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [welcomeProfile, setWelcomeProfile] = useState<MemberProfile | null>(null);
  const [welcomeDeliveryMode, setWelcomeDeliveryMode] = useState<'sent' | 'popup' | 'pending'>('popup');

  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [organizations, setOrganizations] = useState<RegisteredOrganization[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityEntry[]>([]);
  const [collaborations, setCollaborations] = useState<CollaborationEntry[]>([]);
  const [events, setEvents] = useState<EventEntry[]>([]);
  const [chatPosts, setChatPosts] = useState<ChatPost[]>([]);
  const [chatLoading, setChatLoading] = useState(true);
  const [chatConnState, setChatConnState] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [chatSyncError, setChatSyncError] = useState<string | null>(null);
  const [chatRetryNonce, setChatRetryNonce] = useState(0);

  const engineRef = useRef<LivingConstellationHandle | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const explicitSignInRef = useRef(false);

  // Sync theme preference only (UI preference in localStorage)
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('star-atlas-dark', JSON.stringify(isDark));
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Persistent Google Auth session restoration (stays logged in until explicit Sign Out)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setProfile(null);
        return;
      }
      // If SignInModal is actively writing profile right now, let its handler finish cleanly
      if (explicitSignInRef.current) return;

      try {
        const stored = await loadUserProfile(user.uid);
        if (stored) {
          setProfile(stored);
        } else if (user.email) {
          const { profile: created } = await saveUserProfile({
            name: user.displayName || user.email.split('@')[0] || 'STAR Member',
            email: user.email,
            role: 'Contributor',
            organization: 'Independent',
            focusArea: 'Orbital Systems',
            location: 'India',
          });
          setProfile(created);
        }
      } catch (err) {
        console.error('Failed to restore user profile:', err);
      }
    });

    return unsubscribe;
  }, []);

  // Real-time cloud subscriptions for all public collections
  useEffect(() => {
    const unsubOrgs = subscribeOrganizations(setOrganizations);
    const unsubOpps = subscribeOpportunities(setOpportunities);
    const unsubCollab = subscribeCollaborations(setCollaborations);
    const unsubEvents = subscribeEvents(setEvents);

    return () => {
      unsubOrgs();
      unsubOpps();
      unsubCollab();
      unsubEvents();
    };
  }, []);

  // Persistent real-time Live Chat subscription (kept warm across views & auto-resynced on tab reopen/focus)
  useEffect(() => {
    let active = true;
    setChatConnState('connecting');

    const syncFromServer = () => {
      fetchChatPosts()
        .then((items) => {
          if (!active) return;
          setChatPosts(items);
          setChatLoading(false);
          setChatConnState('connected');
          setChatSyncError(null);
        })
        .catch(() => {
          // Real-time listener error handler surfaces state cleanly
        });
    };

    syncFromServer();

    const unsubChat = subscribeChatPosts(
      (items) => {
        if (!active) return;
        setChatPosts(items);
        setChatLoading(false);
        setChatConnState('connected');
        setChatSyncError(null);
      },
      () => {
        if (!active) return;
        setChatLoading(false);
        setChatConnState('error');
        setChatSyncError('Unable to sync live chat right now. Click Retry to reconnect.');
      }
    );

    const handleVisible = () => {
      if (document.visibilityState === 'visible') {
        syncFromServer();
      }
    };
    const handleOnline = () => {
      setChatRetryNonce((n) => n + 1);
    };

    document.addEventListener('visibilitychange', handleVisible);
    window.addEventListener('online', handleOnline);

    return () => {
      active = false;
      unsubChat();
      document.removeEventListener('visibilitychange', handleVisible);
      window.removeEventListener('online', handleOnline);
    };
  }, [chatRetryNonce]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const handleNavigate = (page: AtlasPage) => {
    if (transitionTimerRef.current) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    setTransitioning(false);
    setActivePage(page);
    if (page === 'home') {
      engineRef.current?.resetFromConvergence();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExploreAtlas = () => {
    if (activePage !== 'home') {
      handleNavigate('discover');
      return;
    }
    setTransitioning(true);
    engineRef.current?.triggerExploreConvergence();
    transitionTimerRef.current = window.setTimeout(() => {
      setActivePage('discover');
      setTransitioning(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
      transitionTimerRef.current = null;
    }, 850);
  };

  const handleSignInComplete = async (payload: SignInPayload) => {
    explicitSignInRef.current = true;
    try {
      const { profile: savedProfile } = await saveUserProfile(payload);
      setProfile(savedProfile);
      setActivePage('profile');
      setWelcomeDeliveryMode('popup');
      setWelcomeProfile(savedProfile);

      // Persist welcome event to Firestore (strictly owner-only)
      logWelcomeEvent(savedProfile).catch(() => {
        // non-blocking
      });

      // Notify server welcome endpoint for official correspondence tracking (star.594839@gmail.com)
      fetch('/api/welcome-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ATLAS',
        },
        body: JSON.stringify(savedProfile),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { delivered?: boolean } | null) => {
          if (data?.delivered) {
            setWelcomeDeliveryMode('sent');
          }
        })
        .catch(() => {
          // Popup remains visible with star.594839@gmail.com
        });
    } finally {
      explicitSignInRef.current = false;
    }
  };

  const isHome = activePage === 'home';
  const currentUserId = profile?.id ?? null;

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#F4F3EF] text-[#0B0E14] transition-colors duration-300 dark:bg-[#070A0F] dark:text-[#F4F3EF]">
      {/* Simplified Calm Dot-Matrix Background */}
      <InteractiveStarField
        isDark={isDark}
        intensity={isHome ? 0.92 : 0.14}
        quietZoneStrength={isHome ? 0.94 : 0.7}
        autoCycle={false}
        activePattern="constellation"
        engineRef={engineRef}
        className="fixed inset-0 z-0 h-full w-full"
      />

      {/* Top Navigation */}
      <Navbar
        activePage={activePage}
        onNavigate={handleNavigate}
        onOpenSignIn={() => setSignInOpen(true)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        profile={profile}
      />

      {/* Active Route View */}
      <main className="relative z-10">
        {activePage === 'home' && (
          <>
            <HeroSection
              onExploreAtlas={handleExploreAtlas}
              onOpenChat={() => handleNavigate('chat')}
              onJoinStarAtlas={() => setSignInOpen(true)}
              transitioning={transitioning}
            />

            {/* Calm Overview Section */}
            <section
              aria-label="Platform overview"
              className="relative border-t border-black/[0.07] bg-[#F4F3EF]/92 backdrop-blur-sm dark:border-white/[0.08] dark:bg-[#070A0F]/92"
            >
              <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 sm:py-24">
                <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <p className="font-mono text-[11px] tracking-[0.2em] text-[#0B0E14]/55 uppercase dark:text-[#F4F3EF]/55">
                      ATLAS by STAR
                    </p>
                    <h2
                      className="mt-4 font-display text-3xl font-semibold tracking-tight text-[#0B0E14] sm:text-4xl dark:text-[#F4F3EF]"
                      style={{ textWrap: 'balance' }}
                    >
                      Connecting the people, organizations and ideas shaping the future of aerospace.
                    </h2>
                    <p className="mt-5 max-w-md text-sm leading-relaxed text-[#0B0E14]/68 dark:text-[#F4F3EF]/68">
                      Explore India&apos;s aerospace ecosystem on a live WGS84 discovery map, join
                      real-time conversations in Live Chat, and share opportunities and
                      collaborations stored permanently in the cloud.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                    {[
                      {
                        label: 'Discovery Map',
                        title: 'India Aerospace Atlas',
                        desc: 'Interactive WGS84 dot-matrix projection synced live with registered organization markers.',
                        target: 'discover' as AtlasPage,
                      },
                      {
                        label: 'Real-Time Stream',
                        title: 'Live Chat',
                        desc: 'Fast Twitter-style aerospace feed with channels, replies, likes, reposts, and cloud sync.',
                        target: 'chat' as AtlasPage,
                      },
                      {
                        label: 'Directory',
                        title: 'Organizations & Talent',
                        desc: 'Register companies, labs, startups, and open roles synced across every device.',
                        target: 'organizations' as AtlasPage,
                      },
                      {
                        label: 'Architecture',
                        title: 'STAR Network',
                        desc: 'Sixteen connected ecosystem modules spanning discovery, collaboration, and events.',
                        target: 'network' as AtlasPage,
                      },
                    ].map((card) => (
                      <button
                        key={card.title}
                        type="button"
                        onClick={() => handleNavigate(card.target)}
                        className="group flex flex-col justify-between rounded-xl border border-black/[0.08] bg-[#FAF9F6]/90 p-6 text-left transition-colors hover:border-[#001C55]/40 dark:border-white/[0.09] dark:bg-[#0B0F17]/90 dark:hover:border-[#60A5FA]/45"
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="font-mono text-[11px] text-[#001C55] dark:text-[#60A5FA]">
                            {card.label}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#0B0E14]/35 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#001C55] dark:text-[#F4F3EF]/35 dark:group-hover:text-[#60A5FA]" />
                        </div>
                        <div className="mt-6">
                          <h3 className="font-display text-lg font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                            {card.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#0B0E14]/65 dark:text-[#F4F3EF]/65">
                            {card.desc}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activePage === 'discover' && (
          <div className="animate-star-fade-in">
            <IndiaDiscoveryMap
              isDark={isDark}
              organizations={organizations}
              currentUserId={currentUserId}
              onRequireSignIn={() => setSignInOpen(true)}
              onAddOrganization={addOrganization}
              onRemoveOrganization={deleteOrganization}
            />
          </div>
        )}

        {activePage === 'chat' && (
          <div className="animate-star-fade-in">
            <LiveChatView
              profile={profile}
              posts={chatPosts}
              loading={chatLoading}
              connState={chatConnState}
              syncError={chatSyncError}
              onRetry={() => setChatRetryNonce((n) => n + 1)}
              onOpenSignIn={() => setSignInOpen(true)}
            />
          </div>
        )}

        {activePage === 'organizations' && (
          <div className="animate-star-fade-in">
            <OrganizationsView organizations={organizations} onNavigate={handleNavigate} />
          </div>
        )}

        {activePage === 'opportunities' && (
          <div className="animate-star-fade-in">
            <OpportunitiesView
              items={opportunities}
              currentUserId={currentUserId}
              onRequireSignIn={() => setSignInOpen(true)}
              onAdd={addOpportunity}
              onRemove={deleteOpportunity}
            />
          </div>
        )}

        {activePage === 'collaborate' && (
          <div className="animate-star-fade-in">
            <CollaborateView
              items={collaborations}
              currentUserId={currentUserId}
              onRequireSignIn={() => setSignInOpen(true)}
              onAdd={addCollaboration}
              onRemove={deleteCollaboration}
            />
          </div>
        )}

        {activePage === 'events' && (
          <div className="animate-star-fade-in">
            <EventsView
              items={events}
              currentUserId={currentUserId}
              onRequireSignIn={() => setSignInOpen(true)}
              onAdd={addEvent}
              onRemove={deleteEvent}
            />
          </div>
        )}

        {activePage === 'network' && (
          <div className="animate-star-fade-in">
            <StarNetworkView onNavigate={handleNavigate} />
          </div>
        )}

        {activePage === 'profile' && (
          <div className="animate-star-fade-in">
            <ProfileView
              profile={profile}
              onSignOut={async () => {
                await signOut(auth);
                setProfile(null);
                setActivePage('home');
              }}
              onOpenSignIn={() => setSignInOpen(true)}
            />
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="relative z-10 border-t border-black/[0.07] bg-[#F4F3EF]/92 backdrop-blur-sm dark:border-white/[0.08] dark:bg-[#070A0F]/92">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
          <AtlasBrandLockup size="sm" />
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-5">
            <a
              href={`mailto:${OFFICIAL_STAR_EMAIL}`}
              className="font-mono text-[11px] text-[#001C55] transition-opacity hover:opacity-75 dark:text-[#60A5FA]"
            >
              {OFFICIAL_STAR_EMAIL}
            </a>
            <p className="font-mono text-[11px] tracking-[0.12em] text-[#0B0E14]/55 uppercase dark:text-[#F4F3EF]/55">
              Built to connect India&apos;s aerospace ecosystem
            </p>
          </div>
        </div>
      </footer>

      {/* Sign In / Join Modal (Google Auth + persistent cloud profile) */}
      <SignInModal
        open={signInOpen}
        onClose={() => setSignInOpen(false)}
        onSignInComplete={handleSignInComplete}
      />

      {/* Welcome Popup after Sign In */}
      <WelcomeModal
        profile={welcomeProfile}
        deliveryMode={welcomeDeliveryMode}
        onClose={() => setWelcomeProfile(null)}
        onExploreAtlas={() => {
          setWelcomeProfile(null);
          handleExploreAtlas();
        }}
        onOpenChat={() => {
          setWelcomeProfile(null);
          handleNavigate('chat');
        }}
      />
    </div>
  );
}
