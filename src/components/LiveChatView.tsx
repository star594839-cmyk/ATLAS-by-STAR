import {
  Heart,
  MessageCircle,
  Repeat2,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  createChatPost,
  deleteChatPost,
  subscribeUserReactions,
  toggleChatReaction,
  UserChatReaction,
} from '../lib/atlasStore';
import {
  CHAT_TOPICS,
  ChatPost,
  ChatTopic,
  MemberProfile,
} from '../types/atlas';
import { StarLogo } from './StarLogo';

interface LiveChatViewProps {
  profile: MemberProfile | null;
  posts: ChatPost[];
  loading: boolean;
  connState: 'connecting' | 'connected' | 'error';
  syncError: string | null;
  onRetry: () => void;
  onOpenSignIn: () => void;
}

const MAX_CHARS = 280;

function formatRelativeTime(iso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 10) return 'now';
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return new Date(iso).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function deriveHandle(profile: MemberProfile): string {
  return (
    profile.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 18) ||
    profile.email
      .split('@')[0]
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 18) ||
    'member'
  );
}

export function LiveChatView({
  profile,
  posts,
  loading,
  connState,
  syncError,
  onRetry,
  onOpenSignIn,
}: LiveChatViewProps) {
  const [reactions, setReactions] = useState<Record<string, UserChatReaction>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const [topicFilter, setTopicFilter] = useState<ChatTopic | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer state
  const [draft, setDraft] = useState('');
  const [composeTopic, setComposeTopic] = useState<ChatTopic>('General');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const uid = profile?.id ?? null;

  // Keep relative timestamps updated
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Subscribe to current user's own like/repost states
  useEffect(() => {
    if (!uid) {
      setReactions({});
      return;
    }
    const unsubscribe = subscribeUserReactions(uid, setReactions);
    return unsubscribe;
  }, [uid]);

  const sendPost = async (content: string, topic: ChatTopic, parentId: string | null) => {
    if (!profile) {
      onOpenSignIn();
      return false;
    }
    const trimmed = content.trim();
    if (!trimmed || trimmed.length > MAX_CHARS) return false;

    setSending(true);
    setErrorMsg(null);
    try {
      await createChatPost({
        parentId,
        authorName: profile.name,
        handle: deriveHandle(profile),
        topic,
        content: trimmed,
      });
      setNowMs(Date.now());
      return true;
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to send post right now. Please try again.'
      );
      return false;
    } finally {
      setSending(false);
    }
  };

  const handleComposeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await sendPost(draft, composeTopic, null);
    if (ok) setDraft('');
  };

  const handleReplySubmit = async (e: React.FormEvent, parentPost: ChatPost) => {
    e.preventDefault();
    const ok = await sendPost(replyDraft, parentPost.topic, parentPost.id);
    if (ok) {
      setReplyDraft('');
      setReplyingTo(null);
    }
  };

  const handleReaction = async (post: ChatPost, field: 'liked' | 'reposted') => {
    if (!profile) {
      onOpenSignIn();
      return;
    }
    setErrorMsg(null);
    try {
      const currentCount = field === 'liked' ? post.likesCount ?? 0 : post.repostsCount ?? 0;
      await toggleChatReaction(post.id, field, currentCount);
    } catch {
      setErrorMsg('Could not update reaction. Please try again.');
    }
  };

  const handleDelete = async (postId: string) => {
    if (!profile) return;
    setErrorMsg(null);
    try {
      await deleteChatPost(postId);
    } catch {
      setErrorMsg('Could not delete post. Please try again.');
    }
  };

  const topLevelPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (post.parentId !== null) return false;
      if (topicFilter !== 'All' && post.topic !== topicFilter) return false;
      if (!q) return true;
      return (
        post.content.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q) ||
        post.handle.toLowerCase().includes(q) ||
        post.topic.toLowerCase().includes(q)
      );
    });
  }, [posts, topicFilter, searchQuery]);

  const repliesByParent = useMemo(() => {
    const map = new Map<string, ChatPost[]>();
    for (const p of posts) {
      if (!p.parentId) continue;
      const list = map.get(p.parentId) ?? [];
      list.push(p);
      map.set(p.parentId, list);
    }
    for (const [key, list] of map.entries()) {
      map.set(
        key,
        [...list].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )
      );
    }
    return map;
  }, [posts]);

  const remaining = MAX_CHARS - draft.length;

  return (
    <div className="mx-auto max-w-[1220px] px-4 pt-22 pb-16 sm:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[210px_minmax(0,1fr)_260px]">
        {/* Left Topic Navigation Rail */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-6">
            <div>
              <p className="mb-3 font-mono text-[10px] tracking-[0.2em] text-[#0B0E14]/50 uppercase dark:text-[#F4F3EF]/50">
                Channels
              </p>
              <div className="flex flex-col gap-0.5">
                {(['All', ...CHAT_TOPICS] as const).map((topic) => {
                  const active = topicFilter === topic;
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setTopicFilter(topic)}
                      className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-[#001C55] text-[#F4F3EF] dark:bg-[#F4F3EF] dark:text-[#0B0E14]'
                          : 'text-[#0B0E14]/70 hover:bg-black/[0.04] hover:text-[#0B0E14] dark:text-[#F4F3EF]/70 dark:hover:bg-white/[0.06] dark:hover:text-white'
                      }`}
                    >
                      <span>{topic === 'All' ? 'All Updates' : topic}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Center Twitter/X-Style Live Stream */}
        <section
          aria-label="Real-time aerospace chat stream"
          className="min-w-0 overflow-hidden rounded-xl border border-black/[0.08] bg-[#FAF9F6] dark:border-white/[0.1] dark:bg-[#0B0F17]"
        >
          {/* Stream Header */}
          <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] bg-[#FAF9F6]/92 px-5 py-4 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0B0F17]/92">
            <div className="flex items-center gap-3">
              <div>
                <h1 className="font-display text-lg font-semibold leading-tight text-[#0B0E14] dark:text-[#F4F3EF]">
                  Live Chat
                </h1>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-none text-[#0B0E14]/55 dark:text-[#F4F3EF]/55">
                  <span className="font-logo text-[11px] leading-none tracking-[0.05em] text-[#001C55] dark:text-[#60A5FA]">
                    ATLAS
                  </span>
                  <span className="leading-none">by</span>
                  <StarLogo className="h-[13px] w-auto" />
                  <span className="mx-0.5 leading-none" aria-hidden="true">
                    ·
                  </span>
                  <span className="leading-none">Cloud synced</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-[11px] text-[#0B0E14]/65 dark:text-[#F4F3EF]/65">
              <span
                className={`h-2 w-2 rounded-full ${
                  connState === 'connected'
                    ? 'bg-emerald-600 dark:bg-emerald-400'
                    : connState === 'error'
                    ? 'bg-rose-500'
                    : 'bg-amber-500'
                }`}
                aria-hidden="true"
              />
              <span>
                {connState === 'connected'
                  ? 'Live'
                  : connState === 'connecting'
                  ? 'Connecting…'
                  : 'Offline'}
              </span>
              {connState === 'error' && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="ml-1 rounded-full border border-black/15 px-2 py-0.5 text-[10px] font-medium text-[#001C55] hover:bg-black/5 dark:border-white/20 dark:text-[#60A5FA]"
                >
                  Retry
                </button>
              )}
            </div>
          </div>

          {/* Mobile topic strip & Search */}
          <div className="border-b border-black/[0.06] px-4 py-3 dark:border-white/[0.08]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#0B0E14]/40 dark:text-[#F4F3EF]/40" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts, people, or topics"
                className="w-full rounded-full border border-black/10 bg-white py-1.5 pr-4 pl-9 text-sm text-[#0B0E14] placeholder:text-[#0B0E14]/40 focus:border-[#001C55] focus:outline-none dark:border-white/12 dark:bg-[#070A0F] dark:text-[#F4F3EF] dark:placeholder:text-[#F4F3EF]/40"
              />
            </div>

            <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
              {(['All', ...CHAT_TOPICS] as const).map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setTopicFilter(topic)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    topicFilter === topic
                      ? 'bg-[#001C55] text-[#F4F3EF] dark:bg-[#F4F3EF] dark:text-[#0B0E14]'
                      : 'bg-black/[0.04] text-[#0B0E14]/70 dark:bg-white/[0.06] dark:text-[#F4F3EF]/70'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {/* Post Composer */}
          <form
            onSubmit={handleComposeSubmit}
            className="border-b border-black/[0.08] px-5 py-4 dark:border-white/[0.08]"
          >
            <div className="flex gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#001C55] font-display text-xs font-semibold text-[#F4F3EF] dark:bg-[#F4F3EF] dark:text-[#0B0E14]">
                {getInitials(profile?.name || '')}
              </div>

              <div className="min-w-0 flex-1">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value.slice(0, MAX_CHARS))}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault();
                      void handleComposeSubmit(e);
                    }
                  }}
                  rows={3}
                  placeholder={
                    profile
                      ? 'Share an aerospace update, launch note, or question…'
                      : 'Sign in with Google to post to Live Chat…'
                  }
                  className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-[#0B0E14] placeholder:text-[#0B0E14]/42 focus:outline-none dark:text-[#F4F3EF] dark:placeholder:text-[#F4F3EF]/42"
                />

                {(errorMsg || syncError) && (
                  <p className="mb-2 text-xs text-rose-700 dark:text-rose-400">
                    {errorMsg || syncError}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-3 dark:border-white/[0.07]">
                  <select
                    value={composeTopic}
                    onChange={(e) => setComposeTopic(e.target.value as ChatTopic)}
                    aria-label="Post topic"
                    className="rounded-md border border-black/10 bg-white px-2.5 py-1 text-xs font-medium text-[#0B0E14]/80 focus:border-[#001C55] focus:outline-none dark:border-white/12 dark:bg-[#070A0F] dark:text-[#F4F3EF]/85"
                  >
                    {CHAT_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        remaining < 30
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-[#0B0E14]/45 dark:text-[#F4F3EF]/45'
                      }`}
                    >
                      {remaining}
                    </span>

                    <button
                      type={profile ? 'submit' : 'button'}
                      onClick={!profile ? onOpenSignIn : undefined}
                      disabled={Boolean(profile) && (!draft.trim() || sending)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#001C55] px-5 text-xs font-medium text-[#F4F3EF] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{profile ? (sending ? 'Posting…' : 'Post') : 'Sign In'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>

          {/* Feed Stream */}
          <div className="divide-y divide-black/[0.07] dark:divide-white/[0.08]">
            {loading ? (
              <div className="px-5 py-14 text-center text-sm text-[#0B0E14]/55 dark:text-[#F4F3EF]/55">
                Loading live stream…
              </div>
            ) : topLevelPosts.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="font-display text-base font-medium text-[#0B0E14] dark:text-[#F4F3EF]">
                  No posts yet
                </p>
                <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#0B0E14]/60 dark:text-[#F4F3EF]/60">
                  Start the first real-time conversation on ATLAS by STAR. Every post is stored in
                  the cloud and synced live.
                </p>
              </div>
            ) : (
              topLevelPosts.map((post) => {
                const replies = repliesByParent.get(post.id) ?? [];
                const reaction = reactions[post.id];
                const liked = Boolean(reaction?.liked);
                const reposted = Boolean(reaction?.reposted);
                const isOwner = Boolean(uid && post.ownerId === uid);

                return (
                  <article key={post.id} className="px-5 py-4">
                    <div className="flex gap-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.08] font-display text-[11px] font-semibold text-[#0B0E14] dark:bg-white/[0.12] dark:text-[#F4F3EF]">
                        {getInitials(post.authorName)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[13px]">
                          <span className="font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                            {post.authorName}
                          </span>
                          <span className="font-mono text-xs text-[#0B0E14]/50 dark:text-[#F4F3EF]/50">
                            @{post.handle}
                          </span>
                          <span className="text-[#0B0E14]/35 dark:text-[#F4F3EF]/35" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-xs tabular-nums text-[#0B0E14]/50 dark:text-[#F4F3EF]/50">
                            {formatRelativeTime(post.createdAt, nowMs)}
                          </span>
                          <span className="text-[#0B0E14]/35 dark:text-[#F4F3EF]/35" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs font-medium text-[#001C55] dark:text-[#60A5FA]">
                            {post.topic}
                          </span>
                        </div>

                        <p className="mt-1.5 whitespace-pre-wrap break-words text-[14.5px] leading-relaxed text-[#0B0E14]/90 dark:text-[#F4F3EF]/90">
                          {post.content}
                        </p>

                        {/* Action Bar */}
                        <div className="mt-3 flex items-center gap-6 text-xs text-[#0B0E14]/55 dark:text-[#F4F3EF]/55">
                          <button
                            type="button"
                            onClick={() => {
                              if (!profile) {
                                onOpenSignIn();
                                return;
                              }
                              setReplyingTo((prev) => (prev === post.id ? null : post.id));
                              setReplyDraft('');
                            }}
                            className="inline-flex items-center gap-1.5 transition-colors hover:text-[#001C55] dark:hover:text-[#60A5FA]"
                            aria-label="Reply to post"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span className="font-mono tabular-nums">{replies.length}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleReaction(post, 'reposted')}
                            className={`inline-flex items-center gap-1.5 transition-colors ${
                              reposted
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'hover:text-emerald-700 dark:hover:text-emerald-400'
                            }`}
                            aria-label={reposted ? 'Undo repost' : 'Repost'}
                          >
                            <Repeat2 className="h-3.5 w-3.5" />
                            <span className="font-mono tabular-nums">{post.repostsCount ?? 0}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleReaction(post, 'liked')}
                            className={`inline-flex items-center gap-1.5 transition-colors ${
                              liked
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'hover:text-rose-600 dark:hover:text-rose-400'
                            }`}
                            aria-label={liked ? 'Unlike post' : 'Like post'}
                          >
                            <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
                            <span className="font-mono tabular-nums">{post.likesCount ?? 0}</span>
                          </button>

                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => void handleDelete(post.id)}
                              className="ml-auto inline-flex items-center gap-1 transition-colors hover:text-rose-600 dark:hover:text-rose-400"
                              aria-label="Delete post"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Threaded Replies */}
                        {replies.length > 0 && (
                          <div className="mt-4 space-y-3 border-t border-black/[0.06] pt-3 dark:border-white/[0.07]">
                            {replies.map((reply) => {
                              const replyLiked = Boolean(reactions[reply.id]?.liked);
                              const replyOwner = Boolean(uid && reply.ownerId === uid);
                              return (
                                <div key={reply.id} className="flex gap-2.5 pl-2">
                                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/[0.06] font-display text-[10px] font-semibold text-[#0B0E14] dark:bg-white/[0.1] dark:text-[#F4F3EF]">
                                    {getInitials(reply.authorName)}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-baseline gap-1.5 text-xs">
                                      <span className="font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                                        {reply.authorName}
                                      </span>
                                      <span className="font-mono text-[11px] text-[#0B0E14]/50 dark:text-[#F4F3EF]/50">
                                        @{reply.handle} · {formatRelativeTime(reply.createdAt, nowMs)}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-[#0B0E14]/86 dark:text-[#F4F3EF]/86">
                                      {reply.content}
                                    </p>
                                    <div className="mt-1.5 flex items-center gap-4 text-[11px] text-[#0B0E14]/50 dark:text-[#F4F3EF]/50">
                                      <button
                                        type="button"
                                        onClick={() => void handleReaction(reply, 'liked')}
                                        className={`inline-flex items-center gap-1 ${
                                          replyLiked
                                            ? 'text-rose-600 dark:text-rose-400'
                                            : 'hover:text-rose-600'
                                        }`}
                                      >
                                        <Heart
                                          className={`h-3 w-3 ${replyLiked ? 'fill-current' : ''}`}
                                        />
                                        <span className="font-mono tabular-nums">
                                          {reply.likesCount ?? 0}
                                        </span>
                                      </button>
                                      {replyOwner && (
                                        <button
                                          type="button"
                                          onClick={() => void handleDelete(reply.id)}
                                          className="hover:text-rose-600"
                                          aria-label="Delete reply"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Inline Reply Composer */}
                        {replyingTo === post.id && (
                          <form
                            onSubmit={(e) => void handleReplySubmit(e, post)}
                            className="mt-3 flex gap-2"
                          >
                            <input
                              type="text"
                              autoFocus
                              maxLength={MAX_CHARS}
                              value={replyDraft}
                              onChange={(e) => setReplyDraft(e.target.value)}
                              placeholder={`Reply to @${post.handle}…`}
                              className="flex-1 rounded-full border border-black/14 bg-white px-3.5 py-1.5 text-xs text-[#0B0E14] focus:border-[#001C55] focus:outline-none dark:border-white/15 dark:bg-[#070A0F] dark:text-[#F4F3EF]"
                            />
                            <button
                              type="submit"
                              disabled={!replyDraft.trim() || sending}
                              className="rounded-full bg-[#001C55] px-4 py-1.5 text-xs font-medium text-[#F4F3EF] disabled:opacity-40 dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
                            >
                              Reply
                            </button>
                          </form>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Right Identity & Shortcuts Rail */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-5 dark:border-white/[0.1] dark:bg-[#0B0F17]">
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#0B0E14]/50 uppercase dark:text-[#F4F3EF]/50">
                Your Identity
              </p>
              {profile ? (
                <div className="mt-3">
                  <p className="font-display text-base font-semibold text-[#0B0E14] dark:text-[#F4F3EF]">
                    {profile.name}
                  </p>
                  <p className="font-mono text-xs text-[#0B0E14]/55 dark:text-[#F4F3EF]/55">
                    @{deriveHandle(profile)}
                  </p>
                  <p className="mt-2 text-xs text-[#0B0E14]/60 dark:text-[#F4F3EF]/60">
                    {profile.role} · {profile.organization}
                  </p>
                </div>
              ) : (
                <div className="mt-3">
                  <p className="text-xs leading-relaxed text-[#0B0E14]/65 dark:text-[#F4F3EF]/65">
                    Sign in with Google to post, reply, like, and repost in the live cloud feed.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenSignIn}
                    className="mt-3 rounded-full border border-black/15 px-4 py-1.5 text-xs font-medium text-[#0B0E14] hover:border-black/35 dark:border-white/18 dark:text-[#F4F3EF]"
                  >
                    Sign In
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-black/[0.08] bg-[#FAF9F6] p-5 text-xs leading-relaxed text-[#0B0E14]/62 dark:border-white/[0.1] dark:bg-[#0B0F17] dark:text-[#F4F3EF]/62">
              <p className="font-medium text-[#0B0E14] dark:text-[#F4F3EF]">Live cloud sync</p>
              <p className="mt-1.5">
                Posts, replies, likes, and reposts are stored permanently in the cloud and update
                instantly across all open browsers and devices. Press{' '}
                <kbd className="rounded border border-black/15 px-1 py-0.5 font-mono text-[10px] dark:border-white/15">
                  ⌘/Ctrl + Enter
                </kbd>{' '}
                to post.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
