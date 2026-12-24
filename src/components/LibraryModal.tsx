import React, { useState, useRef, useEffect } from 'react';
import {
  Library,
  Upload,
  BookOpen,
  FolderOpen,
  GripVertical,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Edit3,
  Check,
  X,
  Trash2,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { Book } from '../types';
import { parsePdfFile } from '../utils/pdfHelper';

interface LibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  uploadedBooks: Book[];
  currentBook: Book | null;
  onBookLoaded: (book: Book) => void;
  onAddBook: (book: Book, file?: File) => void | Promise<void>;
  onRenameBook: (id: string, newTitle: string) => void;
  onReorderBooks: (books: Book[]) => void;
  onDeleteBook: (id: string) => void;
}

export const LibraryModal: React.FC<LibraryModalProps> = ({
  isOpen,
  onClose,
  uploadedBooks,
  currentBook,
  onBookLoaded,
  onAddBook,
  onRenameBook,
  onReorderBooks,
  onDeleteBook,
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

  // Sorting preset & direction state
  const [activeSort, setActiveSort] = useState<'custom' | 'time' | 'name' | 'pages'>('custom');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDeleteId) {
          setConfirmDeleteId(null);
        } else if (editingBookId) {
          setEditingBookId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, confirmDeleteId, editingBookId, onClose]);

  if (!isOpen) return null;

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

        await onAddBook(book, file);
      }
    } catch (err) {
      console.error('Failed to parse PDF in modal:', err);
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

  // Reorder functions
  const handleMove = (fromIndex: number, toIndex: number) => {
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
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const updated = [...uploadedBooks];
    const [movedItem] = updated.splice(draggedIndex, 1);
    updated.splice(targetIndex, 0, movedItem);
    setActiveSort('custom');
    onReorderBooks(updated);
    setDraggedIndex(null);
  };

  const handleQuickSort = (type: 'time' | 'name' | 'pages') => {
    let nextDirection: 'asc' | 'desc' = 'desc';
    if (activeSort === type) {
      // Toggle direction if already on this type
      nextDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      // Natural default direction: time -> desc (latest), name -> asc (A-Z), pages -> desc (most pages)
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

  const handleSaveRename = (bookId: string) => {
    if (editingTitle.trim()) {
      onRenameBook(bookId, editingTitle.trim());
    }
    setEditingBookId(null);
  };

  const handleSelectBook = (book: Book) => {
    onBookLoaded(book);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-200 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md flex-shrink-0 gap-3 sm:gap-6">
          <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-slate-950 shadow-md font-bold flex-shrink-0">
              <Library className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-slate-100 whitespace-nowrap">我的電子書庫</h2>
                <span className="text-xs font-mono font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                  {uploadedBooks.length} 本
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed max-w-[250px] sm:max-w-md">
                點選書籍即時切換閱讀，或拖曳上下調整排列順序
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold transition-all bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md cursor-pointer hover:scale-105 active:scale-95"
              title="開啟檔案管理員選擇 PDF 檔案上傳"
            >
              <Upload className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">上傳新檔</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 sm:p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="關閉書庫視窗 (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Hidden File Input for Native File Picker */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Drag & Drop Visual Indicator Overlay */}
        {isDragging && (
          <div className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 border-2 border-dashed border-amber-400 rounded-3xl animate-in fade-in duration-150 pointer-events-none">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-3">
              <Upload className="w-8 h-8 animate-bounce" />
            </div>
            <h3 className="text-lg font-bold text-amber-300">釋放滑鼠以加入 PDF 文件</h3>
            <p className="text-xs text-slate-300 mt-1">支援單檔或多檔 PDF 上傳轉化為電子書</p>
          </div>
        )}

        {/* Error Notification */}
        {errorMessage && (
          <div className="mx-4 sm:mx-6 mt-3 flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-3.5 py-2.5 rounded-xl">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Modal Body: Scrollable Content */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"
        >
          {/* Uploading Progress Screen */}
          {loading ? (
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
              <div className="relative w-14 h-14 mx-auto">
                <div className="absolute inset-0 rounded-full border-3 border-amber-500/20 animate-ping" />
                <div className="w-14 h-14 rounded-full border-3 border-amber-500 border-t-transparent animate-spin flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-amber-400 animate-pulse" />
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-200">{loadingText}</h3>
                <p className="text-xs text-slate-400">轉化高解析度雙面折角紙張頁面中...</p>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden max-w-xs mx-auto">
                <div
                  className="bg-amber-400 h-full rounded-full transition-all duration-200"
                  style={{ width: `${loadingProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              {/* Uploaded Books List or Empty Guidance State */}
              {uploadedBooks.length > 0 ? (
                <div className="space-y-3">
                  {/* Sorting Header with Ascending / Descending Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/50 p-2 sm:p-2.5 rounded-xl border border-slate-800">
                    <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 px-1">
                      <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                      <span>書庫清單 ({uploadedBooks.length})</span>
                    </div>

                    <div className="flex items-center gap-1 sm:gap-1.5 text-[11px]">
                      <span className="text-slate-400 flex items-center gap-0.5 hidden sm:inline">
                        <ArrowUpDown className="w-3 h-3" />
                        排序：
                      </span>
                      <button
                        onClick={() => handleQuickSort('time')}
                        className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          activeSort === 'time'
                            ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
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
                            ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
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
                            ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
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

                  {/* Books Items List */}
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
                            onClick={() => handleSelectBook(book)}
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
                                  className="p-1.5 rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 font-bold transition-colors flex-shrink-0 cursor-pointer"
                                  title="儲存 (Enter)"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => setEditingBookId(null)}
                                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white transition-colors flex-shrink-0 cursor-pointer"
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
                                    onClick={() => handleSelectBook(book)}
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
                                      className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-700 disabled:opacity-20 disabled:pointer-events-none transition-colors cursor-pointer"
                                      title="順序上移"
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      onClick={() => handleMove(index, index + 1)}
                                      disabled={index === uploadedBooks.length - 1}
                                      className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-700 disabled:opacity-20 disabled:pointer-events-none transition-colors cursor-pointer"
                                      title="順序下移"
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </button>
                                  </div>

                                  {/* Edit Title Button */}
                                  <button
                                    onClick={() => handleStartRename(book)}
                                    className="p-1.5 sm:px-2 sm:py-1 rounded-lg text-slate-300 hover:text-amber-300 bg-slate-800/80 hover:bg-slate-700 border border-slate-700/60 transition-colors flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                                    title="修改書籍名稱"
                                  >
                                    <Edit3 className="w-3 h-3 text-amber-400" />
                                    <span className="hidden sm:inline">改名</span>
                                  </button>

                                  {/* Delete Button (triggers popup modal) */}
                                  <button
                                    onClick={() => setConfirmDeleteId(book.id)}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-colors cursor-pointer"
                                    title="自清單移除"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>

                                  {/* Open / Read Button */}
                                  <button
                                    onClick={() => handleSelectBook(book)}
                                    className="p-1.5 sm:px-2.5 sm:py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all shadow-xs flex-shrink-0 bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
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
                </div>
              ) : (
                /* When no books uploaded, guide user to upload files directly */
                <div className="py-14 px-6 text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto shadow-inner">
                    <FolderOpen className="w-8 h-8" />
                  </div>
                  <div className="space-y-1.5 max-w-sm mx-auto">
                    <h3 className="text-base font-bold text-slate-100">書庫目前尚無電子書</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      點選下方按鈕開啟檔案管理員，選擇 PDF 檔案即可即時轉化為 3D 翻頁書開始閱讀。
                    </p>
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-lg transition-all cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <Upload className="w-4 h-4" />
                    <span>開啟檔案管理員上傳 PDF</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Delete Confirmation Modal Popup */}
        {confirmDeleteId && (
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-60 flex items-center justify-center p-4 animate-in fade-in duration-150"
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
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  取消
                </button>
                <button
                  onClick={() => {
                    if (confirmDeleteId) {
                      onDeleteBook(confirmDeleteId);
                    }
                    setConfirmDeleteId(null);
                  }}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-500 transition-colors shadow-sm cursor-pointer"
                >
                  確認刪除
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
