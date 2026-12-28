import { ArrowUpRight, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  AtlasPage,
  CollaborationEntry,
  EventEntry,
  MemberProfile,
  OpportunityEntry,
  RegisteredOrganization,
} from '../types/atlas';

const PLATFORM_MODULES = [
  { index: '01', name: 'Discovery Atlas', target: 'discover' as AtlasPage, desc: 'Real-coordinate WGS84 dot-matrix projection and spatial registry for India.' },
  { index: '02', name: 'Organizations Directory', target: 'organizations' as AtlasPage, desc: 'Structured index for aerospace startups, manufacturers, labs, and academia.' },
  { index: '03', name: 'Live Chat', target: 'chat' as AtlasPage, desc: 'Real-time aerospace microblog and threaded discussions over WebSockets.' },
  { index: '04', name: 'Opportunities Board', target: 'opportunities' as AtlasPage, desc: 'Open roles, research fellowships, institutional grants, and technical tenders.' },
  { index: '05', name: 'Collaboration Hub', target: 'collaborate' as AtlasPage, desc: 'Consortium proposals, joint working groups, and hardware review requests.' },
  { index: '06', name: 'Events & Briefings', target: 'events' as AtlasPage, desc: 'Symposia, technical reviews, launch watch sessions, and ecosystem gatherings.' },
  { index: '07', name: 'Orbital Trajectories', target: 'discover' as AtlasPage, desc: 'Mathematical sun-synchronous orbital arcs overlaid on Indian longitudes.' },
  { index: '08', name: 'Ground Station Grid', target: 'discover' as AtlasPage, desc: 'Latitude and longitude coordinate framework spanning 6°N–37.8°N.' },
  { index: '09', name: 'Research Exchange', target: 'collaborate' as AtlasPage, desc: 'Structured collaboration records bridging universities and flight teams.' },
  { index: '10', name: 'Launch Capabilities', target: 'organizations' as AtlasPage, desc: 'Filterable capability registry across small-lift and propulsion teams.' },
  { index: '11', name: 'Satellite Systems', target: 'organizations' as AtlasPage, desc: 'Bus, payload, optical, and RF subsystem directory.' },
  { index: '12', name: 'Avionics & GNC', target: 'organizations' as AtlasPage, desc: 'Navigation, flight computer, actuator, and embedded software records.' },
  { index: '13', name: 'Manufacturing Supply', target: 'organizations' as AtlasPage, desc: 'Precision machining, composites, and testing facility discovery.' },
  { index: '14', name: 'Talent & Fellowships', target: 'opportunities' as AtlasPage, desc: 'Direct engineering and doctoral openings across aerospace disciplines.' },
  { index: '15', name: 'Consortium Matching', target: 'collaborate' as AtlasPage, desc: 'Team formation requests for national and academic mission proposals.' },
  { index: '16', name: 'Member Identity', target: 'profile' as AtlasPage, desc: 'Local contributor profile managing saved entries and preferences.' },
];

