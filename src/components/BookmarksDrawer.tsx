import React, { useState } from 'react';
import { X, Bookmark, Plus, Trash2, Tag, Calendar } from 'lucide-react';
import { Bookmark as BookmarkType } from '../types';

interface BookmarksDrawerProps {
  currentPage: number;
  bookmarks: BookmarkType[];
  isLoading: boolean;
  onAddBookmark: (bookmark: Omit<BookmarkType, 'id' | 'createdAt'>) => void;
  onRemoveBookmark: (id: string) => void;
  onJumpToPage: (pageNumber: number) => void;
  onClose: () => void;
}

export const BookmarksDrawer: React.FC<BookmarksDrawerProps> = ({
  currentPage,
  bookmarks,
  isLoading,
  onAddBookmark,
  onRemoveBookmark,
  onJumpToPage,
  onClose,
}) => {
  const [title, setTitle] = useState(`第 ${currentPage} 頁隨手記`);
  const [note, setNote] = useState('');
  const [selectedColor, setSelectedColor] = useState('#f59e0b');

  const colors = ['#f59e0b', '#38bdf8', '#10b981', '#ec4899', '#a855f7'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onAddBookmark({
      pageNumber: currentPage,
      title: title.trim(),
      note: note.trim(),
      color: selectedColor,
    });

    setTitle(`第 ${currentPage} 頁隨手記`);
    setNote('');
  };

  const isCurrentPageBookmarked = bookmarks.some((b) => b.pageNumber === currentPage);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex justify-end animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-slate-100">書籤與閱讀筆記</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Add Bookmark Form */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-800/30">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400">新增目前第 {currentPage} 頁書籤</span>
              <div className="flex items-center gap-1.5">
                {colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`w-4 h-4 rounded-full transition-transform ${
                      selectedColor === c ? 'scale-125 ring-2 ring-white/60' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <input
              type="text"
              placeholder="書籤標題..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-hidden focus:border-amber-400"
            />

            <textarea
              placeholder="心得記錄或重點筆記 (選填)..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-hidden focus:border-amber-400 resize-none"
            />

            <button
              type="submit"
              disabled={isLoading || (isCurrentPageBookmarked && !note)}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>{isCurrentPageBookmarked ? '再新增一筆書籤筆記' : '釘選此頁為書籤'}</span>
            </button>
          </form>
        </div>

        {/* Bookmarks List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <div className="text-center py-12 text-slate-500 space-y-2">
              <Bookmark className="w-10 h-10 mx-auto opacity-30 animate-pulse" />
              <p className="text-xs">正在載入書籤與閱讀筆記…</p>
            </div>
          ) : bookmarks.length === 0 ? (
            <div className="text-center py-12 text-slate-500 space-y-2">
              <Bookmark className="w-10 h-10 mx-auto opacity-30" />
              <p className="text-xs">尚無釘選書籤或筆記</p>
            </div>
          ) : (
            bookmarks.map((b) => (
              <div
                key={b.id}
                className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-3 space-y-2 relative group hover:border-amber-500/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => {
                      onJumpToPage(b.pageNumber);
                      onClose();
                    }}
                    className="text-left flex-1"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: b.color }}
                      />
                      <span className="font-bold text-xs text-slate-200 hover:text-amber-300 transition-colors">
                        {b.title}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        onJumpToPage(b.pageNumber);
                        onClose();
                      }}
                      className="text-[11px] font-mono bg-slate-700 hover:bg-amber-500 hover:text-slate-950 text-amber-300 font-bold px-2 py-0.5 rounded-md transition-colors"
                    >
                      第 {b.pageNumber} 頁
                    </button>
                    <button
                      onClick={() => onRemoveBookmark(b.id)}
                      className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                      title="刪除書籤"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {b.note && <p className="text-xs text-slate-400 bg-slate-900/60 p-2 rounded-xl leading-relaxed">{b.note}</p>}

                <div className="text-[10px] text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>{b.createdAt}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
