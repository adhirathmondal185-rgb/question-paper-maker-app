import { Question, QuestionPaper, SchoolProfile, AdMobConfig } from '../types/questionPaper';
import { SEED_QUESTIONS } from '../data/seedQuestions';
import { DEFAULT_SCHOOL_PROFILE, DEFAULT_ACADEMIC_LOGO, SAMPLE_QUESTION_PAPERS } from '../data/defaultData';

const STORAGE_KEYS = {
  QUESTIONS: 'qpm_questions_v1',
  PAPERS: 'qpm_saved_papers_v1',
  PROFILE: 'qpm_school_profile_v1',
  ADMOB: 'qpm_admob_config_v1',
  LANG: 'qpm_ui_lang_v1',
  ADMIN_PIN: 'qpm_admin_pin_v1',
  ADMIN_SESSION: 'qpm_admin_session_v1',
};

export const DEFAULT_ADMIN_PIN = '1234';

// Initial test AdMob IDs
export const DEFAULT_ADMOB_CONFIG: AdMobConfig = {
  testMode: false,
  bannerEnabled: true,
  interstitialEnabled: true,
  rewardedEnabled: true,
  appId: 'ca-app-pub-2614883461035723~10020306',
  bannerId: 'ca-app-pub-2614883461035723/90551540',
  interstitialId: 'ca-app-pub-2614883461035723/90551540',
  rewardedId: 'ca-app-pub-2614883461035723/90551540',
  impressionsCount: 14,
  adSensePublisherId: 'ca-pub-2614883461035723',
  adSenseSlotId: '',
  adSenseEnabled: false,
  customBannerHtml: `<script type="text/javascript">
	atOptions = {
		'key' : '1d124c2691b2045766e2c6b237e82ca5',
		'format' : 'iframe',
		'height' : 50,
		'width' : 320,
		'params' : {}
	};
</script>
<script type="text/javascript" src="https://www.topcreativeformat.com/1d124c2691b2045766e2c6b237e82ca5/invoke.js"></script>`,
};

// Question Bank Operations
export function getQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(SEED_QUESTIONS));
      return SEED_QUESTIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_QUESTIONS;
  } catch (err) {
    console.error('Error reading questions from storage:', err);
    return SEED_QUESTIONS;
  }
}

export function saveQuestion(question: Question): Question[] {
  const current = getQuestions();
  const index = current.findIndex((q) => q.id === question.id);
  let updated: Question[];
  if (index >= 0) {
    updated = [...current];
    updated[index] = question;
  } else {
    updated = [question, ...current];
  }
  try {
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(updated));
  } catch (err) {
    console.error('Error saving question:', err);
  }
  return updated;
}

export function saveBulkQuestions(newQuestions: Question[]): Question[] {
  const current = getQuestions();
  const existingIds = new Set(current.map((q) => q.id));
  const toAdd = newQuestions.filter((q) => !existingIds.has(q.id));
  const updated = [...toAdd, ...current];
  try {
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(updated));
  } catch (err) {
    console.error('Error saving bulk questions, trimming old questions to fit storage:', err);
    try {
      const trimmed = updated.slice(0, 300).map((q) => ({ ...q, imageUrl: undefined }));
      localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(trimmed));
      return trimmed;
    } catch (e2) {
      console.error('Fallback saveBulkQuestions failed:', e2);
    }
  }
  return updated;
}

export function deleteQuestion(id: string): Question[] {
  const current = getQuestions();
  const updated = current.filter((q) => q.id !== id);
  try {
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(updated));
  } catch (err) {
    console.error('Error deleting question:', err);
  }
  return updated;
}

export function resetQuestionBank(): Question[] {
  localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(SEED_QUESTIONS));
  return SEED_QUESTIONS;
}

// Saved Papers Operations
export function getSavedPapers(): QuestionPaper[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PAPERS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PAPERS, JSON.stringify(SAMPLE_QUESTION_PAPERS));
      return SAMPLE_QUESTION_PAPERS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      let needsSave = false;
      parsed.forEach((p) => {
        if (p.settings && (!p.settings.headerFormat || !p.settings.headerFormat.startsWith('header_'))) {
          p.settings.headerFormat = 'header_1_floral';
          needsSave = true;
        }
        if (p.schoolProfile && (!p.schoolProfile.headerFormat || !p.schoolProfile.headerFormat.startsWith('header_'))) {
          p.schoolProfile.headerFormat = 'header_1_floral';
          needsSave = true;
        }
      });
      if (needsSave) {
        try {
          localStorage.setItem(STORAGE_KEYS.PAPERS, JSON.stringify(parsed));
        } catch {}
      }
      return parsed;
    }
    return SAMPLE_QUESTION_PAPERS;
  } catch (err) {
    console.error('Error reading papers from storage:', err);
    return SAMPLE_QUESTION_PAPERS;
  }
}

