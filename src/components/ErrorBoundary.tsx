import React from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#040814] text-white flex flex-col items-center justify-center p-6 text-center font-['Readex_Pro',sans-serif]">
          <div className="max-w-md w-full bg-[#0b1021] border border-white/15 rounded-3xl p-8 space-y-4 shadow-2xl">
            <h2 className="text-xl font-black text-white">حدث خطأ غير متوقع</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              تم رصد تعارض في حالة الجلسة المحفوظة. يمكنك إعادة تحميل التطبيق لاستعادة اللعب بسلاسة.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="px-5 py-2.5 bg-white text-black font-bold text-xs rounded-full cursor-pointer"
              >
                إعادة المحاولة
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('efootball_career_save_v1');
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="px-5 py-2.5 bg-white/10 text-white border border-white/20 font-bold text-xs rounded-full cursor-pointer"
              >
                بدء جلسة نظيفة
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
