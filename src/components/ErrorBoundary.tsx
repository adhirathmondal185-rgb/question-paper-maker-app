import React, { Component, ErrorInfo, ReactNode } from 'react';
import { reportClientCrash } from '../services/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Question Paper Maker App Error:', error, errorInfo);
    reportClientCrash(
      error.message || 'React ErrorBoundary caught crash',
      errorInfo.componentStack || error.stack,
      typeof window !== 'undefined' ? window.location.pathname : 'app'
    ).catch(() => {});
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#0F2942] flex items-center justify-center text-amber-400 text-2xl font-black shadow-lg mb-4">
            QP
          </div>
          <h1 className="text-xl font-extrabold text-[#0F2942] mb-2">
            Question Paper Maker — পুনরায় লোড করুন
          </h1>
          <p className="text-xs text-slate-600 max-w-sm mb-6 leading-relaxed">
            একটি অপ্রত্যাশিত ত্রুটি দেখা দিয়েছে। আপনার সংরক্ষিত প্রশ্নপত্র নিরাপদ রয়েছে — নিচের বাটনে চাপ দিয়ে অ্যাপটি রিলোড করুন।
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-[#0F2942] hover:bg-[#163A5F] active:scale-95 text-white text-xs font-bold rounded-xl transition shadow-md cursor-pointer"
          >
            Reload App / রিলোড করুন
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
