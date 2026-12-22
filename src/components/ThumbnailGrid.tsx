import React, { useState, useEffect, useRef } from 'react';
import { X, Search, CheckCircle2, LayoutGrid, Square, LocateFixed } from 'lucide-react';
import { Book } from '../types';

interface ThumbnailGridProps {
  book: Book;
  currentPage: number;
  onPageSelect: (pageNumber: number) => void;
  onClose: () => void;
}

export const ThumbnailGrid: React.FC<ThumbnailGridProps> = ({
  book,
  currentPage,
  onPageSelect,
  onClose,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [columns, setColumns] = useState<1 | 2>(2);
  const activeItemRef = useRef<HTMLButtonElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const filteredPages = book.pages.filter((page) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      page.pageNumber.toString().includes(term) ||
      (page.textSnippet && page.textSnippet.toLowerCase().includes(term))
    );
  });

  // Automatically scroll to the active page when opened
  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeItemRef.current) {
        activeItemRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  const handleScrollToCurrent = () => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex justify-end animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between flex-shrink-0 bg-slate-900/90 backdrop-blur-sm">
          <div>
            <h2 className="text-base font-bold text-slate-100">頁面全景縮圖導覽</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              共 {book.totalPages} 頁 • 點擊直接跳轉閱讀
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Jump to current page button */}
            <button
              onClick={handleScrollToCurrent}
              className="p-1.5 sm:px-2 sm:py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300 text-xs font-semibold flex items-center gap-1 transition-colors border border-slate-700/60 cursor-pointer"
              title="定位至目前閱讀頁面"
            >
              <LocateFixed className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">目前頁面</span>
            </button>

            {/* Column density switch */}
            <div className="flex items-center bg-slate-800/80 rounded-xl p-0.5 border border-slate-700/60">
              <button
                onClick={() => setColumns(2)}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  columns === 2
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="雙欄縮圖檢視"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setColumns(1)}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  columns === 1
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="單欄放大檢視"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Close button */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer ml-1"
              title="關閉導覽 (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-3 border-b border-slate-800/80 flex-shrink-0 bg-slate-900/60">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="搜尋頁數或關鍵字..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700/80 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-200 focus:outline-hidden focus:border-amber-400 transition-colors"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 cursor-pointer"
                title="清除搜尋"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Container with explicit min-h-0 */}
        <div
          ref={scrollContainerRef}
          className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 overscroll-contain"
        >
          {filteredPages.length === 0 ? (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <Search className="w-8 h-8 mx-auto text-slate-500 opacity-60" />
              <p className="text-sm font-semibold text-slate-300">查無符合「{searchTerm}」的頁面</p>
              <p className="text-xs text-slate-500">請嘗試搜尋其他頁碼或文字關鍵字</p>
            </div>
          ) : (
            <div
              className={`grid gap-3.5 content-start ${
                columns === 1 ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {filteredPages.map((page) => {
                const isCurrent = page.pageNumber === currentPage;
                const pageAspect =
                  page.width && page.height
                    ? page.width / page.height
                    : book.aspectRatio || 0.707;

                return (
                  <button
                    key={page.pageNumber}
                    ref={isCurrent ? activeItemRef : undefined}
                    onClick={() => {
                      onPageSelect(page.pageNumber);
                      onClose();
                    }}
                    className={`group relative text-left rounded-2xl overflow-hidden border-2 transition-all p-2 flex flex-col bg-slate-800/60 hover:bg-slate-800 cursor-pointer shadow-md ${
                      isCurrent
                        ? 'border-amber-400 ring-2 ring-amber-400/20 shadow-amber-500/10 bg-slate-800/90'
                        : 'border-slate-800/90 hover:border-slate-600'
                    }`}
                  >
                    {/* Thumbnail Container with natural aspect ratio, min-height & shrink-0 */}
                    <div
                      className="w-full relative rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center shrink-0 border border-slate-700/60 shadow-inner"
                      style={{
                        aspectRatio: `${pageAspect}`,
                        minHeight: columns === 1 ? '240px' : '170px',
                      }}
                    >
                      <img
                        src={page.dataUrl}
                        alt={`第 ${page.pageNumber} 頁`}
                        loading="lazy"
                        className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-200"
                      />
                      {isCurrent && (
                        <div className="absolute top-2 right-2 bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full shadow-md flex items-center gap-1 text-[10px] font-black tracking-wide">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>目前</span>
                        </div>
                      )}
                    </div>

                    {/* Page Number & Jump Label */}
                    <div className="pt-2 px-0.5 flex items-center justify-between text-xs mt-1 shrink-0">
                      <span
                        className={`font-mono font-bold ${
                          isCurrent ? 'text-amber-400' : 'text-slate-200'
                        }`}
                      >
                        第 {page.pageNumber} 頁
                      </span>
                      <span
                        className={`text-[10px] transition-colors ${
                          isCurrent
                            ? 'text-amber-400/90 font-medium'
                            : 'text-slate-400 group-hover:text-amber-300'
                        }`}
                      >
                        點擊跳轉
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
