import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CHAT_TOPICS,
  ChatPost,
  ChatTopic,
  CollaborationEntry,
  EventEntry,
  MemberProfile,
  OpportunityEntry,
  OrganizationCategory,
  RegisteredOrganization,
  SignInPayload,
} from '../types/atlas';
import { auth, db, handleFirestoreError, logFirestoreError, OperationType } from './firebase';

export const OFFICIAL_STAR_EMAIL = 'star.594839@gmail.com';

const VALID_ORG_CATEGORIES = new Set<Exclude<OrganizationCategory, 'All'>>([
  'Launch Systems',
  'Propulsion',
  'Satellites',
  'Avionics',
  'Research',
  'Manufacturing',
  'Academia',
]);
const VALID_OPP_TYPES = new Set<OpportunityEntry['type']>([
  'Role',
  'Fellowship',
  'Grant',
  'Tender',
  'Research',
]);
const VALID_COLLAB_FORMATS = new Set<CollaborationEntry['format']>([
  'Working Group',
  'Mission Proposal',
  'Joint Research',
  'Hardware Review',
]);
const VALID_EVENT_FORMATS = new Set<EventEntry['format']>(['In-Person', 'Online', 'Hybrid']);
const VALID_CHAT_TOPICS = new Set<ChatTopic>(CHAT_TOPICS);

function cleanStr(val: string | undefined, maxLen: number): string {
  return (val ?? '').replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function cleanHandle(raw: string, fallback: string): string {
  const cleaned = (raw || fallback)
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 24);
  return cleaned || 'explorer';
}

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string' && value) return value;
  return new Date().toISOString();
}

function sortByCreatedDesc<T extends { createdAt: string }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function requireVerifiedUid(): string {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google to save changes.');
  }
  return user.uid;
}

// ---- User Profiles (private PII: owner-only) ----