export function savePaper(paper: QuestionPaper): QuestionPaper[] {
  const current = getSavedPapers();
  const index = current.findIndex((p) => p.id === paper.id);
  const now = Date.now();
  const paperToSave: QuestionPaper = {
    ...paper,
    updatedAt: now,
  };
  let updated: QuestionPaper[];
  if (index >= 0) {
    updated = [...current];
    updated[index] = paperToSave;
  } else {
    updated = [{ ...paperToSave, createdAt: paper.createdAt || now }, ...current];
  }
  try {
    localStorage.setItem(STORAGE_KEYS.PAPERS, JSON.stringify(updated));
  } catch (err) {
    console.warn('Storage quota reached while saving paper, compacting older papers:', err);
    try {
      // Strip heavy base64 images from older papers & keep most recent 25 papers so save always succeeds
      const compacted = updated.slice(0, 25).map((p, idx) => {
        if (idx === 0 || p.id === paperToSave.id) {
          return {
            ...p,
            schoolProfile: {
              ...p.schoolProfile,
              logoBase64: (p.schoolProfile?.logoBase64?.length || 0) > 50000 ? '' : p.schoolProfile?.logoBase64,
              bannerImageBase64: (p.schoolProfile?.bannerImageBase64?.length || 0) > 80000 ? undefined : p.schoolProfile?.bannerImageBase64,
            },
          };
        }
        return {
          ...p,
          schoolProfile: {
            ...p.schoolProfile,
            logoBase64: '',
            bannerImageBase64: undefined,
          },
        };
      });
      localStorage.setItem(STORAGE_KEYS.PAPERS, JSON.stringify(compacted));
      return compacted;
    } catch (err2) {
      console.error('Error saving compacted papers:', err2);
    }
  }
  return updated;
}

