import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ChatTopic =
  | 'General'
  | 'Launch'
  | 'Propulsion'
  | 'Satellites'
  | 'Avionics'
  | 'Policy'
  | 'Opportunities';

interface ChatPost {
  id: string;
  parentId: string | null;
  authorId: string;
  authorName: string;
  handle: string;
  topic: ChatTopic;
  content: string;
  createdAt: string;
  likedBy: string[];
  repostedBy: string[];
}

const VALID_TOPICS = new Set<ChatTopic>([
  'General',
  'Launch',
  'Propulsion',
  'Satellites',
  'Avionics',
  'Policy',
  'Opportunities',
]);

interface MemberProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  organization: string;
  focusArea: string;
  location: string;
  joinedAt: string;
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: string;
  lastSeenAt: string;
}

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'atlas-chat.json');
const USERS_PATH = path.join(DATA_DIR, 'atlas-users.json');
const SESSIONS_PATH = path.join(DATA_DIR, 'atlas-sessions.json');
const MAX_POSTS = 400;
const SESSION_COOKIE_NAME = 'atlas_session';
// 10 years — login stays active until the user explicitly signs out
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 365 * 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function loadJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function saveJsonAtomic<T>(filePath: string, data: T): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    console.error('Failed to persist store:', path.basename(filePath), err);
  }
}

function loadPosts(): ChatPost[] {
  return loadJsonArray<ChatPost>(STORE_PATH);
}

function savePosts(posts: ChatPost[]): void {
  saveJsonAtomic(STORE_PATH, posts.slice(0, MAX_POSTS));
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function buildCookieAttributes(maxAgeSec: number, expired = false): string {
  const parts = [
    `Path=/`,
    `Max-Age=${maxAgeSec}`,
    `HttpOnly`,
    `SameSite=None`,
    `Secure`,
    `Partitioned`,
  ];
  if (expired) {
    parts.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
  }
  return parts.join('; ');
}

function setSessionCookie(res: express.Response, token: string): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; ${buildCookieAttributes(SESSION_MAX_AGE_SEC)}`
  );
}

function clearSessionCookie(res: express.Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; ${buildCookieAttributes(0, true)}`
  );
}

function isTrustedRequest(req: express.Request): boolean {
  if (req.get('x-requested-with') !== 'ATLAS') return false;
  const origin = req.get('origin');
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = (req.get('x-forwarded-host') || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const hostHeader = (req.get('host') || '').trim().toLowerCase();
    return originHost === forwardedHost || originHost === hostHeader;
  } catch {
    return false;
  }
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function sanitizeHandle(value: unknown, fallbackName: string): string {
  const raw = typeof value === 'string' && value.trim() ? value : fallbackName;
  const cleaned = raw
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 24);
  return cleaned || 'explorer';
}

