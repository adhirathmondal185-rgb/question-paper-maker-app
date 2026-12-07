import React from 'react';
import { SchoolProfile, QuestionPaper, HeaderFormatType } from '../types/questionPaper';
import { Lang } from '../utils/translations';
import { formatNumber } from '../utils/numbering';

interface RoyalHeaderBannerProps {
  schoolProfile: SchoolProfile;
  paper: QuestionPaper;
  lang: Lang;
  isLandscape?: boolean;
  onEditHeader?: () => void;
  formatOverride?: HeaderFormatType;
}

export const SIX_HEADER_CONFIGS: { id: HeaderFormatType; titleBn: string; titleEn: string; descBn: string }[] = [
  {
    id: 'header_1_floral',
    titleBn: '১. রয়্যাল ফ্লোরাল কার্তুশ (১ম ছবির নিখুঁত ডিজাইন)',
    titleEn: '1. Royal Floral Cartouche (Master Replica 1)',
    descBn: '৪-কর্নার ফ্লোরাল লিফ, কালো খোদাই ফলক ও স্টেডিয়াম বক্স',
  },
  {
    id: 'header_4_wings',
    titleBn: '২. রয়্যাল উইংস ক্যাপসুল (২য় ছবির নিখুঁত ডিজাইন)',
    titleEn: '2. Royal Wings Capsule (Master Replica 2)',
    descBn: 'ক্লিন ডাবল ফ্রেম, দুই পাশে ৪-লিফ উইংস ও কালো ক্যাপসুল ফলক',
  },
  {
    id: 'header_2_star',
    titleBn: '৩. স্টার ব্যাজ ও কর্নার রিবন',
    titleEn: '3. Star Plaque & Corners',
    descBn: 'কোণায় ডায়াগোনাল কাট, সাদা তারা খচিত কালো ব্যাজ',
  },
  {
    id: 'header_3_corners',
    titleBn: '৪. ভিন্টেজ ৪-কর্নার ফ্লোরাল',
    titleEn: '4. 4-Corner Floral Frame',
    descBn: 'চার কোণায় রাজকীয় পাতা ও ডায়মন্ড কার্তুশ',
  },
];

