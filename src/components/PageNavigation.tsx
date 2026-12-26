import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Bookmark,
  ChevronUp,
  ChevronDown,
  Minus,
  X,
} from 'lucide-react';

type BottomNavigationState = 'expanded' | 'compact' | 'minimized';

interface PageNavigationProps {
  currentPage: number; // 1-indexed
  totalPages: number;
  onPageChange: (newPage: number) => void;
  zoomLevel: number;
  onZoomChange: (newZoom: number) => void;
  onOpenBookmarks: () => void;
  bookmarksCount: number;
  state: BottomNavigationState;
  onStateChange: (state: BottomNavigationState) => void;
  onReservedSpaceChange: (space: number) => void;
}

export const PageNavigation: React.FC<PageNavigationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  zoomLevel,
  onZoomChange,
  onOpenBookmarks,
  bookmarksCount,
  state,
  onStateChange,
  onReservedSpaceChange,
}) => {
  const [jumpInput, setJumpInput] = useState<string>('');
  const [showJumpForm, setShowJumpForm] = useState(false);
  const navigationRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const navigation = navigationRef.current;
    if (!navigation) return;

    const updateReservedSpace = () => {
      const reservedSpace =
        window.innerHeight - navigation.getBoundingClientRect().top + 8;
      onReservedSpaceChange(Math.max(0, Math.ceil(reservedSpace)));
    };

    updateReservedSpace();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(updateReservedSpace);
    observer?.observe(navigation);
    window.addEventListener('resize', updateReservedSpace);
    window.visualViewport?.addEventListener('resize', updateReservedSpace);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateReservedSpace);
      window.visualViewport?.removeEventListener('resize', updateReservedSpace);
    };
  }, [onReservedSpaceChange, state]);

  const handlePrev = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const page = parseInt(e.target.value, 10);
    if (!isNaN(page)) {
      onPageChange(page);
    }
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseInt(jumpInput, 10);
    if (!isNaN(target) && target >= 1 && target <= totalPages) {
      onPageChange(target);
      setShowJumpForm(false);
      setJumpInput('');
    }
  };

  if (state === 'minimized') {
    return (
      <div ref={navigationRef} className="fixed bottom-2 left-1/2 -translate-x-1/2 z-30">
        <button
          type="button"
          onClick={() => onStateChange('expanded')}
          className="flex h-6 w-28 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/80 text-amber-300 shadow-lg backdrop-blur-md"
          aria-label="顯示頁面工具列"
          title="顯示頁面工具列"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (state === 'compact') {
    return (
      <div ref={navigationRef} className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30">
        <div className="flex items-center gap-0 rounded-full border border-slate-700/80 bg-slate-900/95 p-1 shadow-2xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => onStateChange('expanded')}
            className="flex items-center gap-2 rounded-full py-1.5 pl-3 pr-1 text-xs font-mono font-bold text-slate-200 hover:text-amber-300"
            title="展開頁面工具列"
          >
            <span className="text-amber-400">{currentPage}</span> / {totalPages} 頁
            <ChevronUp className="h-4 w-4 text-slate-400" />
          </button>
          <button
            type="button"
            onClick={() => onStateChange('minimized')}
            className="rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
            aria-label="縮成細條"
            title="縮成細條"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={navigationRef} className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-2xl w-[94%] sm:w-auto">
      <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-2xl px-3 py-2 sm:px-5 sm:py-2.5 flex items-center justify-between gap-2.5 text-slate-200">
        {/* Previous Page */}
        <button
          onClick={handlePrev}
          disabled={currentPage <= 1}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-30 disabled:pointer-events-none transition-all text-slate-200 border border-slate-700/60 shadow-xs"
          title="上一頁 (鍵盤 Left Arrow)"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Page Slider & Direct Jump Indicator */}
        <div className="flex items-center gap-3 flex-1 min-w-[120px] max-w-xs">
          <input
            type="range"
            min={1}
            max={totalPages}
            value={currentPage}
            onChange={handleSliderChange}
            className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-400 hover:accent-amber-300 transition-all"
          />

          {/* Current Page display / Jump trigger */}
          <div className="relative flex-shrink-0">
            {showJumpForm ? (
              <form onSubmit={handleJumpSubmit} className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={jumpInput}
                  onChange={(e) => setJumpInput(e.target.value)}
                  placeholder={`${currentPage}`}
                  autoFocus
                  className="w-12 bg-slate-800 border border-amber-400 text-amber-300 text-xs text-center font-bold font-mono py-1 rounded-lg focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="bg-amber-500 text-slate-950 text-xs font-bold px-2 py-1 rounded-lg hover:bg-amber-400"
                >
                  GO
                </button>
              </form>
            ) : (
              <button
                onClick={() => setShowJumpForm(true)}
                className="text-xs font-mono font-bold text-slate-200 bg-slate-800/80 hover:bg-slate-700 hover:text-amber-300 px-2.5 py-1 rounded-lg border border-slate-700/60 transition-all flex items-center gap-1 whitespace-nowrap"
                title="點擊直接輸入跳頁"
              >
                <span className="text-amber-400">{currentPage}</span> / {totalPages}
              </button>
            )}
          </div>
        </div>

        {/* Next Page */}
        <button
          onClick={handleNext}
          disabled={currentPage >= totalPages}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-30 disabled:pointer-events-none transition-all text-slate-200 border border-slate-700/60 shadow-xs"
          title="下一頁 (鍵盤 Right Arrow)"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div className="h-5 w-px bg-slate-800 hidden sm:block" />

        {/* Zoom Controls */}
        <div className="hidden sm:flex items-center gap-1 bg-slate-800/80 rounded-xl p-0.5 border border-slate-700/60">
          <button
            onClick={() => onZoomChange(Math.max(1.0, zoomLevel - 0.15))}
            disabled={zoomLevel <= 1.0}
            className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 disabled:opacity-30 transition-colors"
            title="縮小"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono font-bold px-1 text-amber-300 min-w-[38px] text-center">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            onClick={() => onZoomChange(Math.min(2.0, zoomLevel + 0.15))}
            disabled={zoomLevel >= 2.0}
            className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 disabled:opacity-30 transition-colors"
            title="放大"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          {zoomLevel !== 1.0 && (
            <button
              onClick={() => onZoomChange(1.0)}
              className="p-1.5 rounded-lg hover:bg-slate-700 text-amber-400 transition-colors"
              title="重設大小"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Bookmarks Drawer Trigger */}
        <button
          onClick={onOpenBookmarks}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-amber-300 border border-slate-700/60 transition-colors relative"
          title="劃線書籤與筆記"
        >
          <Bookmark className="w-4 h-4" />
          {bookmarksCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold flex items-center justify-center">
              {bookmarksCount}
            </span>
          )}
        </button>

        {/* Collapse Bar Button */}
        <button
          onClick={() => onStateChange('compact')}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700/60 transition-colors"
          title="收合為頁數"
          aria-label="收合為頁數"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
