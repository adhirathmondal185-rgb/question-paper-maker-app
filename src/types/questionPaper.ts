export type QuestionType =
  | 'mcq'
  | 'very_short'
  | 'short'
  | 'long'
  | 'true_false'
  | 'fill_blank';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  marks: number;
  classLevel: string;
  subject: string;
  chapter: string;
  options?: string[]; // For MCQ: array of 4 options
  optionsLayout?: 'below' | 'inline'; // 'below' = প্রশ্নের নিচে (ছবির মতো), 'inline' = প্রশ্নের পাশাপাশি একই লাইনে
  correctAnswer?: string;
  explanation?: string;
  difficulty?: DifficultyLevel;
  createdAt: number;
  language?: 'bn' | 'en';
  imageUrl?: string; // Optional diagram or illustration image data URL
}

export interface Section {
  id: string;
  title: string; // e.g. "১. সঠিক উত্তরটি বেছে নিয়ে লেখ" or "২. যে কোনো তিনটি প্রশ্নের উত্তর দাও"
  instructions?: string; // e.g. "Answer all questions. Each carries 1 mark."
  questionIds: string[];
  attemptCount?: number; // How many questions students must attempt (e.g. 3 out of 5)
  marksPerQuestion?: number; // Marks per attempted question (e.g. 2 marks -> 2 x 3 = 6)
  customMarksFormula?: string; // Optional manual override for formula display (e.g. "২ × ৩ = ৬")
}

export type HeaderFormatType =
  | 'header_1_floral'    // ১. ফ্লোরাল উইংস কার্তুশ (Floral Cartouche - Row 1 Left)
  | 'header_2_star'      // ২. স্টার ব্যাজ ও কর্নার কাট (Star Plaque & Diagonal Corners - Row 1 Right)
  | 'header_3_corners'   // ৩. ভিন্টেজ ৪-কর্নার ফ্লোরাল (4-Corner Floral Frame - Row 2 Left)
  | 'header_4_wings'     // ৪. রয়্যাল উইংস ও ব্ল্যাক পিল (Royal Wings Ribbon - Row 2 Right)
  | 'header_5_slanted'   // ৫. স্ল্যান্টেড আর্চ ব্যাজ (Slanted Modern Split Badge - Row 3 Left)
  | 'header_6_ribbon'    // ৬. আর্চড ৩ডি রিবন ব্যানার (Curved Arch Ribbon Banner - Row 4 Left)
  | 'royal_banner'       // Default fallback / alias to header_1_floral
  | 'royal_banner_bw'    // Alias to header_1_floral
  | 'banner_image'
  | 'classic'
  | 'modern';

export interface SchoolProfile {
  schoolName: string;
  logoBase64?: string;
  address: string;
  phone: string;
  email?: string;
  teacherName: string;
  subHeading?: string; // e.g. "Established 1998 • Reg: 5049"
  defaultInstructions: string[];
  bannerImageBase64?: string; // Custom header banner artwork/photo
  headerFormat?: HeaderFormatType;
  bannerColorMode?: 'bw' | 'color'; // 'bw' = সাদাকালো (B&W Litho/Photocopy), 'color' = রঙিন
}

export type PaperSize = 'a4' | 'a5' | 'letter' | 'legal';
export type PaperOrientation = 'portrait' | 'landscape';
export type PaperMargin = 'compact' | 'normal' | 'wide';
export type PaperFontSize = 'sm' | 'md' | 'lg' | 'xl';
export type TemplateId =
  | 'royal_banner'
  | 'classic'
  | 'modern'
  | 'minimal'
  | 'formal'
  | 'elegant'
  | 'bengali'
  | 'bengali_school'
  | 'border'
  | 'logo_header';

