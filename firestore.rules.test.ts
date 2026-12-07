/**
 * Security TDD Specification for Question Paper Maker Firestore Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 *
 * Run against Firebase Emulator Suite when testing locally:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: { uid: string; email: string; email_verified: boolean; isAdmin?: boolean };
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Admin Role Escalation on User Create',
    path: '/users/user_attacker',
    operation: 'create',
    actor: { uid: 'user_attacker', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'user_attacker',
      displayName: 'Attacker',
      role: 'admin',
      language: 'bn',
      platform: 'android',
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Role Escalation via User Profile Update',
    path: '/users/user_attacker',
    operation: 'update',
    actor: { uid: 'user_attacker', email: 'attacker@example.com', email_verified: true },
    payload: { role: 'admin', updatedAt: 'REQUEST_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Ghost Field Injection on Paper Create',
    path: '/users/user_teacher/papers/paper_001',
    operation: 'create',
    actor: { uid: 'user_teacher', email: 'teacher@example.com', email_verified: true },
    payload: {
      ownerId: 'user_teacher',
      title: 'Test',
      examName: 'Final',
      classLevel: 'Class 10',
      subject: 'Math',
      fullMarks: 50,
      templateId: 'classic',
      sections: [],
      questionsMap: {},
      schoolProfile: {},
      settings: {},
      isVerifiedAdminOverride: true, // Ghost field
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User PII Read Attempt',
    path: '/users/user_victim/private/school_profile',
    operation: 'get',
    actor: { uid: 'user_attacker', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-User Paper Ownership Spoofing',
    path: '/users/user_victim/papers/paper_spoof',
    operation: 'create',
    actor: { uid: 'user_attacker', email: 'attacker@example.com', email_verified: true },
    payload: {
      ownerId: 'user_attacker',
      title: 'Spoofed',
      examName: 'Exam',
      classLevel: 'Class 9',
      subject: 'Science',
      fullMarks: 40,
      templateId: 'classic',
      sections: [],
      questionsMap: {},
      schoolProfile: {},
      settings: {},
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unverified Email Admin Spoof Attack',
    path: '/appConfig/global',
    operation: 'update',
    actor: { uid: 'spoof_uid', email: 'im6291436@gmail.com', email_verified: false },
    payload: { bannerEnabled: false, updatedAt: 'REQUEST_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning (Invalid Characters & Oversized ID)',
    path: `/users/user_teacher/papers/${'a'.repeat(150)}`,
    operation: 'create',
    actor: { uid: 'user_teacher', email: 'teacher@example.com', email_verified: true },
    payload: { ownerId: 'user_teacher' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-Backdated Timestamp Forgery',
    path: '/users/user_teacher/questions/q_backdate',
    operation: 'create',
    actor: { uid: 'user_teacher', email: 'teacher@example.com', email_verified: true },
    payload: {
      ownerId: 'user_teacher',
      text: '2 + 2 = ?',
      type: 'short',
      marks: 1,
      subject: 'Math',
      classLevel: 'Class 5',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable Field Tampering (Changing createdAt on Update)',
    path: '/users/user_teacher/papers/paper_001',
    operation: 'update',
    actor: { uid: 'user_teacher', email: 'teacher@example.com', email_verified: true },
    payload: { createdAt: 'REQUEST_TIME', updatedAt: 'REQUEST_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Oversized String Denial-of-Wallet Payload',
    path: '/users/user_teacher/questions/q_huge',
    operation: 'create',
    actor: { uid: 'user_teacher', email: 'teacher@example.com', email_verified: true },
    payload: {
      ownerId: 'user_teacher',
      text: 'X'.repeat(4000),
      type: 'long',
      marks: 5,
      subject: 'History',
      classLevel: 'Class 10',
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unbounded / Wrong-Type Array Poisoning',
    path: '/users/user_teacher/questions/q_bad_opts',
    operation: 'create',
    actor: { uid: 'user_teacher', email: 'teacher@example.com', email_verified: true },
    payload: {
      ownerId: 'user_teacher',
      text: 'Pick one',
      type: 'mcq',
      marks: 1,
      options: [123, 456, 789, 101, 102, 103, 104, 105, 106],
      subject: 'GK',
      classLevel: 'Class 6',
      createdAt: 'REQUEST_TIME',
      updatedAt: 'REQUEST_TIME',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket Crash Logs Collection Scrape by Non-Admin',
    path: '/crashLogs',
    operation: 'list',
    actor: { uid: 'user_teacher', email: 'teacher@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
