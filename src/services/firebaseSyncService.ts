import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  onSnapshot,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import type { User } from 'firebase/auth';
import {
  db,
  storage,
  OperationType,
  handleFirestoreError,
  sanitizeFirestoreId,
  getRuntimePlatform,
  isBootstrappedAdminEmail,
  trackAnalyticsEvent,
} from './firebase';
import type { Question, QuestionPaper, SchoolProfile } from '../types/questionPaper';

export interface AppGlobalConfig {
  bannerEnabled: boolean;
  interstitialEnabled: boolean;
  rewardedEnabled: boolean;
  announcementBn?: string;
  announcementEn?: string;
  minAndroidVersion?: string;
  updatedBy: string;
}

const VALID_QUESTION_TYPES = new Set([
  'mcq',
  'very_short',
  'short',
  'long',
  'true_false',
  'fill_blank',
]);

const VALID_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);

// Safely strip raw base64 data URLs before writing to Firestore (1MB doc limit)
function safeCloudUrl(val?: string, maxLen = 1000): string | undefined {
  if (!val || typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed || trimmed.startsWith('data:')) return undefined;
  return trimmed.slice(0, maxLen);
}

// Convert Firestore Timestamp or millis to number
function toMillis(ts: unknown): number {
  if (typeof ts === 'number') return ts;
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

// Strip undefined properties recursively so Firestore setDoc/updateDoc never rejects undefined values
function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (obj && typeof obj === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v !== undefined) {
        clean[k] = stripUndefined(v);
      }
    }
    return clean as T;
  }
  return obj;
}

/**
 * Ensures /users/{uid} and /users/{uid}/private/school_profile exist cleanly
 * and checks whether the user holds Admin RBAC privileges.
 */