export async function loadUserProfile(uid: string): Promise<MemberProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: uid,
      name: String(d.name ?? ''),
      email: String(d.email ?? ''),
      role: String(d.role ?? 'Contributor'),
      organization: String(d.organization ?? 'Independent'),
      focusArea: String(d.focusArea ?? 'Orbital Systems'),
      location: String(d.location ?? 'India'),
      joinedAt: String(d.joinedAt ?? new Date().toISOString().slice(0, 10)),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  payload: SignInPayload
): Promise<{ profile: MemberProfile; isNew: boolean }> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Please sign in with Google to continue.');
  }
  const uid = user.uid;
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);

  try {
    const existingSnap = await getDoc(docRef);
    const exists = existingSnap.exists();
    const existingData = exists ? existingSnap.data() : null;

    const name = cleanStr(payload.name || user.displayName || 'STAR Member', 80);
    const role = cleanStr(payload.role || 'Contributor', 80);
    const organization = cleanStr(payload.organization || 'Independent', 100);
    const focusArea = cleanStr(payload.focusArea || 'Orbital Systems', 80);
    const location = cleanStr(payload.location || 'India', 80);
    const joinedAt =
      typeof existingData?.joinedAt === 'string' && existingData.joinedAt.length >= 8
        ? existingData.joinedAt
        : new Date().toISOString().slice(0, 10);

    if (exists) {
      await setDoc(
        docRef,
        {
          ownerId: uid,
          name,
          email: user.email,
          role,
          organization,
          focusArea,
          location,
          joinedAt,
          createdAt: existingData?.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(docRef, {
        ownerId: uid,
        name,
        email: user.email,
        role,
        organization,
        focusArea,
        location,
        joinedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      isNew: !exists,
      profile: {
        id: uid,
        name,
        email: user.email,
        role,
        organization,
        focusArea,
        location,
        joinedAt,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function logWelcomeEvent(profile: MemberProfile): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  const logRef = doc(collection(db, 'welcomeLogs'));
  const path = `welcomeLogs/${logRef.id}`;
  try {
    await setDoc(logRef, {
      ownerId: user.uid,
      from: OFFICIAL_STAR_EMAIL,
      to: user.email,
      name: cleanStr(profile.name, 80) || 'STAR Member',
      role: cleanStr(profile.role, 80),
      organization: cleanStr(profile.organization, 100),
      focusArea: cleanStr(profile.focusArea, 80),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---- Organizations (Discovery Map + Directory) ----

export function subscribeOrganizations(
  onData: (items: RegisteredOrganization[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'organizations';
  const q = query(
    collection(db, path),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: RegisteredOrganization[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data({ serverTimestamps: 'estimate' });
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          name: String(d.name ?? ''),
          category: (VALID_ORG_CATEGORIES.has(d.category)
            ? d.category
            : 'Research') as RegisteredOrganization['category'],
          city: String(d.city ?? ''),
          state: String(d.state ?? ''),
          lat: Number(d.lat ?? 0),
          lon: Number(d.lon ?? 0),
          website: d.website ? String(d.website) : undefined,
          summary: String(d.summary ?? ''),
          createdAt: tsToIso(d.createdAt),
        };
      });
      onData(sortByCreatedDesc(items));
    },
    (error) => {
      logFirestoreError(error, OperationType.LIST, path);
      if (onError) onError(error);
    }
  );
}

export async function addOrganization(
  org: Omit<RegisteredOrganization, 'id' | 'createdAt' | 'ownerId'>
): Promise<void> {
  const uid = requireVerifiedUid();
  const ref = doc(collection(db, 'organizations'));
  const path = `organizations/${ref.id}`;
  const rawWebsite = cleanStr(org.website, 240);
  const safeWebsite =
    rawWebsite && /^https?:\/\/.+/.test(rawWebsite) ? rawWebsite : '';
  const data: Record<string, unknown> = {
    ownerId: uid,
    visibility: 'public',
    name: cleanStr(org.name, 120),
    category: VALID_ORG_CATEGORIES.has(org.category) ? org.category : 'Research',
    city: cleanStr(org.city, 80),
    state: cleanStr(org.state, 80),
    lat: Math.min(38.5, Math.max(6, Number(org.lat))),
    lon: Math.min(98, Math.max(67, Number(org.lon))),
    summary: cleanStr(org.summary, 500),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (safeWebsite) {
    data.website = safeWebsite;
  }
  try {
    await setDoc(ref, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteOrganization(id: string): Promise<void> {
  requireVerifiedUid();
  const path = `organizations/${id}`;
  try {
    await deleteDoc(doc(db, 'organizations', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Opportunities ----

export function subscribeOpportunities(
  onData: (items: OpportunityEntry[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'opportunities';
  const q = query(
    collection(db, path),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: OpportunityEntry[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data({ serverTimestamps: 'estimate' });
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          title: String(d.title ?? ''),
          organization: String(d.organization ?? ''),
          type: (VALID_OPP_TYPES.has(d.type) ? d.type : 'Role') as OpportunityEntry['type'],
          location: String(d.location ?? 'India'),
          deadline: String(d.deadline ?? 'Open'),
          summary: String(d.summary ?? ''),
          createdAt: tsToIso(d.createdAt),
        };
      });
      onData(sortByCreatedDesc(items));
    },
    (error) => {
      logFirestoreError(error, OperationType.LIST, path);
      if (onError) onError(error);
    }
  );
}

export async function addOpportunity(
  entry: Omit<OpportunityEntry, 'id' | 'createdAt' | 'ownerId'>
): Promise<void> {
  const uid = requireVerifiedUid();
  const ref = doc(collection(db, 'opportunities'));
  const path = `opportunities/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      visibility: 'public',
      title: cleanStr(entry.title, 140),
      organization: cleanStr(entry.organization, 120),
      type: VALID_OPP_TYPES.has(entry.type) ? entry.type : 'Role',
      location: cleanStr(entry.location || 'India', 100),
      deadline: cleanStr(entry.deadline || 'Open', 40),
      summary: cleanStr(entry.summary, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteOpportunity(id: string): Promise<void> {
  requireVerifiedUid();
  const path = `opportunities/${id}`;
  try {
    await deleteDoc(doc(db, 'opportunities', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Collaborations ----

export function subscribeCollaborations(
  onData: (items: CollaborationEntry[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'collaborations';
  const q = query(
    collection(db, path),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: CollaborationEntry[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data({ serverTimestamps: 'estimate' });
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          title: String(d.title ?? ''),
          initiator: String(d.initiator ?? ''),
          domain: String(d.domain ?? 'Cross-Domain'),
          format: (VALID_COLLAB_FORMATS.has(d.format)
            ? d.format
            : 'Working Group') as CollaborationEntry['format'],
          summary: String(d.summary ?? ''),
          createdAt: tsToIso(d.createdAt),
        };
      });
      onData(sortByCreatedDesc(items));
    },
    (error) => {
      logFirestoreError(error, OperationType.LIST, path);
      if (onError) onError(error);
    }
  );
}

export async function addCollaboration(
  entry: Omit<CollaborationEntry, 'id' | 'createdAt' | 'ownerId'>
): Promise<void> {
  const uid = requireVerifiedUid();
  const ref = doc(collection(db, 'collaborations'));
  const path = `collaborations/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      visibility: 'public',
      title: cleanStr(entry.title, 140),
      initiator: cleanStr(entry.initiator, 120),
      domain: cleanStr(entry.domain || 'Cross-Domain', 100),
      format: VALID_COLLAB_FORMATS.has(entry.format) ? entry.format : 'Working Group',
      summary: cleanStr(entry.summary, 800),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCollaboration(id: string): Promise<void> {
  requireVerifiedUid();
  const path = `collaborations/${id}`;
  try {
    await deleteDoc(doc(db, 'collaborations', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Events ----

export function subscribeEvents(
  onData: (items: EventEntry[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'events';
  const q = query(
    collection(db, path),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: EventEntry[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data({ serverTimestamps: 'estimate' });
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          title: String(d.title ?? ''),
          organizer: String(d.organizer ?? ''),
          date: String(d.date ?? ''),
          location: String(d.location ?? 'TBD'),
          format: (VALID_EVENT_FORMATS.has(d.format)
            ? d.format
            : 'In-Person') as EventEntry['format'],
          summary: String(d.summary ?? ''),
          createdAt: tsToIso(d.createdAt),
        };
      });
      onData(sortByCreatedDesc(items));
    },
    (error) => {
      logFirestoreError(error, OperationType.LIST, path);
      if (onError) onError(error);
    }
  );
}

export async function addEvent(
  entry: Omit<EventEntry, 'id' | 'createdAt' | 'ownerId'>
): Promise<void> {
  const uid = requireVerifiedUid();
  const ref = doc(collection(db, 'events'));
  const path = `events/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      visibility: 'public',
      title: cleanStr(entry.title, 140),
      organizer: cleanStr(entry.organizer, 120),
      date: cleanStr(entry.date, 40),
      location: cleanStr(entry.location || 'TBD', 140),
      format: VALID_EVENT_FORMATS.has(entry.format) ? entry.format : 'In-Person',
      summary: cleanStr(entry.summary, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteEvent(id: string): Promise<void> {
  requireVerifiedUid();
  const path = `events/${id}`;
  try {
    await deleteDoc(doc(db, 'events', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Live Chat Posts & Atomic Reactions ----

export interface UserChatReaction {
  liked: boolean;
  reposted: boolean;
}

function mapChatPostDoc(docSnap: QueryDocumentSnapshot<DocumentData>): ChatPost {
  const d = docSnap.data({ serverTimestamps: 'estimate' });
  const ownerId = String(d.ownerId ?? '');
  return {
    id: docSnap.id,
    parentId: typeof d.parentId === 'string' ? d.parentId : null,
    authorId: ownerId,
    ownerId,
    authorName: String(d.authorName ?? 'Member'),
    handle: String(d.handle ?? 'member'),
    topic: (VALID_CHAT_TOPICS.has(d.topic) ? d.topic : 'General') as ChatTopic,
    content: String(d.content ?? ''),
    createdAt: tsToIso(d.createdAt),
    likesCount: Math.max(0, Number(d.likesCount ?? 0)),
    repostsCount: Math.max(0, Number(d.repostsCount ?? 0)),
    likedBy: [],
    repostedBy: [],
  };
}

export async function fetchChatPosts(): Promise<ChatPost[]> {
  const path = 'chatPosts';
  const q = query(
    collection(db, path),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  try {
    const snapshot = await getDocs(q);
    return sortByCreatedDesc(snapshot.docs.map(mapChatPostDoc));
  } catch (error) {
    logFirestoreError(error, OperationType.LIST, path);
    throw error;
  }
}

export function subscribeChatPosts(
  onData: (posts: ChatPost[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'chatPosts';
  const q = query(
    collection(db, path),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(sortByCreatedDesc(snapshot.docs.map(mapChatPostDoc)));
    },
    (error) => {
      logFirestoreError(error, OperationType.LIST, path);
      if (onError) onError(error);
    }
  );
}

export function subscribeUserReactions(
  uid: string,
  onData: (reactions: Record<string, UserChatReaction>) => void
): Unsubscribe {
  const path = `users/${uid}/chatReactions`;
  const q = query(
    collection(db, 'users', uid, 'chatReactions'),
    where('ownerId', '==', uid),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, UserChatReaction> = {};
      snapshot.docs.forEach((docSnap) => {
        const d = docSnap.data();
        map[docSnap.id] = {
          liked: Boolean(d.liked),
          reposted: Boolean(d.reposted),
        };
      });
      onData(map);
    },
    (error) => {
      logFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createChatPost(input: {
  parentId: string | null;
  authorName: string;
  handle: string;
  topic: ChatTopic;
  content: string;
}): Promise<void> {
  const uid = requireVerifiedUid();
  const content = cleanStr(input.content, 280);
  const authorName = cleanStr(input.authorName, 48);
  if (!content || !authorName) return;

  const ref = doc(collection(db, 'chatPosts'));
  const path = `chatPosts/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      visibility: 'public',
      parentId: input.parentId ? input.parentId.slice(0, 128) : null,
      authorName,
      handle: cleanHandle(input.handle, authorName),
      topic: VALID_CHAT_TOPICS.has(input.topic) ? input.topic : 'General',
      content,
      likesCount: 0,
      repostsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChatPost(postId: string): Promise<void> {
  requireVerifiedUid();
  const path = `chatPosts/${postId}`;
  try {
    await deleteDoc(doc(db, 'chatPosts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleChatReaction(
  postId: string,
  field: 'liked' | 'reposted',
  currentCount: number
): Promise<void> {
  const uid = requireVerifiedUid();
  const reactionRef = doc(db, 'users', uid, 'chatReactions', postId);
  const postRef = doc(db, 'chatPosts', postId);
  const path = `users/${uid}/chatReactions/${postId}`;

  try {
    const snap = await getDoc(reactionRef);
    const exists = snap.exists();
    const prevLiked = exists ? Boolean(snap.data().liked) : false;
    const prevReposted = exists ? Boolean(snap.data().reposted) : false;
    const prevVal = field === 'liked' ? prevLiked : prevReposted;
    const nextVal = !prevVal;
    const countField = field === 'liked' ? 'likesCount' : 'repostsCount';
    const nextCount = nextVal ? currentCount + 1 : Math.max(0, currentCount - 1);

    const batch = writeBatch(db);
    if (exists) {
      batch.update(reactionRef, {
        [field]: nextVal,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(reactionRef, {
        ownerId: uid,
        postId,
        liked: field === 'liked' ? true : false,
        reposted: field === 'reposted' ? true : false,
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(postRef, {
      [countField]: nextCount,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
