import React, { useState } from 'react';
import { X, Bookmark, Plus, Trash2, Calendar, Edit3, Hand } from 'lucide-react';
import { Book, Bookmark as BookmarkType } from '../types';

interface BookmarksDrawerProps {
  book: Book;
  currentPage: number;
  bookmarks: BookmarkType[];
  isLoading: boolean;
  onAddBookmark: (bookmark: Omit<BookmarkType, 'id' | 'createdAt'>) => void;
  onUpdateBookmark: (
    id: string,
    updates: Pick<BookmarkType, 'title' | 'note' | 'color'>
  ) => void;
  onRemoveBookmark: (id: string) => void;
  onJumpToPage: (pageNumber: number) => void;
  onClose: () => void;
}

export const BookmarksDrawer: React.FC<BookmarksDrawerProps> = ({
  book,
  currentPage,
  bookmarks,
  isLoading,
  onAddBookmark,
  onUpdateBookmark,
  onRemoveBookmark,
  onJumpToPage,
  onClose,
}) => {
  const [title, setTitle] = useState(`第 ${currentPage} 頁隨手記`);
  const [note, setNote] = useState('');
  const [selectedColor, setSelectedColor] = useState('#f59e0b');
  const [editingBookmarkId, setEditingBookmarkId] = useState<string | null>(null);

  const colors = ['#f59e0b', '#38bdf8', '#10b981', '#ec4899', '#a855f7'];

  const resetForm = () => {
    setEditingBookmarkId(null);
    setTitle(`第 ${currentPage} 頁隨手記`);
    setNote('');
    setSelectedColor('#f59e0b');
  };

  const handlePageJump = (pageNumber: number) => {
    if (!editingBookmarkId && title === `第 ${currentPage} 頁隨手記`) {
      setTitle(`第 ${pageNumber} 頁隨手記`);
    }
    onJumpToPage(pageNumber);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const bookmarkData = {
      title: title.trim(),
      note: note.trim() || undefined,
      color: selectedColor,
    };

    if (editingBookmarkId) {
      onUpdateBookmark(editingBookmarkId, bookmarkData);
    } else {
      onAddBookmark({ ...bookmarkData, pageNumber: currentPage });
    }
    resetForm();
  };

  const currentPageImage = book.pages.find((page) => page.pageNumber === currentPage);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-6xl h-full max-h-[calc(100dvh-1rem)] bg-slate-900 border border-slate-800 rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bookmark className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-100">書籤與閱讀筆記</h2>
              <p className="text-xs text-slate-400 truncate">{book.title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
          <section className="flex h-[34vh] min-h-[220px] flex-shrink-0 flex-col border-b border-slate-800 bg-slate-950/70 p-3 sm:p-4 lg:h-auto lg:min-h-0 lg:flex-1 lg:border-b-0 lg:border-r">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">
                第 {currentPage} / {book.totalPages} 頁
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageJump(Math.max(1, currentPage - 1))}
                  disabled={currentPage <= 1}
                  className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-200 disabled:opacity-40"
                  aria-label="上一頁"
                >
                  上一頁
                </button>
                <button
                  type="button"
                  onClick={() => handlePageJump(Math.min(book.totalPages, currentPage + 1))}
                  disabled={currentPage >= book.totalPages}
                  className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-200 disabled:opacity-40"
                  aria-label="下一頁"
                >
                  下一頁
                </button>
              </div>
            </div>
            <div className="flex flex-1 min-h-0 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
              {currentPageImage ? (
                <img
                  src={currentPageImage.dataUrl}
                  alt={`第 ${currentPage} 頁`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-500">
                  <Hand className="h-8 w-8 opacity-50" />
                  <span className="text-xs">此頁目前沒有預覽</span>
                </div>
              )}
            </div>
          </section>

          <section className="flex min-h-0 flex-1 flex-col lg:w-[440px] lg:flex-none">
            <div className="flex-shrink-0 border-b border-slate-800/80 bg-slate-800/30 p-4">
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-400">
                    {editingBookmarkId ? '編輯隨手筆記' : `新增第 ${currentPage} 頁筆記`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {colors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`h-4 w-4 rounded-full transition-transform ${
                          selectedColor === color
                            ? 'scale-125 ring-2 ring-white/60'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: color }}
                        aria-label={`選擇標籤顏色 ${color}`}
                      />
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="筆記標題..."
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-hidden"
                />
                <textarea
                  placeholder="記下這一頁的想法或重點..."
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-hidden"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={isLoading || !title.trim()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-md transition-all hover:bg-amber-400 disabled:opacity-40"
                  >
                    {editingBookmarkId ? (
                      <Edit3 className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    <span>{editingBookmarkId ? '儲存修改' : '新增筆記'}</span>
                  </button>
                  {editingBookmarkId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-xl bg-slate-700 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-600"
                    >
                      取消
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="flex-1 min-h-0 space-y-3 overflow-y-auto p-4">
              <div className="text-xs font-bold text-slate-300">
                隨手筆記 ({bookmarks.length})
              </div>
              {isLoading ? (
                <div className="space-y-2 py-8 text-center text-slate-500">
                  <Bookmark className="mx-auto h-8 w-8 animate-pulse opacity-30" />
                  <p className="text-xs">正在載入書籤與閱讀筆記…</p>
                </div>
              ) : bookmarks.length === 0 ? (
                <div className="space-y-2 py-8 text-center text-slate-500">
                  <Bookmark className="mx-auto h-8 w-8 opacity-30" />
                  <p className="text-xs">還沒有筆記，先記下此頁的閱讀想法吧。</p>
                </div>
              ) : (
                bookmarks.map((bookmark) => (
                  <article
                    key={bookmark.id}
                    className={`space-y-2 rounded-2xl border p-3 transition-colors ${
                      editingBookmarkId === bookmark.id
                        ? 'border-amber-500/60 bg-amber-500/5'
                        : 'border-slate-700/80 bg-slate-800/60 hover:border-amber-500/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handlePageJump(bookmark.pageNumber)}
                        className="flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                            style={{ backgroundColor: bookmark.color }}
                          />
                          <span className="text-xs font-bold text-slate-200 transition-colors hover:text-amber-300">
                            {bookmark.title}
                          </span>
                        </div>
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handlePageJump(bookmark.pageNumber)}
                          className="rounded-md bg-slate-700 px-2 py-0.5 text-[11px] font-mono font-bold text-amber-300 transition-colors hover:bg-amber-500 hover:text-slate-950"
                        >
                          第 {bookmark.pageNumber} 頁
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBookmarkId(bookmark.id);
                            setTitle(bookmark.title);
                            setNote(bookmark.note ?? '');
                            setSelectedColor(bookmark.color);
                            onJumpToPage(bookmark.pageNumber);
                          }}
                          className="rounded p-1 text-slate-500 transition-colors hover:text-amber-300"
                          title="編輯筆記"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingBookmarkId === bookmark.id) resetForm();
                            onRemoveBookmark(bookmark.id);
                          }}
                          className="rounded p-1 text-slate-500 transition-colors hover:text-red-400"
                          title="刪除筆記"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {bookmark.note && (
                      <p className="rounded-xl bg-slate-900/60 p-2 text-xs leading-relaxed text-slate-400">
                        {bookmark.note}
                      </p>
                    )}
                    <div className="flex items-center gap-1 text-[10px] text-slate-500">
                      <Calendar className="h-3 w-3" />
                      <span>{bookmark.createdAt}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