export async function ensureUserDocuments(
  user: User,
  language: 'bn' | 'en',
  localProfile: SchoolProfile
): Promise<{ isAdmin: boolean }> {
  if (!user.emailVerified) {
    return { isAdmin: false };
  }

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const platform = getRuntimePlatform();

  try {
    const userSnap = await getDoc(userRef);
    const displayName = (user.displayName || localProfile.teacherName || 'Teacher').slice(0, 120);
    const photoURL = safeCloudUrl(user.photoURL || undefined, 500);

    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        ...(photoURL ? { photoURL } : {}),
        role: 'teacher',
        language,
        platform,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        ...(photoURL ? { photoURL } : {}),
        language,
        platform,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // Ensure isolated private profile document exists
  const privatePath = `users/${user.uid}/private/school_profile`;
  const privateRef = doc(db, 'users', user.uid, 'private', 'school_profile');
  try {
    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists()) {
      await setDoc(privateRef, buildPrivateProfilePayload(user.uid, user.email || '', localProfile, true));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  // Determine Admin RBAC status from trusted backend registry + bootstrapped admin
  let isAdmin = isBootstrappedAdminEmail(user.email);
  if (!isAdmin) {
    const adminPath = `admins/${user.uid}`;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      isAdmin = adminSnap.exists();
    } catch {
      isAdmin = false;
    }
  }

  return { isAdmin };
}

function buildPrivateProfilePayload(
  uid: string,
  email: string,
  profile: SchoolProfile,
  isCreate: boolean,
  fcmToken?: string
): Record<string, unknown> {
  const logoUrl = safeCloudUrl(profile.logoBase64, 1000);
  const payload: Record<string, unknown> = {
    ownerId: uid,
    email: String(email || '').slice(0, 254),
    schoolName: String(profile.schoolName || '').slice(0, 180),
    subHeading: String(profile.subHeading || '').slice(0, 200),
    address: String(profile.address || '').slice(0, 250),
    phone: String(profile.phone || '').slice(0, 40),
    teacherName: String(profile.teacherName || '').slice(0, 120),
    headerFormat: String(profile.headerFormat || 'header_1_floral').slice(0, 60),
    bannerColorMode: profile.bannerColorMode === 'color' ? 'color' : 'bw',
    updatedAt: serverTimestamp(),
  };
  if (logoUrl) payload.logoUrl = logoUrl;
  if (fcmToken) payload.fcmToken = String(fcmToken).slice(0, 512);
  if (isCreate) payload.createdAt = serverTimestamp();
  return payload;
}

export async function syncSchoolProfileToCloud(
  uid: string,
  email: string,
  profile: SchoolProfile,
  fcmToken?: string
): Promise<void> {
  const path = `users/${uid}/private/school_profile`;
  const ref = doc(db, 'users', uid, 'private', 'school_profile');
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, buildPrivateProfilePayload(uid, email, profile, true, fcmToken));
    } else {
      const updateData = buildPrivateProfilePayload(uid, email, profile, false, fcmToken);
      delete updateData.ownerId;
      await updateDoc(ref, updateData);
    }
    trackAnalyticsEvent('school_profile_synced', { platform: getRuntimePlatform() });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveFcmTokenToCloud(uid: string, email: string, fcmToken: string): Promise<void> {
  if (!fcmToken) return;
  const path = `users/${uid}/private/school_profile`;
  const ref = doc(db, 'users', uid, 'private', 'school_profile');
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        fcmToken: fcmToken.slice(0, 512),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        email: String(email || '').slice(0, 254),
        schoolName: '',
        fcmToken: fcmToken.slice(0, 512),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function buildCloudPaperPayload(uid: string, paper: QuestionPaper, isCreate: boolean, pdfUrl?: string): Record<string, unknown> {
  // Compact schoolProfile & questionsMap so document stays safely under Firestore 1MB limit
  const compactProfile: Record<string, unknown> = stripUndefined({
    schoolName: String(paper.schoolProfile?.schoolName || '').slice(0, 180),
    subHeading: String(paper.schoolProfile?.subHeading || '').slice(0, 200),
    address: String(paper.schoolProfile?.address || '').slice(0, 250),
    phone: String(paper.schoolProfile?.phone || '').slice(0, 40),
    teacherName: String(paper.schoolProfile?.teacherName || '').slice(0, 120),
    headerFormat: String(paper.schoolProfile?.headerFormat || 'header_1_floral').slice(0, 60),
    bannerColorMode: paper.schoolProfile?.bannerColorMode === 'color' ? 'color' : 'bw',
    logoBase64: safeCloudUrl(paper.schoolProfile?.logoBase64, 1000) || '',
  });

  const compactQuestionsMap: Record<string, unknown> = {};
  const entries = Object.entries(paper.questionsMap || {}).slice(0, 195);
  for (const [qId, q] of entries) {
    compactQuestionsMap[qId] = stripUndefined({
      ...q,
      text: String(q.text || '').slice(0, 3000),
      imageUrl: safeCloudUrl(q.imageUrl, 1000),
    });
  }

  const cleanInstructions = (paper.instructions || [])
    .filter((line) => typeof line === 'string' && line.trim().length > 0)
    .slice(0, 20)
    .map((line) => line.slice(0, 300));

  const cleanSections = (paper.sections || []).slice(0, 30).map((sec) => stripUndefined({ ...sec }));
  const cleanSettings = stripUndefined({ ...(paper.settings || {}) });

  const payload: Record<string, unknown> = {
    ownerId: uid,
    title: String(paper.title || 'Untitled Paper').slice(0, 200),
    examName: String(paper.examName || 'Examination').slice(0, 200),
    classLevel: String(paper.classLevel || 'Class 10').slice(0, 80),
    subject: String(paper.subject || 'General').slice(0, 120),
    fullMarks: Math.max(0, Math.min(1000, Number(paper.fullMarks) || 0)),
    examDate: String(paper.examDate || '').slice(0, 60),
    duration: String(paper.duration || '').slice(0, 80),
    templateId: String(paper.templateId || 'classic').slice(0, 60),
    instructions: cleanInstructions,
    sections: cleanSections,
    questionsMap: compactQuestionsMap,
    schoolProfile: compactProfile,
    settings: cleanSettings,
    updatedAt: serverTimestamp(),
  };

  const cleanPdfUrl = safeCloudUrl(pdfUrl, 1000);
  if (cleanPdfUrl) payload.pdfUrl = cleanPdfUrl;
  if (isCreate) payload.createdAt = serverTimestamp();
  return payload;
}

export async function syncPaperToCloud(uid: string, paper: QuestionPaper, pdfUrl?: string): Promise<void> {
  const docId = sanitizeFirestoreId(paper.id, 'paper');
  const path = `users/${uid}/papers/${docId}`;
  const ref = doc(db, 'users', uid, 'papers', docId);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, buildCloudPaperPayload(uid, paper, true, pdfUrl));
    } else {
      const updateData = buildCloudPaperPayload(uid, paper, false, pdfUrl);
      delete updateData.ownerId;
      await updateDoc(ref, updateData);
    }
    trackAnalyticsEvent('paper_synced_cloud', { platform: getRuntimePlatform() });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePaperFromCloud(uid: string, paperId: string): Promise<void> {
  const docId = sanitizeFirestoreId(paperId, 'paper');
  const path = `users/${uid}/papers/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'papers', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function buildCloudQuestionPayload(uid: string, question: Question, isCreate: boolean): Record<string, unknown> {
  const cleanOptions = Array.isArray(question.options)
    ? question.options.filter((o) => typeof o === 'string').slice(0, 8).map((o) => o.slice(0, 300))
    : undefined;

  const payload: Record<string, unknown> = {
    ownerId: uid,
    text: String(question.text || 'Question').trim().slice(0, 3000) || 'Question',
    type: VALID_QUESTION_TYPES.has(question.type) ? question.type : 'short',
    marks: Math.max(0, Math.min(200, Number(question.marks) || 1)),
    subject: String(question.subject || 'General').slice(0, 120),
    classLevel: String(question.classLevel || 'Class 10').slice(0, 80),
    updatedAt: serverTimestamp(),
  };

  if (cleanOptions && cleanOptions.length > 0) payload.options = cleanOptions;
  if (question.correctAnswer) payload.correctAnswer = String(question.correctAnswer).slice(0, 500);
  if (question.chapter) payload.chapter = String(question.chapter).slice(0, 160);
  if (question.difficulty && VALID_DIFFICULTIES.has(question.difficulty)) {
    payload.difficulty = question.difficulty;
  }
  const cleanImg = safeCloudUrl(question.imageUrl, 1000);
  if (cleanImg) payload.imageUrl = cleanImg;
  if (isCreate) payload.createdAt = serverTimestamp();

  return payload;
}

export async function syncQuestionToCloud(uid: string, question: Question): Promise<void> {
  const docId = sanitizeFirestoreId(question.id, 'q');
  const path = `users/${uid}/questions/${docId}`;
  const ref = doc(db, 'users', uid, 'questions', docId);
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, buildCloudQuestionPayload(uid, question, true));
    } else {
      const updateData = buildCloudQuestionPayload(uid, question, false);
      delete updateData.ownerId;
      await updateDoc(ref, updateData);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteQuestionFromCloud(uid: string, questionId: string): Promise<void> {
  const docId = sanitizeFirestoreId(questionId, 'q');
  const path = `users/${uid}/questions/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'questions', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Firebase Storage upload helper for School Logos, Scanned Sheets, and Exported PDFs.
 */
export async function uploadFileToFirebaseStorage(
  uid: string,
  folder: 'logos' | 'pdfs' | 'scans',
  blob: Blob,
  filename: string
): Promise<string> {
  const safeName = `${Date.now()}_${filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80)}`;
  const fileRef = storageRef(storage, `users/${uid}/${folder}/${safeName}`);
  await uploadBytes(fileRef, blob, { contentType: blob.type || 'application/octet-stream' });
  const downloadUrl = await getDownloadURL(fileRef);
  trackAnalyticsEvent('storage_file_uploaded', { folder, platform: getRuntimePlatform() });
  return downloadUrl;
}

/**
 * Admin-managed global config fetch/save (/appConfig/global)
 */
export async function fetchGlobalAppConfig(): Promise<AppGlobalConfig | null> {
  const path = 'appConfig/global';
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'global'));
    if (!snap.exists()) return null;
    return snap.data() as AppGlobalConfig;
  } catch {
    return null;
  }
}

