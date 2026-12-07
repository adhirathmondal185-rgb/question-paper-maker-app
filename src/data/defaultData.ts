import { SchoolProfile, PaperSettings, QuestionPaper } from '../types/questionPaper';
import { SEED_QUESTIONS } from './seedQuestions';

// Academic Crest SVG data URI for default school logo (base64 encoded to guarantee zero canvas tainting)
export const DEFAULT_ACADEMIC_LOGO = `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCI+PGNpcmNsZSBjeD0iNTAiIGN5PSI1MCIgcj0iNDYiIGZpbGw9IiMxZTNhOGEiIHN0cm9rZT0iI2ZiYmYyNCIgc3Ryb2tlLXdpZHRoPSI0Ii8+PHBhdGggZD0iTTUwIDIwIEwyNSAzNSBMNTAgNTAgTDc1IDM1IFoiIGZpbGw9IiNmYmJmMjQiLz48cGF0aCBkPSJNMzAgNDAgTDMwIDY1IFE1MCA4MiA1MCA4MiBRNTAgODIgNzAgNjUgTDcwIDQwIFE1MCA1NSAzMCA0MCBaIiBmaWxsPSIjZmZmZmZmIi8+PHBhdGggZD0iTTQyIDQ4IEw1OCA0OCBNNDQgNTYgTDU2IDU2IE00NyA2NCBMNTMgNjQiIHN0cm9rZT0iIzFlM2E4YSIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxjaXJjbGUgY3g9IjUwIiBjeT0iNzQiIHI9IjMiIGZpbGw9IiNmYmJmMjQiLz48L3N2Zz4=`;

export const DEFAULT_SCHOOL_PROFILE: SchoolProfile = {
  schoolName: 'LEKHAPORA GIRLS SCHOOL',
  logoBase64: '',
  address: 'Hijaltala, Dhuliyan, Msd',
  phone: '',
  email: '',
  teacherName: '',
  subHeading: 'Hijaltala, Dhuliyan, Msd',
  defaultInstructions: [
    'ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।',
  ],
  headerFormat: 'header_1_floral',
  bannerColorMode: 'bw',
};

export const DEFAULT_PAPER_SETTINGS: PaperSettings = {
  paperSize: 'a4',
  orientation: 'landscape',
  margin: 'compact',
  fontSize: 'md',
  fontFamily: 'hind',
  language: 'bn',
  showLogo: false,
  showStudentInfo: false,
  showMarksInMargin: true,
  showWatermark: false,
  showPageNumbers: true,
  twoColumnLayout: true,
  landscapeMode: 'duplicate',
  questionSpacing: 'compact',
  numberingStyle: '123',
  numberingFormat: 'sub_numbers',
  subNumberingStyle: 'bengali',
  numberingLanguage: 'bn',
  showCutLine: true,
  showCutScissors: false,
  exactExamMode: true,
  showSectionUnderline: false,
  headerFormat: 'header_1_floral',
  bannerColorMode: 'bw',
};

// Seed sample question paper ready to preview or print matching the uploaded test paper
const testQuestionsList = SEED_QUESTIONS.filter((q) => q.id.startsWith('test-q') || q.id.startsWith('sample-q'));
const testQuestionsMap = testQuestionsList.reduce((acc, q) => {
  acc[q.id] = q;
  return acc;
}, {} as Record<string, typeof SEED_QUESTIONS[0]>);

export const SAMPLE_QUESTION_PAPERS: QuestionPaper[] = [
  {
    id: 'paper-sample-1',
    title: 'MATHMATE INSTITUTE - TEST - Class VII Mathematics',
    examName: 'TEST',
    classLevel: 'VII',
    subject: 'MATH',
    fullMarks: 20,
    examDate: '07/10/2026',
    duration: '1 Hour',
    instructions: [],
    schoolProfile: {
      ...DEFAULT_SCHOOL_PROFILE,
      schoolName: 'MATHMATE INSTITUTE',
      address: 'Lalpur,Dhuliyan,Murshidabad',
      logoBase64: '',
    },
    sections: [
      {
        id: 'sec-1',
        title: '১. সঠিক উত্তরটি বেছে নিয়ে লেখ',
        instructions: '',
        attemptCount: 5,
        marksPerQuestion: 1,
        questionIds: [
          'test-q1', 'test-q2', 'test-q3', 'test-q4', 'test-q5'
        ],
      },
      {
        id: 'sec-2',
        title: '২. যে কোনো তিনটি প্রশ্নের উৎপাদকে বিশ্লেষণ করো:',
        instructions: '',
        attemptCount: 3,
        marksPerQuestion: 2,
        questionIds: [
          'test-q6', 'test-q7', 'test-q8', 'test-q9'
        ],
      },
      {
        id: 'sec-3',
        title: '৩. যে কোনো তিনটি প্রশ্নের উৎপাদকে বিশ্লেষণ করো:',
        instructions: '',
        attemptCount: 3,
        marksPerQuestion: 3,
        questionIds: [
          'test-q10', 'test-q11', 'test-q12', 'test-q13', 'test-q14'
        ],
      },
    ],
    questionsMap: testQuestionsMap,
    settings: {
      ...DEFAULT_PAPER_SETTINGS,
      showStudentInfo: false,
      questionSpacing: 'compact',
      numberingFormat: 'sub_numbers',
      subNumberingStyle: 'bengali',
      exactExamMode: true,
    },
    templateId: 'classic',
    createdAt: Date.now() - 3600000 * 24,
    updatedAt: Date.now() - 3600000 * 2,
  },
];