export const RoyalHeaderBanner: React.FC<RoyalHeaderBannerProps> = ({
  schoolProfile,
  paper,
  lang,
  isLandscape = false,
  onEditHeader,
  formatOverride,
}) => {
  const isBn = lang === 'bn';

  // Dynamic editable texts (with user's exact default values from uploaded image)
  const schoolName = (schoolProfile.schoolName || 'LEKHAPORA GIRLS SCHOOL').trim();
  const address = (schoolProfile.address || schoolProfile.subHeading || 'Hijaltala,Dhuliyan,Msd').trim();
  const examName = (paper.examName || (isBn ? 'বার্ষিক পরীক্ষা ২০২৬' : 'Annual Examination 2026')).trim();
  const classText = (paper.classLevel?.replace(/^[-–—\s:]+/, '').replace(/^Class\s*[-–—:]*\s*/i, '').trim() || (isBn ? 'V' : '5'));
  const subjectText = (paper.subject || (isBn ? 'Bengali' : 'Mathematics')).trim();
  const durationText = (paper.duration || (isBn ? '২ ঘণ্টা ৩০ মিনিট' : '2 Hours 30 Mins')).trim();
  const marksText = formatNumber(paper.fullMarks || 15, isBn);

  // Instruction note
  const instructionNote = (paper.instructions && paper.instructions.length > 0 && paper.instructions[0])
    ? paper.instructions[0].trim()
    : (isBn ? 'ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।' : 'Figures in the margin indicate full marks.');

  // Default to Header 1 or Header 4
  let format = formatOverride || paper.settings?.headerFormat || schoolProfile.headerFormat || 'header_1_floral';
  if (
    format === 'royal_banner' ||
    format === 'royal_banner_bw' ||
    format === 'classic' ||
    format === 'header_5_slanted' ||
    format === 'header_6_ribbon'
  ) {
    format = 'header_1_floral';
  }

  // Check if texts match the 1st master banner (with 4-corner leaf clusters)
  const isDefaultExact1 =
    schoolName.toUpperCase() === 'LEKHAPORA GIRLS SCHOOL' &&
    (address === 'Hijaltala, Dhuliyan,MSD' || address === 'Hijaltala, Dhuliyan, MSD' || address === 'Hijaltala,Dhuliyan,Msd' || address === 'Hijaltala,Dhuliyan,MSD') &&
    examName === 'বার্ষিক পরীক্ষা ২০২৬' &&
    (classText === 'V' || classText === '5') &&
    subjectText.toLowerCase() === 'bengali' &&
    (durationText.includes('২ ঘণ্টা ৩০ মিনিট') || durationText.includes('2 Hours 30 Mins') || durationText.includes('২ ঘন্টা')) &&
    (marksText === '১৫' || marksText === '15') &&
    instructionNote.includes('ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে');

  // Check if texts match the 2nd master banner (with 4-petal floral wings & rounded frame)
  const isDefaultExact2 =
    schoolName.toUpperCase() === 'LEKHAPORA GIRLS SCHOOL' &&
    (address === 'Hijaltala,Dhuliyan,Msd' || address === 'Hijaltala, Dhuliyan,MSD' || address === 'Hijaltala, Dhuliyan, MSD' || address === 'Hijaltala,Dhuliyan,MSD') &&
    examName === 'বার্ষিক পরীক্ষা ২০২৬' &&
    (classText === 'V' || classText === '5') &&
    subjectText.toLowerCase() === 'bengali' &&
    (durationText.includes('২ ঘণ্টা ৩০ মিনিট') || durationText.includes('2 Hours 30 Mins') || durationText.includes('২ ঘন্টা')) &&
    (marksText === '১৫' || marksText === '15') &&
    instructionNote.includes('ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে');

  return (
    <div
      onClick={onEditHeader}
      className={`group/royal-banner relative cursor-pointer select-none bg-white ${
        isLandscape ? 'mb-1 sm:mb-1.5' : 'mb-2 sm:mb-2.5'
      }`}
      title={isBn ? 'ক্লিক করে স্কুলের নাম, ঠিকানা, পরীক্ষার নাম, বিষয় ও পূর্ণমান এডিট করুন' : 'Click to edit header texts'}
    >
      {/* Floating Edit Button (Hidden in print) */}
      {onEditHeader && (
        <button
          type="button"
          data-no-print="true"
          onClick={(e) => {
            e.stopPropagation();
            onEditHeader();
          }}
          className="no-print print:hidden absolute -top-1 -right-1 bg-black hover:bg-slate-800 text-white rounded-full py-0.5 px-2.5 shadow-md text-[9.5px] font-bold cursor-pointer transition active:scale-95 flex items-center gap-1 z-30 border border-white"
          title={isBn ? 'হেডার এডিট করুন' : 'Edit Header'}
        >
          <span>✏️</span>
          <span>{isBn ? 'হেডার এডিট করুন' : 'Edit Header'}</span>
        </button>
      )}

      {/* =========================================================================
          HEADER 1: 100% EXACT MASTER REPLICA OF USER UPLOADED BANNER 1
          - Victorian 4-corner leaf flourishes, scalloped cartouche with 3-petal clusters, stadium box
          - When default: displays the original untouched high-res master image (/exact_user_header.png).
          - When edited: displays the exact artwork frame with custom dynamic text overlaid.
          ========================================================================= */}
      {format === 'header_1_floral' && (
        <div className="w-full relative select-none">
          {isDefaultExact1 ? (
            <img
              src="/exact_user_header.png"
              alt="School Header Banner"
              className="w-full h-auto block select-none rounded-[10px] sm:rounded-[14px]"
              style={{ aspectRatio: '2172 / 724' }}
            />
          ) : (
            <svg
              viewBox="0 0 2172 724"
              className="w-full h-auto block select-none"
              xmlns="http://www.w3.org/2000/svg"
              style={{ aspectRatio: '2172 / 724' }}
            >
              {/* Background artwork containing double borders, corner leaves, original tapered address lines, full double-bordered cartouche, 3-petal flower clusters, stadium pill, and bottom leaf sprays */}
              <image href="/header_template_clean_v3.png?v=20261101_3" x="0" y="0" width="2172" height="724" preserveAspectRatio="none" />

              {/* 1. School Name (Centered, Bold Serif sized to leave ample clean margin before left & right floral leaves) */}
              {(() => {
                const maxSafeWidth = 1520; // Leaves ~105px clean gap on both sides before corner leaves (x=220 and x=1951)
                const computedSize = Math.min(104, Math.max(64, Math.floor(maxSafeWidth / (Math.max(12, schoolName.length) * 0.71))));
                return (
                  <text
                    x="1086"
                    y={computedSize < 80 ? '150' : '156'}
                    textAnchor="middle"
                    fontFamily="'Times New Roman', Times, 'Lora', 'Noto Serif Bengali', serif"
                    fontWeight="900"
                    fontSize={computedSize}
                    letterSpacing={schoolName.length > 26 ? '0.5' : '1.5'}
                    fill="#000000"
                  >
                    {schoolName}
                  </text>
                );
              })()}

              {/* 2. Subtitle / Address with seamless connection to the original tapered horizontal lines (x=161..576 and x=1596..2004 at y=229.5) */}
              {(() => {
                const addrFontSize = address.length > 36 ? 54 : address.length > 28 ? 64 : 76;
                const estHalfWidth = Math.min(760, Math.max(120, Math.round(address.length * (addrFontSize * 0.285))));
                const innerLeftTarget = 1086 - estHalfWidth - 26;
                const innerRightTarget = 1086 + estHalfWidth + 26;
                return (
                  <g>
                    {/* If address is shorter than default (inner target > 576), extend the 9.5px inner bar smoothly to meet the address */}
                    {innerLeftTarget > 574 && (
                      <line
                        x1="570"
                        y1="229.5"
                        x2={innerLeftTarget}
                        y2="229.5"
                        stroke="#000000"
                        strokeWidth="9.5"
                        strokeLinecap="round"
                      />
                    )}
                    {innerRightTarget < 1598 && (
                      <line
                        x1={innerRightTarget}
                        y1="229.5"
                        x2="1602"
                        y2="229.5"
                        stroke="#000000"
                        strokeWidth="9.5"
                        strokeLinecap="round"
                      />
                    )}
                    {/* If address is wider than default (inner target < 580), mask the inner tip of the line cleanly */}
                    {estHalfWidth > 485 && (
                      <rect
                        x={Math.max(220, 1086 - estHalfWidth - 18)}
                        y="218"
                        width={Math.min(1732, (estHalfWidth + 18) * 2)}
                        height="24"
                        fill="#ffffff"
                      />
                    )}
                    <text
                      x="1086"
                      y="250"
                      textAnchor="middle"
                      fontFamily="'Times New Roman', Times, 'Noto Serif Bengali', serif"
                      fontWeight="800"
                      fontSize={addrFontSize}
                      letterSpacing="0.5"
                      fill="#000000"
                    >
                      {address}
                    </text>
                  </g>
                );
              })()}

              {/* 3. Exam Name (Crisp White inside the Double-Bordered Black Scalloped Cartouche) */}
              <text
                x="1086"
                y="398"
                textAnchor="middle"
                fontFamily="'Noto Serif Bengali', 'Hind Siliguri', 'Times New Roman', serif"
                fontWeight="900"
                fontSize={examName.length > 28 ? '64' : examName.length > 20 ? '76' : '92'}
                letterSpacing="1"
                fill="#ffffff"
              >
                {examName}
              </text>

              {/* 4. Academic Info (Inside Stadium Box with exact original divider positions x=407, 1009, 1732) */}
              <text
                x="248"
                y="555"
                textAnchor="middle"
                fontFamily="'Noto Serif Bengali', 'Hind Siliguri', 'Times New Roman', serif"
                fontWeight="900"
                fontSize="56"
                fill="#000000"
              >
                {isBn ? 'শ্রেণি:' : 'Class:'} {classText}
              </text>
              <line x1="407" y1="496" x2="407" y2="576" stroke="#000000" strokeWidth="5.5" strokeLinecap="round" />

              <text
                x="708"
                y="555"
                textAnchor="middle"
                fontFamily="'Noto Serif Bengali', 'Hind Siliguri', 'Times New Roman', serif"
                fontWeight="900"
                fontSize={subjectText.length > 20 ? '36' : subjectText.length > 13 ? '44' : '56'}
                fill="#000000"
              >
                {isBn ? 'বিষয়:' : 'Subject:'} {subjectText}
              </text>
              <line x1="1009" y1="496" x2="1009" y2="576" stroke="#000000" strokeWidth="5.5" strokeLinecap="round" />

              <text
                x="1370"
                y="555"
                textAnchor="middle"
                fontFamily="'Noto Serif Bengali', 'Hind Siliguri', 'Times New Roman', serif"
                fontWeight="900"
                fontSize={durationText.length > 18 ? '46' : '54'}
                fill="#000000"
              >
                {isBn ? 'সময়:' : 'Time:'} {durationText}
              </text>
              <line x1="1732" y1="496" x2="1732" y2="576" stroke="#000000" strokeWidth="5.5" strokeLinecap="round" />

              <text
                x="1910"
                y="555"
                textAnchor="middle"
                fontFamily="'Noto Serif Bengali', 'Hind Siliguri', 'Times New Roman', serif"
                fontWeight="900"
                fontSize="56"
                fill="#000000"
              >
                {isBn ? 'পূর্ণমান:' : 'Full Marks:'} {marksText}
              </text>

              {/* 5. Instruction Note (Centered between Bottom Leaves x=567..1603) */}
              <text
                x="1086"
                y="664"
                textAnchor="middle"
                fontFamily="'Noto Serif Bengali', 'Hind Siliguri', serif"
                fontStyle="italic"
                fontWeight="800"
                fontSize={instructionNote.length > 44 ? '40' : instructionNote.length > 32 ? '48' : '54'}
                fill="#000000"
              >
                {instructionNote}
              </text>
            </svg>
          )}
        </div>
      )}

      {/* =========================================================================
          HEADER 4: 100% EXACT MASTER REPLICA OF USER UPLOADED 2ND BANNER
          - Clean double frame, rounded corners, floral wings on black capsule pill
          - When default: displays the original untouched high-res master image (/exact_user_header_2.png).
          - When edited: displays the exact artwork frame with custom dynamic text overlaid.
          ========================================================================= */}
      {format === 'header_4_wings' && (
        <div className="w-full relative select-none">
          {isDefaultExact2 ? (
            <img
              src="/exact_user_header_2.png"
              alt="School Header Banner 2"
              className="w-full h-auto block select-none rounded-[10px] sm:rounded-[14px]"
              style={{ aspectRatio: '2172 / 724' }}
            />
          ) : (
            <svg
              viewBox="0 0 2172 724"
              className="w-full h-auto block select-none"
              xmlns="http://www.w3.org/2000/svg"
              style={{ aspectRatio: '2172 / 724' }}
            >
              {/* Background artwork containing clean rounded double borders, capsule pill, 4-petal floral wings, stadium box, and horizontal divider lines */}
              <image href="/header_template_clean_2.png" x="0" y="0" width="2172" height="724" preserveAspectRatio="none" />

              {/* 1. School Name (Centered, Bold, Condensed Serif) */}
              <text
                x="1086"
                y="145"
                textAnchor="middle"
                fontFamily="'Times New Roman', 'Noto Serif Bengali', serif"
                fontWeight="900"
                fontSize={schoolName.length > 26 ? '78' : '96'}
                letterSpacing="2"
                fill="#000000"
              >
                {schoolName}
              </text>

              {/* 2. Subtitle / Address with horizontal connector lines */}
              <line x1="540" y1="213" x2="1630" y2="213" stroke="#000000" strokeWidth="6" />
              <rect
                x={Math.max(540, 1086 - (address.length * 16))}
                y="175"
                width={Math.min(1080, address.length * 32 + 40)}
                height="75"
                fill="#ffffff"
              />
              <text
                x="1086"
                y="238"
                textAnchor="middle"
                fontFamily="'Times New Roman', 'Noto Serif Bengali', serif"
                fontWeight="900"
                fontSize="52"
                letterSpacing="1"
                fill="#000000"
              >
                {address}
              </text>

              {/* 3. Exam Name (White on Black Capsule Cartouche) */}
              <text
                x="1086"
                y="386"
                textAnchor="middle"
                fontFamily="'Hind Siliguri', 'Noto Serif Bengali', sans-serif"
                fontWeight="900"
                fontSize={examName.length > 20 ? '66' : '80'}
                letterSpacing="1.5"
                fill="#ffffff"
              >
                {examName}
              </text>

              {/* 4. Academic Info (Inside Stadium Box) */}
              <text
                x="280"
                y="544"
                textAnchor="middle"
                fontFamily="'Hind Siliguri', sans-serif"
                fontWeight="900"
                fontSize="44"
                fill="#000000"
              >
                {isBn ? 'শ্রেণি:' : 'Class:'} {classText}
              </text>
              <text x="540" y="544" textAnchor="middle" fontSize="48" fontWeight="900" fill="#000000">|</text>

              <text
                x="830"
                y="544"
                textAnchor="middle"
                fontFamily="'Hind Siliguri', sans-serif"
                fontWeight="900"
                fontSize="44"
                fill="#000000"
              >
                {isBn ? 'বিষয়:' : 'Subject:'} {subjectText}
              </text>
              <text x="1110" y="544" textAnchor="middle" fontSize="48" fontWeight="900" fill="#000000">|</text>

              <text
                x="1420"
                y="544"
                textAnchor="middle"
                fontFamily="'Hind Siliguri', sans-serif"
                fontWeight="900"
                fontSize="44"
                fill="#000000"
              >
                {isBn ? 'সময়:' : 'Time:'} {durationText}
              </text>
              <text x="1710" y="544" textAnchor="middle" fontSize="48" fontWeight="900" fill="#000000">|</text>

              <text
                x="1930"
                y="544"
                textAnchor="middle"
                fontFamily="'Hind Siliguri', sans-serif"
                fontWeight="900"
                fontSize="44"
                fill="#000000"
              >
                {isBn ? 'পূর্ণমান:' : 'Full Marks:'} {marksText}
              </text>

              {/* 5. Instruction Note with horizontal connector lines */}
              <line x1="510" y1="644" x2="1660" y2="644" stroke="#000000" strokeWidth="5" />
              <rect
                x={Math.max(510, 1086 - (instructionNote.length * 13))}
                y="610"
                width={Math.min(1140, instructionNote.length * 26 + 40)}
                height="65"
                fill="#ffffff"
              />
              <text
                x="1086"
                y="656"
                textAnchor="middle"
                fontFamily="'Hind Siliguri', sans-serif"
                fontStyle="italic"
                fontWeight="800"
                fontSize="40"
                fill="#000000"
              >
                {instructionNote}
              </text>
            </svg>
          )}
        </div>
      )}

      {/* =========================================================================
          HEADER 2: STAR PLAQUE & CORNER RIBBONS
          ========================================================================= */}
      {format === 'header_2_star' && (
        <div className="w-full relative border-[2.5px] sm:border-[3.5px] border-black p-2 sm:p-3.5 bg-white overflow-hidden rounded-xs">
          <div className="absolute top-0 left-0 w-8 h-8 sm:w-12 sm:h-12 bg-black [clip-path:polygon(0_0,100%_0,0_100%)] pointer-events-none" />
          <div className="absolute top-0 right-0 w-8 h-8 sm:w-12 sm:h-12 bg-black [clip-path:polygon(0_0,100%_0,100%_100%)] pointer-events-none" />

          <div className="w-full flex flex-col items-center justify-center gap-1 sm:gap-1.5 text-black">
            <h1
              className="font-serif font-black tracking-wider uppercase text-black leading-tight text-center"
              style={{
                fontSize: isLandscape ? 'clamp(17px, 2.7vw, 29px)' : 'clamp(19px, 3.4vw, 36px)',
                letterSpacing: '0.04em',
                fontWeight: 900,
              }}
            >
              {schoolName}
            </h1>

            <div className="w-full flex items-center justify-center gap-2 sm:gap-4 my-0.5 max-w-4xl">
              <div className="flex-1 h-[1.5px] sm:h-[2px] bg-black" />
              <span className="font-serif font-bold text-black text-center text-xs sm:text-base md:text-lg tracking-wide whitespace-nowrap px-1">
                {address}
              </span>
              <div className="flex-1 h-[1.5px] sm:h-[2px] bg-black" />
            </div>

            <div className="my-0.5 flex items-center justify-center">
              <div className="px-6 sm:px-10 py-1 sm:py-1.5 bg-black text-white flex items-center justify-center gap-2 sm:gap-4 rounded-full shadow-none border border-black">
                <span className="text-white text-xs sm:text-base select-none">★</span>
                <span className="font-['Hind_Siliguri',sans-serif] font-black text-white text-xs sm:text-base md:text-xl tracking-wider">
                  {examName}
                </span>
                <span className="text-white text-xs sm:text-base select-none">★</span>
              </div>
            </div>

            <div className="w-full max-w-4xl px-3 sm:px-6 py-1 sm:py-1.5 border-[1.5px] sm:border-[2px] border-black bg-white flex items-center justify-between text-black font-extrabold text-[10.5px] sm:text-xs md:text-sm my-0.5 rounded-xs">
              <div className="flex-1 text-center truncate">
                <span>{isBn ? 'শ্রেণি:' : 'Class:'} <strong className="font-black text-black">{classText}</strong></span>
              </div>
              <span className="text-black font-black px-1 sm:px-2">|</span>
              <div className="flex-1 text-center truncate">
                <span>{isBn ? 'বিষয়:' : 'Subject:'} <strong className="font-black text-black">{subjectText}</strong></span>
              </div>
              <span className="text-black font-black px-1 sm:px-2">|</span>
              <div className="flex-1 text-center truncate">
                <span>{isBn ? 'সময়:' : 'Time:'} <strong className="font-black text-black">{durationText}</strong></span>
              </div>
              <span className="text-black font-black px-1 sm:px-2">|</span>
              <div className="flex-1 text-center truncate">
                <span>{isBn ? 'পূর্ণমান:' : 'Full Marks:'} <strong className="font-black text-black">{marksText}</strong></span>
              </div>
            </div>

            <div className="w-full flex items-center justify-center gap-2 mt-0.5 text-black font-bold text-[10px] sm:text-[11.5px] md:text-[13px] italic">
              <span className="flex-1 max-w-[80px] sm:max-w-[120px] h-[1.5px] bg-black inline-block" />
              <span className="font-semibold text-center px-1">{instructionNote}</span>
              <span className="flex-1 max-w-[80px] sm:max-w-[120px] h-[1.5px] bg-black inline-block" />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          HEADER 3: 4-CORNER FLORAL VINTAGE FRAME
          ========================================================================= */}
      {format === 'header_3_corners' && (
        <div className="w-full relative border-[2.5px] sm:border-[3.5px] border-black p-3 sm:p-4 bg-white rounded-lg">
          <div className="absolute top-1 left-1 w-6 h-6 sm:w-8 sm:h-8 text-black fill-current pointer-events-none">
            <svg viewBox="0 0 32 32" className="w-full h-full">
              <path d="M2 2 C12 4 20 12 22 22 C12 20 4 12 2 2 Z" />
              <circle cx="16" cy="16" r="2" />
            </svg>
          </div>
          <div className="absolute top-1 right-1 w-6 h-6 sm:w-8 sm:h-8 text-black fill-current pointer-events-none transform -scale-x-100">
            <svg viewBox="0 0 32 32" className="w-full h-full">
              <path d="M2 2 C12 4 20 12 22 22 C12 20 4 12 2 2 Z" />
              <circle cx="16" cy="16" r="2" />
            </svg>
          </div>
          <div className="absolute bottom-1 left-1 w-6 h-6 sm:w-8 sm:h-8 text-black fill-current pointer-events-none transform -scale-y-100">
            <svg viewBox="0 0 32 32" className="w-full h-full">
              <path d="M2 2 C12 4 20 12 22 22 C12 20 4 12 2 2 Z" />
              <circle cx="16" cy="16" r="2" />
            </svg>
          </div>
          <div className="absolute bottom-1 right-1 w-6 h-6 sm:w-8 sm:h-8 text-black fill-current pointer-events-none transform -scale-x-100 -scale-y-100">
            <svg viewBox="0 0 32 32" className="w-full h-full">
              <path d="M2 2 C12 4 20 12 22 22 C12 20 4 12 2 2 Z" />
              <circle cx="16" cy="16" r="2" />
            </svg>
          </div>

          <div className="w-full flex flex-col items-center justify-center gap-1 sm:gap-1.5 text-black">
            <h1
              className="font-serif font-black tracking-wider uppercase text-black leading-tight text-center"
              style={{
                fontSize: isLandscape ? 'clamp(17px, 2.7vw, 29px)' : 'clamp(19px, 3.4vw, 36px)',
                letterSpacing: '0.04em',
                fontWeight: 900,
              }}
            >
              {schoolName}
            </h1>

            <div className="w-full flex items-center justify-center gap-2 sm:gap-3 my-0.5 max-w-4xl">
              <div className="flex-1 h-[1.5px] bg-black max-w-[140px]" />
              <span className="text-black text-xs">◆</span>
              <span className="font-serif font-bold text-black text-center text-xs sm:text-base md:text-lg tracking-wide whitespace-nowrap px-1">
                {address}
              </span>
              <span className="text-black text-xs">◆</span>
              <div className="flex-1 h-[1.5px] bg-black max-w-[140px]" />
            </div>

            <div className="w-full flex items-center justify-center gap-2 my-0.5">
              <span className="text-black text-sm select-none">──◆</span>
              <div className="px-5 sm:px-8 py-1 sm:py-1.5 bg-black text-white flex items-center justify-center gap-2 rounded-md border border-black">
                <span className="text-white text-xs select-none">✦</span>
                <span className="font-['Hind_Siliguri',sans-serif] font-black text-white text-xs sm:text-base md:text-xl tracking-wider">
                  {examName}
                </span>
                <span className="text-white text-xs select-none">✦</span>
              </div>
              <span className="text-black text-sm select-none">◆──</span>
            </div>

            <div className="w-full max-w-4xl px-3 sm:px-6 py-1 sm:py-1.5 rounded-full border-[1.5px] sm:border-[2px] border-black bg-white flex items-center justify-between text-black font-extrabold text-[10.5px] sm:text-xs md:text-sm my-0.5">
              <div className="flex-1 text-center truncate">
                <span>{isBn ? 'শ্রেণি:' : 'Class:'} <strong className="font-black text-black">{classText}</strong></span>
              </div>
              <span className="text-black font-black px-1 sm:px-2">|</span>
              <div className="flex-1 text-center truncate">
                <span>{isBn ? 'বিষয়:' : 'Subject:'} <strong className="font-black text-black">{subjectText}</strong></span>
              </div>
              <span className="text-black font-black px-1 sm:px-2">|</span>
              <div className="flex-1 text-center truncate">
                <span>{isBn ? 'সময়:' : 'Time:'} <strong className="font-black text-black">{durationText}</strong></span>
              </div>
              <span className="text-black font-black px-1 sm:px-2">|</span>
              <div className="flex-1 text-center truncate">
                <span>{isBn ? 'পূর্ণমান:' : 'Full Marks:'} <strong className="font-black text-black">{marksText}</strong></span>
              </div>
            </div>

            <div className="w-full flex items-center justify-center gap-2 mt-0.5 text-black font-bold text-[10px] sm:text-[11.5px] md:text-[13px] italic">
              <span className="flex-1 max-w-[80px] sm:max-w-[120px] h-[1.5px] bg-black inline-block" />
              <span className="font-semibold text-center px-1">{instructionNote}</span>
              <span className="flex-1 max-w-[80px] sm:max-w-[120px] h-[1.5px] bg-black inline-block" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