export async function saveGlobalAppConfig(uid: string, config: Omit<AppGlobalConfig, 'updatedBy'>): Promise<void> {
  const path = 'appConfig/global';
  const ref = doc(db, 'appConfig', 'global');
  try {
    const snap = await getDoc(ref);
    const data: Record<string, unknown> = {
      bannerEnabled: Boolean(config.bannerEnabled),
      interstitialEnabled: Boolean(config.interstitialEnabled),
      rewardedEnabled: Boolean(config.rewardedEnabled),
      ...(config.announcementBn ? { announcementBn: config.announcementBn.slice(0, 400) } : {}),
      ...(config.announcementEn ? { announcementEn: config.announcementEn.slice(0, 400) } : {}),
      ...(config.minAndroidVersion ? { minAndroidVersion: config.minAndroidVersion.slice(0, 20) } : {}),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      data.createdAt = serverTimestamp();
      await setDoc(ref, data);
    } else {
      await updateDoc(ref, data);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Real-time cross-platform Cloud Firestore subscriptions (Web <-> Android sync).
 * Strictly scoped by ownerId == uid and bounded with limit(...) for Firestore quota efficiency.
 */
export function subscribeToUserCloudData(
  uid: string,
  callbacks: {
    onPapers: (papers: QuestionPaper[]) => void;
    onQuestions: (questions: Question[]) => void;
    onSchoolProfile: (profile: Partial<SchoolProfile>) => void;
  }
): () => void {
  const papersPath = `users/${uid}/papers`;
  const papersQuery = query(
    collection(db, 'users', uid, 'papers'),
    where('ownerId', '==', uid),
    limit(50)
  );

  const unsubPapers = onSnapshot(
    papersQuery,
    (snapshot) => {
      const cloudPapers: QuestionPaper[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          examName: String(data.examName || ''),
          classLevel: String(data.classLevel || ''),
          subject: String(data.subject || ''),
          fullMarks: Number(data.fullMarks || 0),
          examDate: String(data.examDate || ''),
          duration: String(data.duration || ''),
          instructions: Array.isArray(data.instructions) ? data.instructions : [],
          schoolProfile: (data.schoolProfile || {}) as SchoolProfile,
          sections: Array.isArray(data.sections) ? data.sections : [],
          questionsMap: (data.questionsMap || {}) as Record<string, Question>,
          settings: data.settings || {},
          templateId: data.templateId || 'classic',
          createdAt: toMillis(data.createdAt),
          updatedAt: toMillis(data.updatedAt),
        } as QuestionPaper;
      });
      cloudPapers.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      callbacks.onPapers(cloudPapers);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, papersPath);
    }
  );

  const questionsPath = `users/${uid}/questions`;
  const questionsQuery = query(
    collection(db, 'users', uid, 'questions'),
    where('ownerId', '==', uid),
    limit(150)
  );

  const unsubQuestions = onSnapshot(
    questionsQuery,
    (snapshot) => {
      const cloudQuestions: Question[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          text: String(data.text || ''),
          type: data.type || 'short',
          marks: Number(data.marks || 1),
          options: Array.isArray(data.options) ? data.options : undefined,
          correctAnswer: data.correctAnswer ? String(data.correctAnswer) : undefined,
          chapter: String(data.chapter || ''),
          subject: String(data.subject || ''),
          classLevel: String(data.classLevel || ''),
          difficulty: data.difficulty,
          imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
          createdAt: toMillis(data.createdAt),
        } as Question;
      });
      callbacks.onQuestions(cloudQuestions);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, questionsPath);
    }
  );

  const profilePath = `users/${uid}/private/school_profile`;
  const unsubProfile = onSnapshot(
    doc(db, 'users', uid, 'private', 'school_profile'),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      callbacks.onSchoolProfile({
        schoolName: typeof data.schoolName === 'string' ? data.schoolName : undefined,
        subHeading: typeof data.subHeading === 'string' ? data.subHeading : undefined,
        address: typeof data.address === 'string' ? data.address : undefined,
        phone: typeof data.phone === 'string' ? data.phone : undefined,
        teacherName: typeof data.teacherName === 'string' ? data.teacherName : undefined,
        headerFormat: data.headerFormat,
        bannerColorMode: data.bannerColorMode,
        ...(data.logoUrl ? { logoBase64: String(data.logoUrl) } : {}),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }
  );

  return () => {
    unsubPapers();
    unsubQuestions();
    unsubProfile();
  };
}
