import {
  DEFAULT_FARMER_PROFILE,
  INITIAL_CROPS,
} from '@/data/mock-data';
import { getMongoDb } from '@/lib/mongodb';
import { mergeChatMessageLists } from '@/lib/utils';
import type {
  ChatMessage,
  Crop,
  DiagnosisReport,
  FarmerProfile,
} from '@/types/krishi';

type WithStringId<T> = T & { _id: string; uid: string; updatedAt?: string; createdAt?: string };

interface UserDoc extends FarmerProfile {
  _id: string;
  uid: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ChatDoc {
  _id: string;
  uid: string;
  cropId: string;
  messages: ChatMessage[];
  updatedAt?: string;
}

export interface UserFarmBundle {
  profile: FarmerProfile;
  crops: Crop[];
  diagnoses: DiagnosisReport[];
  chats: Record<string, ChatMessage[]>;
}

function cleanDoc<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) {
      out[k] = v.map((item) =>
        item && typeof item === 'object' ? cleanDoc(item as Record<string, unknown>) : item
      );
    } else if (v !== null && typeof v === 'object') {
      out[k] = cleanDoc(v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

function stripMongoMeta<T extends { _id?: unknown; uid?: unknown; updatedAt?: unknown }>(
  doc: T
): Omit<T, '_id' | 'uid' | 'updatedAt'> {
  const copy = { ...doc };
  delete copy._id;
  delete copy.uid;
  delete copy.updatedAt;
  return copy;
}

function buildStarterProfile(seed?: {
  name?: string;
  email?: string;
  photoUrl?: string;
}): FarmerProfile {
  const displayName = seed?.name?.trim() || DEFAULT_FARMER_PROFILE.name;
  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'FM';

  return {
    ...DEFAULT_FARMER_PROFILE,
    name: displayName,
    email: seed?.email || DEFAULT_FARMER_PROFILE.email,
    photoUrl: seed?.photoUrl || undefined,
    avatarInitials: initials,
  };
}

export async function getProfileFromMongo(uid: string): Promise<FarmerProfile | null> {
  const db = await getMongoDb();
  const doc = await db.collection<UserDoc>('users').findOne({ _id: uid });
  if (!doc) return null;
  const { _id, uid: _u, createdAt: _c, updatedAt: _up, ...rest } = doc;
  void _id;
  void _u;
  void _c;
  void _up;
  return {
    ...DEFAULT_FARMER_PROFILE,
    ...rest,
    notifications: {
      ...DEFAULT_FARMER_PROFILE.notifications,
      ...(rest.notifications ?? {}),
    },
  };
}

export async function upsertProfileInMongo(
  uid: string,
  patch: Partial<FarmerProfile>
): Promise<FarmerProfile> {
  const db = await getMongoDb();
  const col = db.collection<UserDoc>('users');
  const existing = await col.findOne({ _id: uid });
  const nowIso = new Date().toISOString();

  const merged: FarmerProfile = {
    ...DEFAULT_FARMER_PROFILE,
    ...(existing
      ? (() => {
          const { _id, uid: _u, createdAt: _c, updatedAt: _up, ...rest } = existing;
          void _id;
          void _u;
          void _c;
          void _up;
          return rest;
        })()
      : {}),
    ...patch,
    notifications: {
      ...DEFAULT_FARMER_PROFILE.notifications,
      ...(existing?.notifications ?? {}),
      ...(patch.notifications ?? {}),
    },
  };

  const nameStr = merged.name || DEFAULT_FARMER_PROFILE.name;
  merged.avatarInitials =
    nameStr
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'FK';

  await col.updateOne(
    { _id: uid },
    {
      $set: cleanDoc({
        ...merged,
        uid,
        updatedAt: nowIso,
      }),
      $setOnInsert: {
        createdAt: nowIso,
      },
    },
    { upsert: true }
  );

  return merged;
}

export async function loadOrCreateFarmFromMongo(
  uid: string,
  userMeta?: { name?: string; email?: string; photoUrl?: string }
): Promise<UserFarmBundle> {
  const db = await getMongoDb();
  const usersCol = db.collection<UserDoc>('users');
  const cropsCol = db.collection<WithStringId<Crop>>('crops');
  const diagnosesCol = db.collection<WithStringId<DiagnosisReport>>('diagnoses');
  const chatsCol = db.collection<ChatDoc>('chats');

  const existingUser = await usersCol.findOne({ _id: uid });
  const nowIso = new Date().toISOString();

  if (!existingUser) {
    const starterProfile = buildStarterProfile(userMeta);

    await usersCol.updateOne(
      { _id: uid },
      {
        $set: cleanDoc({
          ...starterProfile,
          uid,
          createdAt: nowIso,
          updatedAt: nowIso,
        }),
      },
      { upsert: true }
    );

    return {
      profile: starterProfile,
      crops: [],
      diagnoses: [],
      chats: {},
    };
  }

  // Sync fresh Google photoUrl/email if missing or updated, while preserving user's saved DB profile & language!
  const profileUpdates: Partial<FarmerProfile> = {};
  if (userMeta?.photoUrl && !existingUser.photoUrl) {
    profileUpdates.photoUrl = userMeta.photoUrl;
  }
  if (userMeta?.email && !existingUser.email) {
    profileUpdates.email = userMeta.email;
  }
  if (Object.keys(profileUpdates).length > 0) {
    await usersCol.updateOne(
      { _id: uid },
      { $set: cleanDoc({ ...profileUpdates, updatedAt: nowIso }) }
    );
  }

  const profile = await getProfileFromMongo(uid);

  const [cropDocs, diagDocs, chatDocs] = await Promise.all([
    cropsCol.find({ uid }).toArray(),
    diagnosesCol.find({ uid }).toArray(),
    chatsCol.find({ uid }).toArray(),
  ]);

  const chats: Record<string, ChatMessage[]> = {};
  for (const chat of chatDocs) {
    chats[chat.cropId] = chat.messages ?? [];
  }

  return {
    profile: profile ?? buildStarterProfile(userMeta),
    crops: cropDocs.map((d) => stripMongoMeta(d) as Crop),
    diagnoses: diagDocs
      .map((d) => stripMongoMeta(d) as DiagnosisReport)
      .filter((d) => !d.id.startsWith('diag-demo-'))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)),
    chats,
  };
}