export interface PaperSettings {
  paperSize: PaperSize;
  orientation: PaperOrientation;
  margin: PaperMargin;
  fontSize: PaperFontSize;
  fontFamily: 'hind' | 'noto_sans' | 'baloo' | 'anek' | 'serif' | 'tiro' | 'sans' | 'inter';
  language: 'bn' | 'en';
  showLogo?: boolean;
  showStudentInfo: boolean;
  showMarksInMargin: boolean;
  showWatermark: boolean;
  showPageNumbers: boolean;
  twoColumnLayout: boolean;
  landscapeMode?: 'duplicate' | 'continuous' | 'booklet';
  questionSpacing?: 'compact' | 'normal' | 'relaxed';
  numberingStyle: '123' | 'roman' | 'alpha' | 'bengali';
  numberingFormat?: 'sub_numbers' | 'continuous'; // 'sub_numbers' = বিভাগভিত্তিক উপ-দাগ (১. ক, খ... ২. ক, খ...), 'continuous' = ১, ২, ৩...
  subNumberingStyle?: 'bengali' | 'alpha' | 'roman' | 'numeric'; // '(ক), (খ)' | '(a), (b)' | '(i), (ii)' | '(১), (২)'
  numberingLanguage?: 'bn' | 'en'; // বাংলা (১, ২, ৩ / ক, খ, গ) অথবা ইংরেজি (1, 2, 3 / a, b, c) দাগ নম্বর
  mcqOptionsLayout?: 'below' | 'inline'; // 'below' = প্রশ্নের নিচে (ছবির মতো), 'inline' = প্রশ্নের পাশাপাশি একই লাইনে
  showCutLine?: boolean; // মাঝখানের কলাম কাটার দাগ (Scissor cutting line / column divider)
  showCutScissors?: boolean; // কাটার দাগে কাঁচির ছবি (✂) থাকবে কি না (false হলে শুধু দাগ থাকবে, কাঁচি থাকবে না)
  customPage1QuestionCount?: number; // প্রথম পেজে নির্দিষ্ট সংখ্যক প্রশ্ন রাখার জন্য ব্যবহারকারীর কাস্টম সেটিংস
  customPage2QuestionCount?: number; // দ্বিতীয় পেজে নির্দিষ্ট সংখ্যক প্রশ্ন রাখার জন্য ব্যবহারকারীর কাস্টম সেটিংস
  customPage3QuestionCount?: number; // তৃতীয় পেজে নির্দিষ্ট সংখ্যক প্রশ্ন রাখার জন্য ব্যবহারকারীর কাস্টম সেটিংস (বুকলেট মোডে)
  exactExamMode?: boolean; // হুবহু আসল প্রশ্নপত্র মোড (1:1 Exact Board/School Exam Paper Replica)
  showSectionUnderline?: boolean; // প্রশ্নের দাগ নম্বরের হেডারের নিচে লম্বা দাগ থাকবে কি না (false = পরিচ্ছন্ন দাগহীন, true = দাগসহ)
  headerFormat?: HeaderFormatType; // প্রশ্নপত্রের উপরের হেডারের ফরম্যাট (ছয়টি হুবহু ডিজাইন)
  bannerColorMode?: 'bw' | 'color'; // 'bw' = সাদাকালো (B&W Litho/Photocopy), 'color' = রঙিন
  bannerImageBase64?: string; // কাস্টম হেডার ব্যানার ইমেজ
}

export interface QuestionPaper {
  id: string;
  title: string;
  examName: string; // e.g. "Annual Examination - 2026"
  classLevel: string;
  subject: string;
  fullMarks: number;
  examDate: string;
  duration: string;
  instructions: string[];
  schoolProfile: SchoolProfile;
  sections: Section[];
  questionsMap: Record<string, Question>;
  settings: PaperSettings;
  templateId: TemplateId;
  createdAt: number;
  updatedAt: number;
}

export interface AdMobConfig {
  testMode: boolean;
  bannerEnabled: boolean;
  interstitialEnabled: boolean;
  rewardedEnabled: boolean;
  appId: string;
  bannerId: string;
  interstitialId: string;
  rewardedId: string;
  impressionsCount: number;
  adSensePublisherId?: string; // ca-pub-xxxxxxxxxxxxxxxx for Google AdSense Web
  adSenseSlotId?: string;
  adSenseEnabled?: boolean;
  customBannerHtml?: string; // Instant ad network script/HTML (e.g. Adsterra, Monetag)
}

export interface ExtractedOcrResult {
  detectedSchoolName?: string;
  detectedSubHeader?: string;
  detectedAddress?: string;
  detectedPhone?: string;
  detectedTeacherName?: string;
  detectedExamName?: string;
  detectedSubject?: string;
  detectedClass?: string;
  detectedFullMarks?: number;
  detectedDuration?: string;
  detectedInstructions?: string[];
  rawExtractedText: string;
  confidence: 'high' | 'medium' | 'low';
  confidenceNote: string;
  sections?: {
    title: string;
    sectionNumber?: number | null;
    isContinuation?: boolean;
    instructions?: string;
    marksFormula?: string;
    attemptCount?: number;
    marksPerQuestion?: number;
    questionIndices?: number[];
  }[];
  questions: (Omit<Question, 'id' | 'createdAt'> & {
    originalLabel?: string;
  })[];
}
