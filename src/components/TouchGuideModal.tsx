import React from 'react';
import { X, Hand, MousePointer, Smartphone, Sparkles, Check } from 'lucide-react';

interface TouchGuideModalProps {
  onClose: () => void;
}

export const TouchGuideModal: React.FC<TouchGuideModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto bg-slate-900 border border-slate-700/80 rounded-3xl p-6 shadow-2xl space-y-6 text-slate-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-100">手機觸控與翻頁操作指南</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-start gap-4 p-3.5 bg-slate-800/50 rounded-2xl border border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center flex-shrink-0">
              <Hand className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">1. 手機／平板左右滑動</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                在行動裝置螢幕上向左滑動前進下一頁，向右滑動返回上一頁。
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-3.5 bg-slate-800/50 rounded-2xl border border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center flex-shrink-0">
              <MousePointer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">2. 點擊書頁翻頁</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                電腦點擊書頁右側前往下一頁、左側返回上一頁，也可使用書本兩側箭頭。目前不支援拖曳頁角翻頁。
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-3.5 bg-slate-800/50 rounded-2xl border border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center flex-shrink-0">
              <Hand className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">3. 放大後拖曳平移</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                放大書頁後，按住並拖曳可移動閱讀內容；此操作只平移畫面，不會翻頁。縮回 100% 可回到置中。
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-3.5 bg-slate-800/50 rounded-2xl border border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">4. 電腦鍵盤快捷鍵</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                <kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-amber-300 font-mono">←</kbd>／<kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-amber-300 font-mono">PageUp</kbd> 上一頁；
                <kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-amber-300 font-mono">→</kbd>／<kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-amber-300 font-mono">PageDown</kbd>／<kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-amber-300 font-mono">Space</kbd> 下一頁；
                <kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-amber-300 font-mono">Home</kbd>／<kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-amber-300 font-mono">End</kbd> 跳至首頁／末頁。
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3 rounded-2xl text-xs transition-all shadow-lg flex items-center justify-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>瞭解！開始體驗閱讀</span>
        </button>
      </div>
    </div>
  );
};
