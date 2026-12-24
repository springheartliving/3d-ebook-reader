import React, { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  Sparkles,
  BookOpen,
  Layers,
  AlertCircle,
  FolderOpen,
  Edit3,
  Check,
  X,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Trash2,
  ArrowLeft,
  GripVertical,
} from 'lucide-react';
import { parsePdfFile, generateDemoBook } from '../utils/pdfHelper';
import { Book } from '../types';

interface DropZoneProps {
  uploadedBooks?: Book[];
  currentBook?: Book | null;
  onBookLoaded: (book: Book) => void;
  onAddBook?: (book: Book, file?: File) => void | Promise<void>;
  onRenameBook?: (id: string, newTitle: string) => void;
  onReorderBooks?: (books: Book[]) => void;
  onDeleteBook?: (id: string) => void;
  onReturnToReader?: () => void;
}

export const DropZone: React.FC<DropZoneProps> = ({
  uploadedBooks = [],
  currentBook = null,
  onBookLoaded,
  onAddBook,
  onRenameBook,
  onReorderBooks,
  onDeleteBook,
  onReturnToReader,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingText, setLoadingText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Rename state
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState<string>('');

  // Delete confirm state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Drag-and-drop reorder state
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // Sorting preset state
  const [activeSort, setActiveSort] = useState<'custom' | 'time' | 'name' | 'pages'>('custom');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const processFiles = async (files: FileList | File[]) => {
    const fileList = Array.from(files);
    const pdfFiles = fileList.filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );

    if (pdfFiles.length === 0) {
      setErrorMessage('請上傳格式為 PDF 的檔案');
      return;
    }

    setErrorMessage(null);
    setLoading(true);

    try {
      for (let idx = 0; idx < pdfFiles.length; idx++) {
        const file = pdfFiles[idx];
        setLoadingProgress(5);
        setLoadingText(
          pdfFiles.length > 1
            ? `正在解析第 ${idx + 1} / ${pdfFiles.length} 份 PDF (${file.name})...`
            : `正在載入 PDF 文件結構...`
        );

        const book = await parsePdfFile(file, (progress, current, total) => {
          setLoadingProgress(progress);
          setLoadingText(
            pdfFiles.length > 1
              ? `正在渲染第 ${idx + 1} / ${pdfFiles.length} 份 (${file.name}): ${current} / ${total} 頁...`
              : `正在渲染高解析度電子書頁面 (${current} / ${total} 頁)...`
          );
        });

        if (onAddBook) {
          await onAddBook(book, file);
        } else {
          onBookLoaded(book);
        }
      }
    } catch (err) {
      console.error('Failed to parse PDF:', err);
      setErrorMessage('解析 PDF 失敗，請確認檔案未加密且格式正確');
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
  };

  const handleDemoSelect = (type: 'photo' | 'tech' | 'magazine') => {
    setLoading(true);
    setLoadingProgress(20);
    setLoadingText('正在準備精選範例電子書...');

    setTimeout(() => {
      setLoadingProgress(70);
      const book = generateDemoBook(type);
      setLoadingProgress(100);
      onBookLoaded(book);
      setLoading(false);
    }, 400);
  };

  // Reorder functions
  const handleMove = (fromIndex: number, toIndex: number) => {
    if (!onReorderBooks) return;
    if (toIndex < 0 || toIndex >= uploadedBooks.length) return;
    const updated = [...uploadedBooks];
    const [movedItem] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, movedItem);
    setActiveSort('custom');
    onReorderBooks(updated);
  };

  const handleDragStartItem = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOverItem = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDropItem = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex || !onReorderBooks) return;

    const updated = [...uploadedBooks];
    const [movedItem] = updated.splice(draggedIndex, 1);
    updated.splice(targetIndex, 0, movedItem);
    setActiveSort('custom');
    onReorderBooks(updated);
    setDraggedIndex(null);
  };

  const handleQuickSort = (type: 'time' | 'name' | 'pages') => {
    if (!onReorderBooks) return;

    let nextDirection: 'asc' | 'desc' = 'desc';
    if (activeSort === type) {
      nextDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      nextDirection = type === 'name' ? 'asc' : 'desc';
    }

    setActiveSort(type);
    setSortDirection(nextDirection);

    const sorted = [...uploadedBooks];
    if (type === 'name') {
      sorted.sort((a, b) =>
        nextDirection === 'asc'
          ? a.title.localeCompare(b.title, 'zh-Hant')
          : b.title.localeCompare(a.title, 'zh-Hant')
      );
    } else if (type === 'pages') {
      sorted.sort((a, b) =>
        nextDirection === 'asc'
          ? a.totalPages - b.totalPages
          : b.totalPages - a.totalPages
      );
    } else if (type === 'time') {
      sorted.sort((a, b) =>
        nextDirection === 'asc'
          ? a.id.localeCompare(b.id)
          : b.id.localeCompare(a.id)
      );
    }
    onReorderBooks(sorted);
  };

  // Rename functions
  const handleStartRename = (book: Book) => {
    setEditingBookId(book.id);
    setEditingTitle(book.title);
  };

  const handleSaveRename = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed && onRenameBook) {
      onRenameBook(id, trimmed);
    }
    setEditingBookId(null);
  };

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (document.documentElement) {
      document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (document.body) {
      document.body.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full bg-slate-950 text-slate-100 flex flex-col justify-between relative font-sans overflow-x-hidden">
      {/* Background Ambient Glow (Contained) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-500/10 blur-[140px] rounded-full" />
        <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-sky-500/10 blur-[120px] rounded-full" />
      </div>

      {/* Permanently Fixed Top Header */}
      <header className="fixed top-0 inset-x-0 z-50 w-full bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 py-3.5 shadow-lg shadow-black/30">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleScrollToTop}
            className="flex items-center gap-3 text-left group focus:outline-hidden cursor-pointer min-w-0 pr-2"
            title="回到初始頂端位置"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center shadow-lg shadow-amber-500/20 text-slate-950 font-bold group-hover:scale-105 group-active:scale-95 transition-transform flex-shrink-0">
              <BookOpen className="w-5 h-5 text-slate-950" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-slate-100 via-slate-200 to-amber-200 bg-clip-text text-transparent group-hover:from-amber-200 group-hover:to-amber-400 transition-all truncate">
                3D 互動電子書閱讀器
              </h1>
              <p className="text-xs text-slate-400 group-hover:text-slate-300 transition-colors truncate">PDF Interactive Flipbook Experience</p>
            </div>
          </button>

          <div className="flex items-center gap-3 flex-shrink-0">
            {currentBook && onReturnToReader && (
              <button
                onClick={onReturnToReader}
                className="flex items-center gap-1.5 bg-slate-800/90 hover:bg-slate-700 text-amber-300 hover:text-amber-200 border border-slate-700/80 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer flex-shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>返回閱讀</span>
              </button>
            )}

            <div className="hidden sm:flex items-center gap-2 text-xs text-amber-400/90 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/20 flex-shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
              <span>支援手機觸控手勢與 3D 翻頁特效</span>
            </div>
          </div>
        </div>
      </header>

      {/* Height spacer to prevent fixed header from covering top content */}
      <div className="h-[68px] sm:h-[72px] flex-shrink-0 w-full" aria-hidden="true" />

      {/* Main Upload Content */}
      <main className="max-w-4xl mx-auto w-full my-auto px-4 md:px-8 py-8 z-10 flex flex-col items-center">
        {loading ? (
          <div className="w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-8 md:p-12 text-center backdrop-blur-xl shadow-2xl space-y-6 max-w-lg">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-amber-500/20 animate-ping" />
              <div className="w-20 h-20 rounded-full border-4 border-amber-500 border-t-transparent animate-spin flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-amber-400 animate-pulse" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-slate-100">{loadingText}</h3>
              <p className="text-xs text-slate-400">將 PDF 頁面轉化為真實紙張折角與雙面擬真特效</p>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden p-0.5">
                <div
                  className="bg-gradient-to-r from-amber-500 to-amber-300 h-full rounded-full transition-all duration-300 shadow-sm"
                  style={{ width: `${loadingProgress}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-400 font-mono">
                <span>轉化狀態</span>
                <span>{loadingProgress}%</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full space-y-8">
            {/* Title / Intro */}
            <div className="text-center space-y-3">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-slate-100">
                將 PDF 變身為 <span className="text-amber-400 underline decoration-amber-500/40 decoration-wavy underline-offset-8">翻頁電子書</span>
              </h2>
            </div>

            {/* Dropzone Box */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative cursor-pointer rounded-3xl p-8 sm:p-12 text-center transition-all duration-300 border-2 border-dashed flex flex-col items-center justify-center space-y-4 shadow-2xl backdrop-blur-md group ${
                isDragging
                  ? 'border-amber-400 bg-amber-500/10 scale-[1.01] shadow-amber-500/10'
                  : 'border-slate-800 hover:border-amber-500/50 bg-slate-900/60 hover:bg-slate-900/90'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />

              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-slate-800 to-slate-700 border border-slate-700/80 flex items-center justify-center shadow-xl group-hover:scale-110 group-hover:border-amber-500/40 transition-transform duration-300">
                <Upload className="w-10 h-10 text-amber-400" />
              </div>

              <div className="space-y-1">
                <p className="text-lg font-semibold text-slate-200">
                  <span className="text-amber-400 font-bold">點擊上傳</span> 或將 PDF 檔案拖曳至此處
                </p>
                <p className="text-xs text-slate-400">支援單檔或多檔 PDF、自動辨識解析度與雙頁開冊</p>
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/20 px-4 py-3 rounded-2xl">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* 當有上傳 PDF 後，隱藏範例電子書區塊，改為顯示已上傳的 PDF 清單 */}
            {uploadedBooks.length > 0 ? (
              <div className="space-y-4 pt-6 border-t border-slate-800/80 w-full">
                {/* List Header & Sorting Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-3.5 rounded-2xl border border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 flex-shrink-0">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-100">已上傳的 PDF 清單</h3>
                        <span className="text-xs font-mono font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                          {uploadedBooks.length} 本
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">支援修改名稱、上下調整順序與點擊閱讀</p>
                    </div>
                  </div>

                  {/* Quick Sort Options */}
                  <div className="flex flex-wrap items-center gap-1 bg-slate-950/80 border border-slate-800 rounded-xl p-1 text-xs self-stretch sm:self-auto justify-between sm:justify-start">
                    <span className="text-slate-400 px-2 flex items-center gap-1 text-[11px] flex-shrink-0">
                      <ArrowUpDown className="w-3 h-3" />
                      排序：
                    </span>
                    <div className="flex items-center gap-1 flex-1 sm:flex-initial justify-end">
                      <button
                        onClick={() => handleQuickSort('time')}
                        className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          activeSort === 'time'
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800'
                        }`}
                        title="依時間排序，點擊切換方向"
                      >
                        <span>時間</span>
                        {activeSort === 'time' ? (
                          sortDirection === 'desc' ? <ArrowDown className="w-3 h-3 stroke-[2.5]" /> : <ArrowUp className="w-3 h-3 stroke-[2.5]" />
                        ) : (
                          <ArrowUpDown className="w-2.5 h-2.5 opacity-40" />
                        )}
                      </button>
                      <button
                        onClick={() => handleQuickSort('name')}
                        className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          activeSort === 'name'
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800'
                        }`}
                        title="依名稱排序，點擊切換方向"
                      >
                        <span>名稱</span>
                        {activeSort === 'name' ? (
                          sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 stroke-[2.5]" /> : <ArrowDown className="w-3 h-3 stroke-[2.5]" />
                        ) : (
                          <ArrowUpDown className="w-2.5 h-2.5 opacity-40" />
                        )}
                      </button>
                      <button
                        onClick={() => handleQuickSort('pages')}
                        className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          activeSort === 'pages'
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800'
                        }`}
                        title="依頁數排序，點擊切換方向"
                      >
                        <span>頁數</span>
                        {activeSort === 'pages' ? (
                          sortDirection === 'desc' ? <ArrowDown className="w-3 h-3 stroke-[2.5]" /> : <ArrowUp className="w-3 h-3 stroke-[2.5]" />
                        ) : (
                          <ArrowUpDown className="w-2.5 h-2.5 opacity-40" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Books List */}
                <div className="space-y-2">
                  {uploadedBooks.map((book, index) => {
                    const isCurrent = currentBook?.id === book.id;
                    const isEditing = editingBookId === book.id;

                    return (
                      <div
                        key={book.id}
                        draggable={!isEditing}
                        onDragStart={(e) => handleDragStartItem(e, index)}
                        onDragOver={handleDragOverItem}
                        onDrop={(e) => handleDropItem(e, index)}
                        className={`group flex items-start gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl border transition-all ${
                          isCurrent
                            ? 'bg-slate-900/95 border-amber-500/50 shadow-md shadow-amber-500/5 ring-1 ring-amber-500/20'
                            : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/90'
                        }`}
                      >
                        {/* Drag Handle & Index Badge */}
                        <div className="flex items-center gap-1 flex-shrink-0 self-center">
                          <div
                            className="cursor-grab active:cursor-grabbing text-slate-500 hover:text-slate-300 p-0.5 transition-colors"
                            title="拖曳上下移動調整順序"
                          >
                            <GripVertical className="w-3.5 h-3.5" />
                          </div>
                          <span className="w-5 h-5 rounded bg-slate-800/80 border border-slate-700/60 text-slate-300 text-[11px] font-mono font-bold flex items-center justify-center">
                            {index + 1}
                          </span>
                        </div>

                        {/* Book Thumbnail (等比放大，高度與右側三列加總一致) */}
                        <div
                          onClick={() => onBookLoaded(book)}
                          className="w-[58px] h-[82px] sm:w-[65px] sm:h-[92px] rounded-lg overflow-hidden bg-slate-800 border border-slate-700/80 flex-shrink-0 cursor-pointer shadow-md hover:border-amber-500/60 transition-all relative flex items-center justify-center"
                          title="點擊閱讀此書"
                        >
                          {book.thumbnailDataUrl || book.pages[0]?.dataUrl ? (
                            <img
                              src={book.thumbnailDataUrl ?? book.pages[0]?.dataUrl}
                              alt={book.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <BookOpen className="w-6 h-6 text-slate-500" />
                          )}
                          {/* 圖片顯示閱讀中文字 */}
                          {isCurrent && (
                            <div className="absolute inset-x-0 bottom-0 bg-amber-500 text-slate-950 text-[10px] font-black text-center py-0.5 tracking-wider leading-none shadow-xs">
                              閱讀中
                            </div>
                          )}
                        </div>

                        {/* Book Title, Pages & Actions (三列佈局，總高與左邊縮圖完全切齊) */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[82px] sm:min-h-[92px] py-0.5">
                          {isEditing ? (
                            <div className="flex items-center gap-1.5 my-auto">
                              <input
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveRename(book.id);
                                  if (e.key === 'Escape') setEditingBookId(null);
                                }}
                                autoFocus
                                className="w-full bg-slate-800 border border-amber-400 text-slate-100 text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500/40"
                                placeholder="請輸入書籍名稱"
                              />
                              <button
                                onClick={() => handleSaveRename(book.id)}
                                className="p-1.5 rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 font-bold transition-colors flex-shrink-0"
                                title="儲存 (Enter)"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingBookId(null)}
                                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white transition-colors flex-shrink-0"
                                title="取消 (Esc)"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              {/* Row 1 & 2: Title and Page Count */}
                              <div className="min-w-0">
                                <h4
                                  onClick={() => onBookLoaded(book)}
                                  className="text-sm font-bold text-slate-100 hover:text-amber-300 cursor-pointer transition-colors leading-snug break-words [overflow-wrap:anywhere]"
                                  title={book.title}
                                >
                                  {book.title}
                                </h4>
                                <div className="text-[11px] text-amber-400/90 font-medium mt-0.5">
                                  共 {book.totalPages} 頁
                                </div>
                              </div>

                              {/* Row 3: Function buttons directly below page count */}
                              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                {/* Move Up / Down Buttons */}
                                <div className="flex items-center bg-slate-800/80 rounded-lg p-0.5 border border-slate-700/60">
                                  <button
                                    onClick={() => handleMove(index, index - 1)}
                                    disabled={index === 0}
                                    className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-700 disabled:opacity-20 disabled:pointer-events-none transition-colors"
                                    title="順序上移"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={() => handleMove(index, index + 1)}
                                    disabled={index === uploadedBooks.length - 1}
                                    className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-700 disabled:opacity-20 disabled:pointer-events-none transition-colors"
                                    title="順序下移"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </div>

                                {/* Edit Title Button */}
                                {onRenameBook && (
                                  <button
                                    onClick={() => handleStartRename(book)}
                                    className="p-1.5 sm:px-2 sm:py-1 rounded-lg text-slate-300 hover:text-amber-300 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/60 transition-colors flex items-center gap-1 text-[11px] font-medium"
                                    title="修改書籍名稱"
                                  >
                                    <Edit3 className="w-3 h-3 text-amber-400" />
                                    <span className="hidden sm:inline">改名</span>
                                  </button>
                                )}

                                {/* Delete Button (triggers popup modal) */}
                                {onDeleteBook && (
                                  <button
                                    onClick={() => setConfirmDeleteId(book.id)}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-colors"
                                    title="自清單移除"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}

                                {/* Open / Read Button */}
                                <button
                                  onClick={() => onBookLoaded(book)}
                                  className="p-1.5 sm:px-2.5 sm:py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all shadow-xs flex-shrink-0 bg-amber-500 hover:bg-amber-400 text-slate-950"
                                  title="開啟閱讀"
                                >
                                  <BookOpen className="w-3 h-3" />
                                  <span className="hidden sm:inline">開啟閱讀</span>
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Delete Confirmation Modal Popup */}
                {confirmDeleteId && (
                  <div
                    className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
                    onClick={() => setConfirmDeleteId(null)}
                  >
                    <div
                      className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-sm w-full p-5 shadow-2xl relative text-left"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center flex-shrink-0">
                          <Trash2 className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base font-bold text-slate-100 mb-1">
                            確定要刪除此電子書？
                          </h3>
                          <p className="text-sm text-slate-300 font-medium mb-1 truncate">
                            {uploadedBooks.find((b) => b.id === confirmDeleteId)?.title}
                          </p>
                          <p className="text-xs text-slate-400">
                            刪除後此檔案將從電子書庫清單中移除。
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-slate-800">
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                        >
                          取消
                        </button>
                        <button
                          onClick={() => {
                            if (onDeleteBook && confirmDeleteId) {
                              onDeleteBook(confirmDeleteId);
                            }
                            setConfirmDeleteId(null);
                          }}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-500 transition-colors shadow-sm"
                        >
                          確認刪除
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Presets / Demo Selector (無上傳 PDF 時才顯示) */
              <div className="space-y-3 pt-4 border-t border-slate-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    沒有 PDF 檔？立即點擊體驗範例電子書：
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    onClick={() => handleDemoSelect('photo')}
                    className="group text-left p-4 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-500/40 transition-all flex items-start gap-3 shadow-md"
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-200 group-hover:text-amber-300 transition-colors">
                        攝影與光影藝廊
                      </div>
                      <div className="text-xs text-slate-400">12 頁 • 深色奢華視覺</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleDemoSelect('tech')}
                    className="group text-left p-4 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-sky-500/40 transition-all flex items-start gap-3 shadow-md"
                  >
                    <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 group-hover:scale-105 transition-transform">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-200 group-hover:text-sky-300 transition-colors">
                        2026 AI 趨勢白皮書
                      </div>
                      <div className="text-xs text-slate-400">10 頁 • 科技商務圖表</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleDemoSelect('magazine')}
                    className="group text-left p-4 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-emerald-500/40 transition-all flex items-start gap-3 shadow-md"
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-200 group-hover:text-emerald-300 transition-colors">
                        Slow Life 生活誌
                      </div>
                      <div className="text-xs text-slate-400">14 頁 • 經典暖紙版面</div>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto w-full text-center px-4 sm:px-8 py-4 text-xs text-slate-500 z-10 border-t border-slate-800/50">
      </footer>
    </div>
  );
};
