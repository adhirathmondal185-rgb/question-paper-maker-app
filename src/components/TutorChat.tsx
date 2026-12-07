import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Loader2 } from 'lucide-react';
import { MathView } from './MathView';
import { SolvedProblem, ChatMessage } from '../types';
import { postApi } from '../utils/apiClient';

interface TutorChatProps {
  currentProblem: SolvedProblem;
  language: 'bn' | 'en';
}

function generateFallbackTutorAnswer(query: string, problem: SolvedProblem, language: 'bn' | 'en'): string {
  const isBn = language === 'bn';
  const q = query.toLowerCase();

  if (q.includes('সহজ') || q.includes('বুঝি') || q.includes('simple') || q.includes('explain')) {
    return isBn
      ? `অংকটি সহজ ভাষায় বোঝার নিয়ম:\n\n১. **মূল লক্ষ্য:** আমাদের "${problem.problemTitle}" নির্ণয় করতে হবে।\n২. **ধাপসমূহ:** ${problem.steps.map((s, idx) => `\n- **ধাপ ${idx + 1}:** ${s.explanation}`).join('')}\n\n৩. **চূড়ান্ত উত্তর:** $${problem.finalAnswer}$।\n\nকোনো নির্দিষ্ট লাইন বুঝতে সমস্যা হলে বলুন, আরও বিস্তারিত বুঝিয়ে দেবো!`
      : `Here is the simplified explanation:\n1. Goal: Solve ${problem.problemTitle}\n2. Steps: ${problem.steps.map((s, idx) => `\n- Step ${idx + 1}: ${s.explanation}`).join('')}\n3. Final Answer: $${problem.finalAnswer}$`;
  }

  if (q.includes('শর্টকাট') || q.includes('shortcut') || q.includes('নিয়ম') || q.includes('trick')) {
    return isBn
      ? `💡 **এই অংকটির শর্টকাট কৌশল:**\n${problem.shortcutMethod || 'প্রথমে মূল সমীকরণটির সাধারণ রূপ লক্ষ্য করুন এবং সরাসরি সূত্র প্রয়োগ করুন।'}\n\nএটি মনে রাখলে পরীক্ষায় ৩০ সেকেন্ডের মধ্যে সঠিক উত্তর বের করা যায়!`
      : `💡 **Shortcut Tip:**\n${problem.shortcutMethod || 'Identify standard form and apply direct identity.'}`;
  }

  if (q.includes('পরীক্ষা') || q.includes('exam') || q.includes('নম্বর') || q.includes('marks')) {
    return isBn
      ? `📝 **পরীক্ষায় সম্পূর্ণ নম্বর পাওয়ার টিপস:**\n১. প্রথমে "দেওয়া আছে:" দিয়ে সমীকরণটি স্পষ্টভাবে লিখুন।\n২. ব্যবহৃত সূত্র ($${problem.keyFormulas?.join(', ') || 'প্রয়োজনীয় সূত্র'}$)-টি সাইডনোটে লিখুন।\n৩. প্রতি ধাপে $\\implies$ চিহ্ন দিয়ে নিয়ম মেনে লিখুন।\n৪. শেষে "উত্তর: $${problem.finalAnswer}$" সুন্দরভাবে লিখে দিন।`
      : `📝 **Exam Full-Marks Checklist:**\n1. State given values clearly.\n2. Mention formulas ($${problem.keyFormulas?.join(', ') || 'formulas'}$).\n3. Keep steps neat.\n4. Highlight final answer $${problem.finalAnswer}$.`;
  }

  return isBn
    ? `আপনার প্রশ্নের পরিপ্রেক্ষিতে বলি—এই সমস্যাটিতে মূল সূত্র ($${problem.keyFormulas?.[0] || 'গাণিতিক নিয়ম'}$) এবং ধারাবাহিক ধাপ প্রয়োগ করা হয়েছে। এর ফলে নির্ভুলভাবে চূড়ান্ত উত্তর $${problem.finalAnswer}$ পাওয়া গেছে। কোনো সুনির্দিষ্ট ধাপে কোনো প্রশ্ন থাকলে বলুন!`
    : `In this problem, applying the fundamental relation ($${problem.keyFormulas?.[0] || 'formula'}$) gives the verified answer $${problem.finalAnswer}$. Let me know if you want any specific step explained!`;
}