export function duplicatePaper(paperId: string): QuestionPaper | null {
  const current = getSavedPapers();
  const target = current.find((p) => p.id === paperId);
  if (!target) return null;
  const newPaper: QuestionPaper = {
    ...target,
    id: `paper-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `${target.title} (Copy)`,
    examName: `${target.examName} (Set B)`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  savePaper(newPaper);
  return newPaper;
}

export function deletePaper(paperId: string): QuestionPaper[] {
  const current = getSavedPapers();
  const updated = current.filter((p) => p.id !== paperId);
  try {
    localStorage.setItem(STORAGE_KEYS.PAPERS, JSON.stringify(updated));
  } catch (err) {
    console.error('Error deleting paper:', err);
  }
  return updated;
}

// School Profile
export function getSchoolProfile(): SchoolProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(DEFAULT_SCHOOL_PROFILE));
      return DEFAULT_SCHOOL_PROFILE;
    }
    const parsed = JSON.parse(raw);
    let profileModified = false;
    if (!parsed.headerFormat || !parsed.headerFormat.startsWith('header_')) {
      parsed.headerFormat = 'header_1_floral';
      profileModified = true;
    }
    if (parsed.logoBase64 === '/logo.png' || parsed.logoBase64 === DEFAULT_ACADEMIC_LOGO) {
      parsed.logoBase64 = '';
      profileModified = true;
    }
    if (profileModified) {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(parsed));
    }
    // If the saved profile still has the old hardcoded sample school, clear it
    if (parsed.schoolName === 'Model Academy & High School') {
      const cleanProfile: SchoolProfile = {
        ...DEFAULT_SCHOOL_PROFILE,
        ...parsed,
        schoolName: '',
        address: parsed.address === 'Mirpur Road, Dhaka-1216' ? '' : (parsed.address || ''),
        phone: parsed.phone === '+880 1712-345678' ? '' : (parsed.phone || ''),
        subHeading: parsed.subHeading?.includes('10429') ? '' : (parsed.subHeading || ''),
        logoBase64: parsed.logoBase64 === DEFAULT_ACADEMIC_LOGO ? '' : (parsed.logoBase64 || ''),
        teacherName: parsed.teacherName === 'Senior Academic Committee' ? '' : (parsed.teacherName || ''),
      };
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(cleanProfile));
      return cleanProfile;
    }
    return parsed;
  } catch {
    return DEFAULT_SCHOOL_PROFILE;
  }
}

export function saveSchoolProfile(profile: SchoolProfile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  } catch (err) {
    console.error('Error saving school profile:', err);
  }
}

// AdMob Configuration
export function getAdMobConfig(): AdMobConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMOB);
    let config: AdMobConfig;
    if (!raw) {
      config = DEFAULT_ADMOB_CONFIG;
      localStorage.setItem(STORAGE_KEYS.ADMOB, JSON.stringify(DEFAULT_ADMOB_CONFIG));
    } else {
      config = { ...DEFAULT_ADMOB_CONFIG, ...JSON.parse(raw) };
    }

    // Auto-clean any stray leading tags or update to the verified clean Adsterra script
    let modified = false;
    if (config.customBannerHtml) {
      let cleaned = config.customBannerHtml.trim();
      if (cleaned.startsWith('</script>')) {
        cleaned = cleaned.replace(/^<\/script>\s*/i, '').trim();
        config.customBannerHtml = cleaned;
        modified = true;
      }
    }

    // Auto-upgrade legacy single-script or bauval.org to the official Adsterra 320x50 Banner unit
    const banner320Code = `<script type="text/javascript">
\tatOptions = {
\t\t'key' : '1d124c2691b2045766e2c6b237e82ca5',
\t\t'format' : 'iframe',
\t\t'height' : 50,
\t\t'width' : 320,
\t\t'params' : {}
\t};
</script>
<script type="text/javascript" src="https://www.topcreativeformat.com/1d124c2691b2045766e2c6b237e82ca5/invoke.js"></script>`;

    if (!config.customBannerHtml || !config.customBannerHtml.includes('atOptions')) {
      config.customBannerHtml = banner320Code;
      modified = true;
    }

    if (config.testMode) {
      config.testMode = false; // Set to Live mode so ads show!
      modified = true;
    }

    if (modified) {
      localStorage.setItem(STORAGE_KEYS.ADMOB, JSON.stringify(config));
    }

    return config;
  } catch {
    return DEFAULT_ADMOB_CONFIG;
  }
}

export function saveAdMobConfig(config: AdMobConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ADMOB, JSON.stringify(config));
  } catch (err) {
    console.error('Error saving AdMob config:', err);
  }
}

export function incrementAdImpression(): void {
  const current = getAdMobConfig();
  current.impressionsCount = (current.impressionsCount || 0) + 1;
  saveAdMobConfig(current);
}

// Admin PIN & Access Control
export function getAdminPin(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.ADMIN_PIN) || DEFAULT_ADMIN_PIN;
  } catch {
    return DEFAULT_ADMIN_PIN;
  }
}

export function saveAdminPin(newPin: string): boolean {
  try {
    if (!newPin || newPin.trim().length < 4) return false;
    localStorage.setItem(STORAGE_KEYS.ADMIN_PIN, newPin.trim());
    return true;
  } catch {
    return false;
  }
}

export function verifyAdminPin(pin: string): boolean {
  const currentPin = getAdminPin();
  return pin.trim() === currentPin.trim();
}

export function isAdminSessionActive(): boolean {
  try {
    return (
      sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) === 'true' ||
      localStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) === 'true'
    );
  } catch {
    return false;
  }
}

export function setAdminSessionActive(active: boolean): void {
  try {
    if (active) {
      sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, 'true');
      localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, 'true');
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
      localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
    }
  } catch (err) {
    console.error('Error toggling admin session:', err);
  }
}

// App Language
export function getAppLanguage(): 'bn' | 'en' {
  const saved = localStorage.getItem(STORAGE_KEYS.LANG);
  return saved === 'en' ? 'en' : 'bn'; // default to Bengali
}

export function saveAppLanguage(lang: 'bn' | 'en'): void {
  localStorage.setItem(STORAGE_KEYS.LANG, lang);
}

// Export / Import Backup Data
export function exportAllDataAsJson(): string {
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    schoolProfile: getSchoolProfile(),
    questions: getQuestions(),
    papers: getSavedPapers(),
    admobConfig: getAdMobConfig(),
  };
  return JSON.stringify(data, null, 2);
}

export function importAllDataFromJson(jsonString: string): { success: boolean; message: string } {
  try {
    const data = JSON.parse(jsonString);
    if (data.schoolProfile) saveSchoolProfile(data.schoolProfile);
    if (Array.isArray(data.questions)) {
      localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(data.questions));
    }
    if (Array.isArray(data.papers)) {
      localStorage.setItem(STORAGE_KEYS.PAPERS, JSON.stringify(data.papers));
    }
    return { success: true, message: 'Data imported successfully!' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Invalid JSON format' };
  }
}