function createValidatedPost(payload: Record<string, unknown>): ChatPost | null {
  const content = sanitizeText(payload.content, 280);
  const authorId = sanitizeText(payload.authorId, 80);
  const authorName = sanitizeText(payload.authorName, 48);
  if (!content || !authorId || !authorName) return null;

  const topicCandidate = sanitizeText(payload.topic, 32) as ChatTopic;
  const topic: ChatTopic = VALID_TOPICS.has(topicCandidate) ? topicCandidate : 'General';
  const parentId =
    typeof payload.parentId === 'string' && payload.parentId.trim()
      ? payload.parentId.trim().slice(0, 80)
      : null;

  const rawId = sanitizeText(payload.id, 80);
  const id = rawId || `post_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    parentId,
    authorId,
    authorName,
    handle: sanitizeHandle(payload.handle, authorName),
    topic,
    content,
    createdAt: new Date().toISOString(),
    likedBy: [],
    repostedBy: [],
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/chat' });

  let posts: ChatPost[] = loadPosts();
  let users: MemberProfile[] = loadJsonArray<MemberProfile>(USERS_PATH);
  let sessions: StoredSession[] = loadJsonArray<StoredSession>(SESSIONS_PATH);

  const findSessionAndUser = (req: express.Request): { session: StoredSession; user: MemberProfile; hasCookie: boolean } | null => {
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies[SESSION_COOKIE_NAME];
    if (!rawToken || rawToken.length < 32) {
      return null;
    }
    const tokenHash = hashToken(rawToken);
    const session = sessions.find((s) => {
      if (s.tokenHash.length !== tokenHash.length) return false;
      return crypto.timingSafeEqual(Buffer.from(s.tokenHash), Buffer.from(tokenHash));
    });
    if (!session) return null;
    const user = users.find((u) => u.id === session.userId);
    if (!user) return null;
    return { session, user, hasCookie: true };
  };

  const broadcast = (message: Record<string, unknown>) => {
    const serialized = JSON.stringify(message);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  };

  const broadcastPresence = () => {
    let openCount = 0;
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) openCount += 1;
    }
    broadcast({ type: 'presence', onlineCount: openCount });
  };

  const addPost = (post: ChatPost): boolean => {
    if (posts.some((existing) => existing.id === post.id)) {
      return false; // Idempotent guard against duplicate delivery
    }
    posts = [post, ...posts].slice(0, MAX_POSTS);
    savePosts(posts);
    broadcast({ type: 'post:created', post });
    return true;
  };

  const toggleArrayMember = (
    postId: string,
    actorId: string,
    field: 'likedBy' | 'repostedBy'
  ): ChatPost | null => {
    const index = posts.findIndex((p) => p.id === postId);
    if (index === -1) return null;
    const current = posts[index];
    const has = current[field].includes(actorId);
    const updatedList = has
      ? current[field].filter((id) => id !== actorId)
      : [...current[field], actorId];
    const updated: ChatPost = { ...current, [field]: updatedList };
    posts[index] = updated;
    savePosts(posts);
    broadcast({ type: 'post:updated', post: updated });
    return updated;
  };

  const deletePost = (postId: string, actorId: string): boolean => {
    const target = posts.find((p) => p.id === postId);
    if (!target || target.authorId !== actorId) return false;
    posts = posts.filter((p) => p.id !== postId && p.parentId !== postId);
    savePosts(posts);
    broadcast({ type: 'post:deleted', id: postId });
    return true;
  };

  wss.on('connection', (ws) => {
    ws.send(
      JSON.stringify({
        type: 'init',
        posts,
        onlineCount: wss.clients.size,
      })
    );
    broadcastPresence();

    ws.on('message', (raw) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const eventType = data.type;
      if (eventType === 'post:create') {
        const post = createValidatedPost(data);
        if (post) addPost(post);
      } else if (eventType === 'post:like') {
        const id = sanitizeText(data.id, 80);
        const actorId = sanitizeText(data.actorId, 80);
        if (id && actorId) toggleArrayMember(id, actorId, 'likedBy');
      } else if (eventType === 'post:repost') {
        const id = sanitizeText(data.id, 80);
        const actorId = sanitizeText(data.actorId, 80);
        if (id && actorId) toggleArrayMember(id, actorId, 'repostedBy');
      } else if (eventType === 'post:delete') {
        const id = sanitizeText(data.id, 80);
        const actorId = sanitizeText(data.actorId, 80);
        if (id && actorId) deletePost(id, actorId);
      } else if (eventType === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }));
      }
    });

    ws.on('close', () => {
      broadcastPresence();
    });
  });

  // REST endpoints as resilient fallback and initial sync helper
  app.get('/api/chat/posts', (_req, res) => {
    res.json({ posts, onlineCount: wss.clients.size });
  });

  app.post('/api/chat/posts', (req, res) => {
    const post = createValidatedPost((req.body ?? {}) as Record<string, unknown>);
    if (!post) {
      res.status(400).json({ error: 'Valid authorId, authorName, and content (1-280 chars) are required.' });
      return;
    }
    addPost(post);
    res.status(201).json({ post });
  });

  // Welcome message & official mail notification endpoint (uses star.594839@gmail.com)
  const OFFICIAL_FROM_EMAIL = process.env.WELCOME_FROM_EMAIL || 'star.594839@gmail.com';
  const WELCOME_LOG_PATH = path.join(DATA_DIR, 'welcome-log.json');

  const recordWelcomeEvent = (entry: {
    name: string;
    email: string;
    role: string;
    organization: string;
    focusArea: string;
  }) => {
    const record = {
      id: `welcome_${Date.now()}`,
      from: OFFICIAL_FROM_EMAIL,
      to: entry.email,
      name: entry.name,
      role: entry.role,
      organization: entry.organization,
      focusArea: entry.focusArea,
      createdAt: new Date().toISOString(),
    };
    const existing = loadJsonArray<Record<string, unknown>>(WELCOME_LOG_PATH);
    saveJsonAtomic(WELCOME_LOG_PATH, [record, ...existing].slice(0, 200));
  };

  // Persistent authentication endpoints (stay signed in until explicit logout)
  app.get('/api/auth/me', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const cookies = parseCookies(req.headers.cookie);
    const found = findSessionAndUser(req);
    if (!found) {
      if (cookies[SESSION_COOKIE_NAME]) {
        clearSessionCookie(res);
      }
      res.status(401).json({ profile: null });
      return;
    }

    const nowMs = Date.now();
    const lastSeenMs = Date.parse(found.session.lastSeenAt || '') || 0;
    if (nowMs - lastSeenMs > 60 * 60 * 1000) {
      found.session.lastSeenAt = new Date(nowMs).toISOString();
      saveJsonAtomic(SESSIONS_PATH, sessions);
    }

    res.status(200).json({ profile: found.user });
  });

  app.post('/api/auth/login', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!isTrustedRequest(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = sanitizeText(body.name, 80);
    const rawEmail = sanitizeText(body.email, 160).toLowerCase();
    const role = sanitizeText(body.role, 80) || 'Contributor';
    const organization = sanitizeText(body.organization, 100) || 'Independent';
    const focusArea = sanitizeText(body.focusArea, 80) || 'Orbital Systems';
    const location = sanitizeText(body.location, 80) || 'India';

    if (!name || !rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      res.status(400).json({ error: 'Enter your name and a valid email address to continue.' });
      return;
    }

    const existingIdx = users.findIndex((u) => u.email.toLowerCase() === rawEmail);
    let profile: MemberProfile;
    if (existingIdx !== -1) {
      const prev = users[existingIdx];
      profile = {
        ...prev,
        name,
        email: rawEmail,
        role,
        organization,
        focusArea,
        location,
      };
      users[existingIdx] = profile;
    } else {
      profile = {
        id: `member_${crypto.randomBytes(8).toString('hex')}`,
        name,
        email: rawEmail,
        role,
        organization,
        focusArea,
        location,
        joinedAt: new Date().toISOString().slice(0, 10),
      };
      users = [profile, ...users];
    }
    saveJsonAtomic(USERS_PATH, users);

    // Replace any previous session cookie held by this browser
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
      const prevHash = hashToken(cookies[SESSION_COOKIE_NAME]);
      sessions = sessions.filter((s) => s.tokenHash !== prevHash);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const nowIso = new Date().toISOString();
    sessions = [
      {
        tokenHash: hashToken(rawToken),
        userId: profile.id,
        createdAt: nowIso,
        lastSeenAt: nowIso,
      },
      ...sessions,
    ];
    saveJsonAtomic(SESSIONS_PATH, sessions);
    setSessionCookie(res, rawToken);

    recordWelcomeEvent({
      name: profile.name,
      email: profile.email,
      role: profile.role,
      organization: profile.organization,
      focusArea: profile.focusArea,
    });

    res.status(200).json({
      profile,
      welcome: {
        delivered: false,
        mode: 'popup',
        from: OFFICIAL_FROM_EMAIL,
        to: profile.email,
        logged: true,
      },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!isTrustedRequest(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }

    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies[SESSION_COOKIE_NAME];
    if (rawToken) {
      const tokenHash = hashToken(rawToken);
      const nextSessions = sessions.filter((s) => s.tokenHash !== tokenHash);
      if (nextSessions.length !== sessions.length) {
        sessions = nextSessions;
        saveJsonAtomic(SESSIONS_PATH, sessions);
      }
    }

    clearSessionCookie(res);
    res.status(200).json({ ok: true });
  });

  app.post('/api/welcome-email', (req, res) => {
    if (!isTrustedRequest(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = sanitizeText(body.name, 80);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const role = sanitizeText(body.role, 80);
    const organization = sanitizeText(body.organization, 100);
    const focusArea = sanitizeText(body.focusArea, 80);

    if (!name || !email || !EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Valid name and email are required.' });
      return;
    }

    recordWelcomeEvent({ name, email, role, organization, focusArea });

    // Honest status: SMTP mail transport is not preconfigured on this runtime;
    // the client surfaces the personalized Welcome Popup with official sender star.594839@gmail.com.
    res.status(200).json({
      delivered: false,
      mode: 'popup',
      from: OFFICIAL_FROM_EMAIL,
      to: email,
      logged: true,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`ATLAS by STAR server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