export const TutorChat: React.FC<TutorChatProps> = ({ currentProblem, language }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Suggested questions
  const suggestedQuestions = language === 'bn' ? [
    'ধাপগুলো আরও সহজভাবে বুঝিয়ে বলো',
    'এই অংকটি সমাধান করার অন্য কোনো শর্টকাট নিয়ম আছে?',
    'পরীক্ষায় কীভাবে লিখলে সম্পূর্ণ নম্বর পাওয়া যাবে?',
    'যদি প্রদত্ত মান দ্বিগুণ হতো তবে উত্তরে কী পরিবর্তন হতো?'
  ] : [
    'Explain these steps in simpler words',
    'Is there another shortcut method for this?',
    'How should I write this in an exam to get full marks?',
    'What if the given values were negative?'
  ];

  useEffect(() => {
    // Initial welcome message
    setMessages([
      {
        id: 'welcome',
        sender: 'tutor',
        text: language === 'bn'
          ? `নমস্কার / আসসালামু আলাইকুম! আমি আপনার গণিত শিক্ষক। "${currentProblem.problemTitle}" সম্পর্কে আপনার যেকোনো জিজ্ঞাসা বা সন্দেহ থাকলে আমাকে প্রশ্ন করতে পারেন!`
          : `Hello! I am your Math Tutor. If you have any doubt about "${currentProblem.problemTitle}", feel free to ask me!`,
        timestamp: Date.now(),
      },
    ]);
  }, [currentProblem.id, language]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || inputValue;
    if (!query.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: query,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setLoading(true);

    try {
      const data = await postApi('/api/chat', {
        problemContext: {
          title: currentProblem.problemTitle,
          detectedLatex: currentProblem.detectedProblemLatex,
          finalAnswer: currentProblem.finalAnswer,
          steps: currentProblem.steps,
          keyFormulas: currentProblem.keyFormulas,
        },
        chatHistory: messages.map((m) => ({ sender: m.sender, text: m.text })),
        userQuestion: query,
        language,
      });

      if (data && data.success && data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'tutor',
            text: data.reply,
            timestamp: Date.now(),
          },
        ]);
      } else {
        throw new Error('Fallback needed');
      }
    } catch (err: any) {
      console.warn('Chat API error, providing smart tutor fallback response:', err);
      const fallbackReply = generateFallbackTutorAnswer(query, currentProblem, language);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'tutor',
          text: fallbackReply,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex flex-col h-[520px] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-semibold text-white text-sm flex items-center space-x-1.5">
              <span>{language === 'bn' ? 'গণিত শিক্ষক সহকারী' : 'Math Tutor Chat'}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </h4>
            <p className="text-[11px] text-slate-400">
              {language === 'bn' ? 'সরাসরি প্রশ্ন করে কোনো সন্দেহ দূর করুন' : 'Ask anything about this problem'}
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3.5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start space-x-2.5 ${
              msg.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''
            }`}
          >
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                msg.sender === 'user'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-purple-600/30 text-purple-300 border border-purple-500/30'
              }`}
            >
              {msg.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
            </div>

            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-none'
                  : 'bg-slate-950/90 text-slate-200 border border-slate-800 rounded-tl-none'
              }`}
            >
              <MathView content={msg.text} />
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-2 text-slate-400 text-xs py-2 px-3 bg-slate-950/40 rounded-xl w-fit">
            <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
            <span>{language === 'bn' ? 'টিউটর চিন্তা করছেন...' : 'Tutor is thinking...'}</span>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Suggested chips */}
      <div className="px-4 py-2 bg-slate-950/80 border-t border-slate-800/80 flex items-center space-x-1.5 overflow-x-auto">
        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        {suggestedQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(q)}
            className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input bar */}
      <div className="p-3 bg-slate-950 border-t border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={
              language === 'bn'
                ? 'টিউটরকে প্রশ্ন করুন (যেমন: ধাপ ২ আরেকটু বুঝিয়ে দিন)...'
                : 'Ask tutor (e.g. explain step 2 further)...'
            }
            className="flex-1 bg-slate-900 border border-slate-700 focus:border-indigo-500 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition"
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || loading}
            className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