export async function getCropsFromMongo(uid: string): Promise<Crop[]> {
  const db = await getMongoDb();
  const cropDocs = await db.collection<WithStringId<Crop>>('crops').find({ uid }).toArray();
  return cropDocs.map((d) => stripMongoMeta(d) as Crop);
}

export async function upsertCropInMongo(uid: string, crop: Crop): Promise<void> {
  const db = await getMongoDb();
  await db
    .collection<WithStringId<Crop>>('crops')
    .updateOne(
      { _id: `${uid}__${crop.id}` },
      { $set: cleanDoc({ ...crop, uid, updatedAt: new Date().toISOString() }) },
      { upsert: true }
    );
}

export async function deleteCropInMongo(uid: string, cropId: string): Promise<void> {
  const db = await getMongoDb();
  await db.collection<WithStringId<Crop>>('crops').deleteOne({ _id: `${uid}__${cropId}` });
}

export async function getDiagnosesFromMongo(uid: string): Promise<DiagnosisReport[]> {
  const db = await getMongoDb();
  const docs = await db
    .collection<WithStringId<DiagnosisReport>>('diagnoses')
    .find({ uid })
    .toArray();
  return docs
    .map((d) => stripMongoMeta(d) as DiagnosisReport)
    .filter((d) => !d.id.startsWith('diag-demo-'))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
}

export async function upsertDiagnosisInMongo(uid: string, report: DiagnosisReport): Promise<void> {
  const db = await getMongoDb();
  await db
    .collection<WithStringId<DiagnosisReport>>('diagnoses')
    .updateOne(
      { _id: `${uid}__${report.id}` },
      { $set: cleanDoc({ ...report, uid, updatedAt: new Date().toISOString() }) },
      { upsert: true }
    );
}

export async function deleteDiagnosisInMongo(uid: string, reportId: string): Promise<void> {
  const db = await getMongoDb();
  await db
    .collection<WithStringId<DiagnosisReport>>('diagnoses')
    .deleteOne({ _id: `${uid}__${reportId}` });
}

export async function getChatFromMongo(uid: string, cropId: string): Promise<ChatMessage[]> {
  const db = await getMongoDb();
  const doc = await db.collection<ChatDoc>('chats').findOne({ _id: `${uid}__${cropId}` });
  return Array.isArray(doc?.messages) ? doc.messages : [];
}

export async function mergeChatMessagesInMongo(
  uid: string,
  cropId: string,
  incomingMessages: ChatMessage[]
): Promise<ChatMessage[]> {
  const db = await getMongoDb();
  const col = db.collection<ChatDoc>('chats');
  const docId = `${uid}__${cropId}`;
  const existingDoc = await col.findOne({ _id: docId });
  const existingMessages = Array.isArray(existingDoc?.messages) ? existingDoc.messages : [];
  const merged = mergeChatMessageLists(existingMessages, incomingMessages);

  await col.updateOne(
    { _id: docId },
    { $set: cleanDoc({ uid, cropId, messages: merged, updatedAt: new Date().toISOString() }) },
    { upsert: true }
  );

  return merged;
}

export async function upsertChatInMongo(
  uid: string,
  cropId: string,
  messages: ChatMessage[]
): Promise<void> {
  const db = await getMongoDb();
  await db
    .collection<ChatDoc>('chats')
    .updateOne(
      { _id: `${uid}__${cropId}` },
      { $set: cleanDoc({ uid, cropId, messages, updatedAt: new Date().toISOString() }) },
      { upsert: true }
    );
}

export async function restoreSamplesInMongo(uid: string): Promise<void> {
  const db = await getMongoDb();
  const nowIso = new Date().toISOString();
  await Promise.all(
    INITIAL_CROPS.map((crop) =>
      db
        .collection<WithStringId<Crop>>('crops')
        .updateOne(
          { _id: `${uid}__${crop.id}` },
          { $set: cleanDoc({ ...crop, uid, updatedAt: nowIso }) },
          { upsert: true }
        )
    )
  );
}

export async function resetUserFarmInMongo(
  uid: string,
  profile: FarmerProfile
): Promise<void> {
  const db = await getMongoDb();

  await upsertProfileInMongo(uid, profile);

  await Promise.all([
    db.collection('crops').deleteMany({ uid }),
    db.collection('diagnoses').deleteMany({ uid }),
    db.collection('chats').deleteMany({ uid }),
  ]);
}