function SectionHeader({
  kicker,
  title,
  description,
  action,
}: {
  kicker: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-10 flex flex-col justify-between gap-6 border-b border-black/[0.08] pb-6 md:flex-row md:items-end dark:border-white/[0.1]">
      <div>
        <p className="mb-2 font-mono text-[11px] tracking-[0.2em] text-[#0B0E14]/55 uppercase dark:text-[#F4F3EF]/55">
          {kicker}
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#0B0E14] sm:text-4xl dark:text-[#F4F3EF]">
          {title}
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#0B0E14]/68 dark:text-[#F4F3EF]/68">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

export function OrganizationsView({
  organizations,
  onNavigate,
}: {
  organizations: RegisteredOrganization[];
  onNavigate: (page: AtlasPage) => void;
}) {
  const [filter, setFilter] = useState('All');
  const categories = ['All', 'Launch Systems', 'Propulsion', 'Satellites', 'Avionics', 'Research', 'Manufacturing', 'Academia'];
  const visible = filter === 'All' ? organizations : organizations.filter((o) => o.category === filter);

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-24 pb-20 sm:px-8">
      <SectionHeader
        kicker="Ecosystem Registry · Verified & Submitted Entries"
        title="Organizations"
        description="Browse registered aerospace companies, research institutions, manufacturers, and academic teams. No fictional listings are displayed."
        action={
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#0B0E14] px-5 text-xs font-medium tracking-[0.08em] text-[#F4F3EF] uppercase hover:bg-[#1a2232] dark:bg-[#F4F3EF] dark:text-[#0B0E14] dark:hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Register on Atlas</span>
          </button>
        }
      />

      <div className="mb-8 flex flex-wrap gap-1.5" role="group" aria-label="Filter organizations by sector">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === cat
                ? 'bg-[#0B0E14] text-[#F4F3EF] dark:bg-[#F4F3EF] dark:text-[#0B0E14]'
                : 'text-[#0B0E14]/65 hover:bg-black/[0.05] dark:text-[#F4F3EF]/65 dark:hover:bg-white/[0.07]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/14 px-6 py-16 text-center dark:border-white/14">
          <p className="font-display text-lg font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
            No organizations registered in this view
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#0B0E14]/62 dark:text-[#F4F3EF]/62">
            Add real organization details and coordinates from the Discovery Atlas map to publish
            them to the live directory.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((org) => (
            <article
              key={org.id}
              className="rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-6 dark:border-white/[0.1] dark:bg-[#0B0F17]"
            >
              <p className="text-xs text-[#0B0E14]/55 dark:text-[#F4F3EF]/55">
                {org.category} · {org.city}, {org.state}
              </p>
              <h2 className="mt-2 font-display text-xl font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                {org.name}
              </h2>
              {org.summary && (
                <p className="mt-2 text-sm leading-relaxed text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
                  {org.summary}
                </p>
              )}
              <p className="mt-4 font-mono text-[11px] tabular-nums text-[#0B0E14]/50 dark:text-[#F4F3EF]/50">
                {org.lat.toFixed(4)}°N, {org.lon.toFixed(4)}°E
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function CommunityView({
  profile,
  onOpenSignIn,
}: {
  profile: MemberProfile | null;
  onOpenSignIn: () => void;
}) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-24 pb-20 sm:px-8">
      <SectionHeader
        kicker="People & Disciplines · Open Aerospace Directory"
        title="Community"
        description="Connect with engineers, researchers, founders, students, and policy specialists building India's aerospace ecosystem."
        action={
          !profile ? (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex h-10 shrink-0 items-center rounded-full bg-[#0B0E14] px-5 text-xs font-medium tracking-[0.08em] text-[#F4F3EF] uppercase hover:bg-[#1a2232] dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
            >
              Join Star Atlas
            </button>
          ) : null
        }
      />

      {profile ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <article className="rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-6 dark:border-white/[0.1] dark:bg-[#0B0F17]">
            <p className="font-mono text-[11px] text-[#1D4ED8] uppercase dark:text-[#60A5FA]">
              Your Profile · Local Session
            </p>
            <h2 className="mt-2 font-display text-xl font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
              {profile.name}
            </h2>
            <p className="mt-1 text-sm text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
              {profile.role} · {profile.organization}
            </p>
            <p className="mt-3 text-xs text-[#0B0E14]/55 dark:text-[#F4F3EF]/55">
              {profile.focusArea} · {profile.location}
            </p>
          </article>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-black/14 px-6 py-16 text-center dark:border-white/14">
          <p className="font-display text-lg font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
            Community directory is awaiting member profiles
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#0B0E14]/62 dark:text-[#F4F3EF]/62">
            No fabricated profiles are displayed. Create your local contributor profile to appear
            here.
          </p>
        </div>
      )}
    </div>
  );
}

export function OpportunitiesView({
  items,
  currentUserId,
  onRequireSignIn,
  onAdd,
  onRemove,
}: {
  items: OpportunityEntry[];
  currentUserId: string | null;
  onRequireSignIn: () => void;
  onAdd: (entry: Omit<OpportunityEntry, 'id' | 'createdAt' | 'ownerId'>) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('All');
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [type, setType] = useState<OpportunityEntry['type']>('Role');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('');
  const [summary, setSummary] = useState('');

  const filtered = filter === 'All' ? items : items.filter((i) => i.type === filter);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequireSignIn();
      return;
    }
    if (!title.trim() || !organization.trim()) return;
    await onAdd({
      title: title.trim(),
      organization: organization.trim(),
      type,
      location: location.trim() || 'India',
      deadline: deadline || 'Open',
      summary: summary.trim(),
    });
    setTitle('');
    setOrganization('');
    setLocation('');
    setDeadline('');
    setSummary('');
    setOpen(false);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-24 pb-20 sm:px-8">
      <SectionHeader
        kicker="Talent, Grants & Tenders"
        title="Opportunities"
        description="Structured roles, research fellowships, institutional grants, and procurement opportunities across aerospace engineering."
        action={
          <button
            type="button"
            onClick={() => (currentUserId ? setOpen((v) => !v) : onRequireSignIn())}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#0B0E14] px-5 text-xs font-medium tracking-[0.08em] text-[#F4F3EF] uppercase hover:bg-[#1a2232] dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Post Opportunity</span>
          </button>
        }
      />

      {open && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 grid grid-cols-1 gap-4 rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-6 md:grid-cols-3 dark:border-white/[0.1] dark:bg-[#0B0F17]"
        >
          <input
            type="text"
            required
            placeholder="Opportunity title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <input
            type="text"
            required
            placeholder="Organization"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as OpportunityEntry['type'])}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          >
            <option>Role</option>
            <option>Fellowship</option>
            <option>Grant</option>
            <option>Tender</option>
            <option>Research</option>
          </select>
          <input
            type="text"
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <input
            type="text"
            placeholder="Brief summary"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <div className="flex justify-end gap-2 md:col-span-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-black/15 px-4 py-2 text-xs font-medium dark:border-white/15"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#0B0E14] px-5 py-2 text-xs font-medium text-[#F4F3EF] uppercase dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
            >
              Save Listing
            </button>
          </div>
        </form>
      )}

      <div className="mb-8 flex flex-wrap gap-1.5">
        {['All', 'Role', 'Fellowship', 'Grant', 'Tender', 'Research'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === t
                ? 'bg-[#0B0E14] text-[#F4F3EF] dark:bg-[#F4F3EF] dark:text-[#0B0E14]'
                : 'text-[#0B0E14]/65 hover:bg-black/[0.05] dark:text-[#F4F3EF]/65 dark:hover:bg-white/[0.07]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/14 px-6 py-16 text-center dark:border-white/14">
          <p className="font-display text-lg font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
            No active opportunities published yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#0B0E14]/62 dark:text-[#F4F3EF]/62">
            Use Post Opportunity above to publish a real opening or tender live to the cloud.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.08] border-y border-black/[0.08] dark:divide-white/[0.08] dark:border-white/[0.08]">
          {filtered.map((item) => (
            <article key={item.id} className="flex flex-col justify-between gap-4 py-5 md:flex-row md:items-center">
              <div>
                <p className="text-xs text-[#0B0E14]/55 dark:text-[#F4F3EF]/55">
                  {item.type} · {item.organization} · {item.location} · Deadline: {item.deadline}
                </p>
                <h2 className="mt-1 font-display text-lg font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                  {item.title}
                </h2>
                {item.summary && (
                  <p className="mt-1 text-sm text-[#0B0E14]/68 dark:text-[#F4F3EF]/68">{item.summary}</p>
                )}
              </div>
              {currentUserId && item.ownerId === currentUserId && (
                <button
                  type="button"
                  onClick={() => void onRemove(item.id)}
                  className="self-start rounded p-2 text-[#0B0E14]/45 hover:bg-rose-500/10 hover:text-rose-600 md:self-auto dark:text-[#F4F3EF]/45"
                  aria-label={`Delete ${item.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function CollaborateView({
  items,
  currentUserId,
  onRequireSignIn,
  onAdd,
  onRemove,
}: {
  items: CollaborationEntry[];
  currentUserId: string | null;
  onRequireSignIn: () => void;
  onAdd: (entry: Omit<CollaborationEntry, 'id' | 'createdAt' | 'ownerId'>) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [initiator, setInitiator] = useState('');
  const [domain, setDomain] = useState('');
  const [format, setFormat] = useState<CollaborationEntry['format']>('Working Group');
  const [summary, setSummary] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequireSignIn();
      return;
    }
    if (!title.trim() || !initiator.trim()) return;
    await onAdd({
      title: title.trim(),
      initiator: initiator.trim(),
      domain: domain.trim() || 'Cross-Domain',
      format,
      summary: summary.trim(),
    });
    setTitle('');
    setInitiator('');
    setDomain('');
    setSummary('');
    setOpen(false);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-24 pb-20 sm:px-8">
      <SectionHeader
        kicker="Consortia & Working Groups"
        title="Collaborate"
        description="Coordinate mission proposals, academic partnerships, hardware design reviews, and open research working groups."
        action={
          <button
            type="button"
            onClick={() => (currentUserId ? setOpen((v) => !v) : onRequireSignIn())}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#0B0E14] px-5 text-xs font-medium tracking-[0.08em] text-[#F4F3EF] uppercase hover:bg-[#1a2232] dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Proposal</span>
          </button>
        }
      />

      {open && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 grid grid-cols-1 gap-4 rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-6 md:grid-cols-2 dark:border-white/[0.1] dark:bg-[#0B0F17]"
        >
          <input
            type="text"
            required
            placeholder="Proposal title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <input
            type="text"
            required
            placeholder="Initiating team or lead"
            value={initiator}
            onChange={(e) => setInitiator(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <input
            type="text"
            placeholder="Technical domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as CollaborationEntry['format'])}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          >
            <option>Working Group</option>
            <option>Mission Proposal</option>
            <option>Joint Research</option>
            <option>Hardware Review</option>
          </select>
          <textarea
            rows={2}
            placeholder="Scope and partner requirements"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm md:col-span-2 dark:border-white/15 dark:bg-[#070A0F]"
          />
          <div className="flex justify-end gap-2 md:col-span-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-black/15 px-4 py-2 text-xs font-medium dark:border-white/15"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#0B0E14] px-5 py-2 text-xs font-medium text-[#F4F3EF] uppercase dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
            >
              Publish Proposal
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/14 px-6 py-16 text-center dark:border-white/14">
          <p className="font-display text-lg font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
            No active collaboration proposals yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#0B0E14]/62 dark:text-[#F4F3EF]/62">
            Start a mission proposal or working group call to coordinate live across teams.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-6 dark:border-white/[0.1] dark:bg-[#0B0F17]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[#0B0E14]/55 dark:text-[#F4F3EF]/55">
                    {item.format} · {item.domain} · {item.initiator}
                  </p>
                  <h2 className="mt-1.5 font-display text-xl font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                    {item.title}
                  </h2>
                </div>
                {currentUserId && item.ownerId === currentUserId && (
                  <button
                    type="button"
                    onClick={() => void onRemove(item.id)}
                    className="rounded p-1.5 text-[#0B0E14]/45 hover:text-rose-600 dark:text-[#F4F3EF]/45"
                    aria-label={`Remove ${item.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              {item.summary && (
                <p className="mt-3 text-sm leading-relaxed text-[#0B0E14]/70 dark:text-[#F4F3EF]/70">
                  {item.summary}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function EventsView({
  items,
  currentUserId,
  onRequireSignIn,
  onAdd,
  onRemove,
}: {
  items: EventEntry[];
  currentUserId: string | null;
  onRequireSignIn: () => void;
  onAdd: (entry: Omit<EventEntry, 'id' | 'createdAt' | 'ownerId'>) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [format, setFormat] = useState<EventEntry['format']>('In-Person');
  const [summary, setSummary] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      onRequireSignIn();
      return;
    }
    if (!title.trim() || !organizer.trim() || !date) return;
    await onAdd({
      title: title.trim(),
      organizer: organizer.trim(),
      date,
      location: location.trim() || 'TBD',
      format,
      summary: summary.trim(),
    });
    setTitle('');
    setOrganizer('');
    setDate('');
    setLocation('');
    setSummary('');
    setOpen(false);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-24 pb-20 sm:px-8">
      <SectionHeader
        kicker="Calendar & Technical Gatherings"
        title="Events"
        description="Conferences, workshops, design reviews, and ecosystem briefings submitted by verified organizers."
        action={
          <button
            type="button"
            onClick={() => (currentUserId ? setOpen((v) => !v) : onRequireSignIn())}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#0B0E14] px-5 text-xs font-medium tracking-[0.08em] text-[#F4F3EF] uppercase hover:bg-[#1a2232] dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Event</span>
          </button>
        }
      />

      {open && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 grid grid-cols-1 gap-4 rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-6 md:grid-cols-3 dark:border-white/[0.1] dark:bg-[#0B0F17]"
        >
          <input
            type="text"
            required
            placeholder="Event title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <input
            type="text"
            required
            placeholder="Organizer"
            value={organizer}
            onChange={(e) => setOrganizer(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <input
            type="text"
            placeholder="Location or link"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as EventEntry['format'])}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          >
            <option>In-Person</option>
            <option>Online</option>
            <option>Hybrid</option>
          </select>
          <input
            type="text"
            placeholder="Brief description"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="rounded-lg border border-black/15 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#070A0F]"
          />
          <div className="flex justify-end gap-2 md:col-span-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-black/15 px-4 py-2 text-xs font-medium dark:border-white/15"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#0B0E14] px-5 py-2 text-xs font-medium text-[#F4F3EF] uppercase dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
            >
              Save Event
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/14 px-6 py-16 text-center dark:border-white/14">
          <p className="font-display text-lg font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
            No events scheduled yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#0B0E14]/62 dark:text-[#F4F3EF]/62">
            Submit an upcoming aerospace gathering or symposium to list it here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.08] border-y border-black/[0.08] dark:divide-white/[0.08] dark:border-white/[0.08]">
          {items.map((item) => (
            <article key={item.id} className="flex flex-col justify-between gap-4 py-5 md:flex-row md:items-center">
              <div>
                <p className="font-mono text-xs tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                  {item.date} · {item.format} · {item.location}
                </p>
                <h2 className="mt-1 font-display text-lg font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                  {item.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#0B0E14]/60 dark:text-[#F4F3EF]/60">
                  Organized by {item.organizer}
                </p>
              </div>
              {currentUserId && item.ownerId === currentUserId && (
                <button
                  type="button"
                  onClick={() => void onRemove(item.id)}
                  className="self-start rounded p-2 text-[#0B0E14]/45 hover:text-rose-600 md:self-auto dark:text-[#F4F3EF]/45"
                  aria-label={`Remove ${item.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function StarNetworkView({ onNavigate }: { onNavigate: (page: AtlasPage) => void }) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-24 pb-20 sm:px-8">
      <SectionHeader
        kicker="Architecture · 16 Connected Ecosystem Modules"
        title="STAR Network"
        description="The modular architecture unifying spatial discovery, organizations, opportunities, collaborations, research exchanges, and contributor identity."
      />

      <div className="grid grid-cols-1 divide-y divide-black/[0.08] border-y border-black/[0.08] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 dark:divide-white/[0.08] dark:border-white/[0.08]">
        {PLATFORM_MODULES.map((mod) => (
          <button
            key={mod.index}
            type="button"
            onClick={() => onNavigate(mod.target)}
            className="group flex flex-col items-start justify-between border-black/[0.08] p-6 text-left transition-colors hover:bg-black/[0.025] sm:border-r sm:border-b dark:border-white/[0.08] dark:hover:bg-white/[0.03]"
          >
            <div>
              <div className="flex w-full items-center justify-between">
                <span className="font-mono text-[11px] tabular-nums text-[#0B0E14]/45 dark:text-[#F4F3EF]/45">
                  {mod.index}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#0B0E14]/35 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1D4ED8] dark:text-[#F4F3EF]/35 dark:group-hover:text-[#60A5FA]" />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                {mod.name}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#0B0E14]/65 dark:text-[#F4F3EF]/65">
                {mod.desc}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProfileView({
  profile,
  onSignOut,
  onOpenSignIn,
}: {
  profile: MemberProfile | null;
  onSignOut: () => void | Promise<void>;
  onOpenSignIn: () => void;
}) {
  if (!profile) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 pt-28 pb-20 text-center sm:px-8">
        <h1 className="font-display text-3xl font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
          No active profile session
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-[#0B0E14]/65 dark:text-[#F4F3EF]/65">
          Sign in to keep your contributor profile active across visits until you sign out.
        </p>
        <button
          type="button"
          onClick={onOpenSignIn}
          className="mt-6 rounded-full bg-[#0B0E14] px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#F4F3EF] uppercase dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-24 pb-20 sm:px-8">
      <SectionHeader
        kicker="Contributor Identity · Stays Signed In Until Sign Out"
        title={profile.name}
        description={`${profile.role} · ${profile.organization}`}
        action={
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex h-10 shrink-0 items-center rounded-full border border-black/18 px-5 text-xs font-medium text-[#0B0E14] hover:border-black/40 dark:border-white/20 dark:text-[#F4F3EF] dark:hover:border-white/40"
          >
            Sign Out
          </button>
        }
      />

      <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-5 dark:border-white/[0.1] dark:bg-[#0B0F17]">
          <dt className="font-mono text-[11px] uppercase text-[#0B0E14]/50 dark:text-[#F4F3EF]/50">
            Email
          </dt>
          <dd className="mt-2 text-sm font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
            {profile.email}
          </dd>
        </div>
        <div className="rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-5 dark:border-white/[0.1] dark:bg-[#0B0F17]">
          <dt className="font-mono text-[11px] uppercase text-[#0B0E14]/50 dark:text-[#F4F3EF]/50">
            Primary Domain
          </dt>
          <dd className="mt-2 text-sm font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
            {profile.focusArea}
          </dd>
        </div>
        <div className="rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-5 dark:border-white/[0.1] dark:bg-[#0B0F17]">
          <dt className="font-mono text-[11px] uppercase text-[#0B0E14]/50 dark:text-[#F4F3EF]/50">
            Location
          </dt>
          <dd className="mt-2 text-sm font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
            {profile.location}
          </dd>
        </div>
        <div className="rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-5 dark:border-white/[0.1] dark:bg-[#0B0F17]">
          <dt className="font-mono text-[11px] uppercase text-[#0B0E14]/50 dark:text-[#F4F3EF]/50">
            Joined
          </dt>
          <dd className="mt-2 font-mono text-sm tabular-nums text-[#0B0E14] dark:text-[#F4F3EF]">
            {profile.joinedAt}
          </dd>
        </div>
      </dl>
    </div>
  );
}
