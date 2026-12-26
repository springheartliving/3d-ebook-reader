import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Minus } from 'lucide-react';
import { Book, ReaderSettings, Bookmark } from './types';
import { DropZone } from './components/DropZone';
import { FlipBook } from './components/FlipBook';
import { Toolbar } from './components/Toolbar';
import { PageNavigation } from './components/PageNavigation';
import { ThumbnailGrid } from './components/ThumbnailGrid';
import { BookmarksDrawer } from './components/BookmarksDrawer';
import { TouchGuideModal } from './components/TouchGuideModal';
import { LibraryModal } from './components/LibraryModal';
import {
  generateDemoBook,
  parsePdfFile,
  renderPdfThumbnail,
} from './utils/pdfHelper';
import {
  deleteStoredBook,
  getStoredBooks,
  getStoredBookmarks,
  getStoredPdf,
  saveBookOrder,
  saveStoredBookmarks,
  saveUploadedPdf,
  updateStoredBook,
} from './utils/bookStorage';

export default function App() {
  const [currentBook, setCurrentBook] = useState<Book | null>(null);
  const [uploadedBooks, setUploadedBooks] = useState<Book[]>([]);
  const [isAtHome, setIsAtHome] = useState<boolean>(false);
  const [showLibraryModal, setShowLibraryModal] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);

  const [settings, setSettings] = useState<ReaderSettings>({
    soundEnabled: true,
    autoPlay: false,
    autoPlayInterval: 4,
    viewMode: 'auto',
    theme: 'dark-luxury',
    shadowIntensity: 80,
  });

  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [isLoadingBookmarks, setIsLoadingBookmarks] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState<boolean>(false);
  const [showBookmarks, setShowBookmarks] = useState<boolean>(false);
  const [showTouchGuide, setShowTouchGuide] = useState<boolean>(false);
  const [topToolbarVisible, setTopToolbarVisible] = useState(true);
  const [bottomNavigationState, setBottomNavigationState] = useState<
    'expanded' | 'compact' | 'minimized'
  >('expanded');
  const [bottomReservedSpace, setBottomReservedSpace] = useState(80);
  const [isLoadingBook, setIsLoadingBook] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [storageError, setStorageError] = useState<string | null>(null);
  const thumbnailJobs = useRef(new Set<string>());
  const readerTouchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const restoreLibrary = async () => {
      try {
        const storedBooks = await getStoredBooks();
        if (cancelled) return;
        setUploadedBooks((current) => {
          const currentIds = new Set(current.map((book) => book.id));
          return [...current, ...storedBooks.filter((book) => !currentIds.has(book.id))];
        });

        for (const book of storedBooks) {
          if (book.thumbnailDataUrl || thumbnailJobs.current.has(book.id)) continue;
          thumbnailJobs.current.add(book.id);
          try {
            const pdf = await getStoredPdf(book.id);
            const thumbnailDataUrl = await renderPdfThumbnail(pdf);
            await updateStoredBook({ ...book, thumbnailDataUrl });
            if (!cancelled) {
              setUploadedBooks((current) =>
                current.map((item) =>
                  item.id === book.id ? { ...item, thumbnailDataUrl } : item
                )
              );
            }
          } catch (error) {
            console.error(`Failed to restore thumbnail for "${book.title}":`, error);
            if (!cancelled) {
              setStorageError(`「${book.title}」的縮圖無法產生，請確認儲存的 PDF 可正常開啟。`);
            }
          } finally {
            thumbnailJobs.current.delete(book.id);
          }
        }
      } catch (error) {
        console.error('Failed to restore the saved library:', error);
        if (!cancelled) {
          setStorageError('無法讀取瀏覽器書庫，請確認瀏覽器儲存空間可用。');
        }
      }
    };
    void restoreLibrary();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const bookId = currentBook?.id;
    let cancelled = false;
    if (!bookId) {
      setBookmarks([]);
      setIsLoadingBookmarks(false);
      return;
    }

    setBookmarks([]);
    setIsLoadingBookmarks(true);
    getStoredBookmarks(bookId)
      .then((storedBookmarks) => {
        if (!cancelled) setBookmarks(storedBookmarks);
      })
      .catch((error: unknown) => {
        console.error(`Failed to load bookmarks for "${currentBook.title}":`, error);
        if (!cancelled) {
          setStorageError(`無法載入「${currentBook.title}」的書籤與閱讀筆記。`);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingBookmarks(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentBook?.id]);

  // Auto Play Slideshow
  useEffect(() => {
    if (!settings.autoPlay || !currentBook) return;

    const interval = setInterval(() => {
      setCurrentPage((prev) => {
        if (prev >= currentBook.totalPages) {
          return 1; // loop back to cover
        }
        return prev + 1;
      });
    }, settings.autoPlayInterval * 1000);

    return () => clearInterval(interval);
  }, [settings.autoPlay, settings.autoPlayInterval, currentBook]);

  // Keyboard Navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!currentBook) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        if (currentPage < currentBook.totalPages) {
          setCurrentPage((p) => p + 1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        if (currentPage > 1) {
          setCurrentPage((p) => p - 1);
        }
      } else if (e.key === 'Home') {
        setCurrentPage(1);
      } else if (e.key === 'End') {
        setCurrentPage(currentBook.totalPages);
      }
    },
    [currentBook, currentPage]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleBookLoaded = (book: Book) => {
    // If it's a user-uploaded book (not preset demo), register in uploadedBooks list
    if (!book.id.startsWith('demo-')) {
      setUploadedBooks((prev) => {
        const idx = prev.findIndex((b) => b.id === book.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = book;
          return updated;
        }
        return [book, ...prev];
      });
    }
    setCurrentBook(book);
    setCurrentPage(1);
    setZoomLevel(1.0);
    setTopToolbarVisible(true);
    setBottomNavigationState('expanded');
    if (currentBook?.id !== book.id) {
      setBookmarks([]);
      setIsLoadingBookmarks(true);
    }
    setShowLibraryModal(false);
    setIsAtHome(false);
  };

  const handleSelectBook = (book: Book, returnToHome = false) => {
    if (book.pages.length > 0) {
      handleBookLoaded(book);
      if (returnToHome) setIsAtHome(true);
      return;
    }

    setIsLoadingBook(true);
    setLoadingProgress(0);
    setStorageError(null);
    void (async () => {
      try {
        const pdf = await getStoredPdf(book.id);
        const file = new File([pdf], `${book.title}.pdf`, { type: 'application/pdf' });
        const loadedBook = await parsePdfFile(file, (progress) => setLoadingProgress(progress));
        const openedBook = {
          ...loadedBook,
          id: book.id,
          title: book.title,
          uploadDate: book.uploadDate,
          fileSize: book.fileSize,
        };
        handleBookLoaded(openedBook);
        void updateStoredBook(openedBook).catch((error: unknown) => {
          console.error('Failed to save the loaded book thumbnail:', error);
          setStorageError(`「${book.title}」已開啟，但縮圖無法儲存。`);
        });
        if (returnToHome) setIsAtHome(true);
      } catch (error) {
        console.error('Failed to load the saved PDF:', error);
        setStorageError(`無法開啟「${book.title}」，請重新上傳原始 PDF。`);
      } finally {
        setIsLoadingBook(false);
      }
    })();
  };

  const handleAddBook = async (book: Book, file?: File) => {
    setUploadedBooks((prev) => [book, ...prev.filter((existing) => existing.id !== book.id)]);
    if (!file) return;

    try {
      await saveUploadedPdf(file, book);
      setStorageError(null);
    } catch (error) {
      console.error('Failed to save the uploaded PDF:', error);
      setStorageError(`「${book.title}」已載入，但無法儲存至瀏覽器；下次開啟前請先備份原始 PDF。`);
    }
  };

  const handleRenameBook = (id: string, newTitle: string) => {
    const renamedBook = uploadedBooks.find((book) => book.id === id);
    setUploadedBooks((prev) =>
      prev.map((book) => (book.id === id ? { ...book, title: newTitle } : book))
    );
    if (renamedBook) {
      updateStoredBook({ ...renamedBook, title: newTitle }).catch((error: unknown) => {
        console.error('Failed to save the renamed book:', error);
        setStorageError('書名已變更，但無法儲存至瀏覽器書庫。');
      });
    }
    if (currentBook && currentBook.id === id) {
      setCurrentBook((prev) => (prev ? { ...prev, title: newTitle } : null));
    }
  };

  const handleReorderBooks = (newBooks: Book[]) => {
    setUploadedBooks(newBooks);
    saveBookOrder(newBooks.map((book) => book.id)).catch((error: unknown) => {
      console.error('Failed to save the book order:', error);
      setStorageError('書籍順序已變更，但無法儲存至瀏覽器書庫。');
    });
  };

  const handleDeleteBook = (id: string) => {
    const remaining = uploadedBooks.filter((book) => book.id !== id);
    setUploadedBooks(remaining);
    if (currentBook && currentBook.id === id) {
      if (remaining.length > 0) {
        handleSelectBook(remaining[0], isAtHome);
        setCurrentPage(1);
      } else {
        setCurrentBook(null);
        setShowLibraryModal(false);
      }
    }
    deleteStoredBook(id).catch((error: unknown) => {
      console.error('Failed to delete the saved book:', error);
      setStorageError('書籍已從清單移除，但無法從瀏覽器儲存空間刪除。');
    });
  };

  const handleUpdateSettings = (newSettings: Partial<ReaderSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const handleAddBookmark = (bookmarkData: Omit<Bookmark, 'id' | 'createdAt'>) => {
    const newBookmark: Bookmark = {
      ...bookmarkData,
      id: `bm-${Date.now()}`,
      createdAt: new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }),
    };
    const updatedBookmarks = [newBookmark, ...bookmarks];
    setBookmarks(updatedBookmarks);
    if (currentBook) {
      saveStoredBookmarks(currentBook.id, updatedBookmarks).catch((error: unknown) => {
        console.error('Failed to save the bookmark:', error);
        setStorageError(`「${currentBook.title}」的書籤或筆記無法儲存。`);
      });
    }
  };

  const handleRemoveBookmark = (id: string) => {
    const updatedBookmarks = bookmarks.filter((bookmark) => bookmark.id !== id);
    setBookmarks(updatedBookmarks);
    if (currentBook) {
      saveStoredBookmarks(currentBook.id, updatedBookmarks).catch((error: unknown) => {
        console.error('Failed to save the updated bookmarks:', error);
        setStorageError(`「${currentBook.title}」的書籤與筆記變更無法儲存。`);
      });
    }
  };

  const handleUpdateBookmark = (
    id: string,
    updates: Pick<Bookmark, 'title' | 'note' | 'color'>
  ) => {
    const updatedBookmarks = bookmarks.map((bookmark) =>
      bookmark.id === id ? { ...bookmark, ...updates } : bookmark
    );
    setBookmarks(updatedBookmarks);
    if (currentBook) {
      saveStoredBookmarks(currentBook.id, updatedBookmarks).catch((error: unknown) => {
        console.error('Failed to save the edited bookmark:', error);
        setStorageError(`「${currentBook.title}」的書籤或筆記修改無法儲存。`);
      });
    }
  };

  const handleReaderTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    if (event.touches.length !== 1) {
      readerTouchStart.current = null;
      return;
    }
    readerTouchStart.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
  };

  const handleReaderTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = readerTouchStart.current;
    readerTouchStart.current = null;
    if (!start || zoomLevel > 1) return;

    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaY) < 56 || Math.abs(deltaY) < Math.abs(deltaX) * 1.2) return;

    if (deltaY > 0 && !topToolbarVisible) {
      setTopToolbarVisible(true);
    }
    if (deltaY < 0 && bottomNavigationState !== 'expanded') {
      setBottomNavigationState('expanded');
    }
  };

  // Background Theme Styles
  const getThemeBackground = () => {
    switch (settings.theme) {
      case 'warm-paper':
        return 'bg-[#ead2ad] text-amber-950';
      case 'minimal-light':
        return 'bg-[#f8fafc] text-slate-900';
      case 'wood-dark':
        return 'bg-[#2a1b15] text-amber-100';
      case 'midnight':
        return 'bg-[#0b1f3a] text-sky-100';
      case 'dark-luxury':
      default:
        return 'bg-[#171923] text-slate-100';
    }
  };

  const storageNotice = storageError && (
    <div
      role="alert"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] max-w-[calc(100%-2rem)] rounded-xl border border-red-500/30 bg-slate-950/95 px-4 py-3 text-sm text-red-200 shadow-xl"
    >
      {storageError}
      <button
        onClick={() => setStorageError(null)}
        className="ml-3 font-bold text-red-100 underline"
      >
        關閉
      </button>
    </div>
  );
  const loadingNotice = isLoadingBook && (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center text-slate-100 shadow-2xl">
        <p className="font-semibold">正在載入電子書…</p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-700">
          <div
            className="h-full rounded-full bg-amber-400 transition-all"
            style={{ width: `${loadingProgress}%` }}
          />
        </div>
      </div>
    </div>
  );

  if (!currentBook || isAtHome) {
    return (
      <>
        {storageNotice}
        {loadingNotice}
        <DropZone
          uploadedBooks={uploadedBooks}
          currentBook={currentBook}
          onBookLoaded={handleSelectBook}
          onAddBook={handleAddBook}
          onRenameBook={handleRenameBook}
          onReorderBooks={handleReorderBooks}
          onDeleteBook={handleDeleteBook}
          onReturnToReader={currentBook ? () => setIsAtHome(false) : undefined}
        />
      </>
    );
  }

  return (
    <div className={`h-dvh min-h-0 w-full flex flex-col relative overflow-hidden transition-colors duration-500 font-sans ${getThemeBackground()}`}>
      {storageNotice}
      {loadingNotice}
      {/* Background Ambient Glow Effects */}
      {settings.theme === 'dark-luxury' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-amber-500/10 blur-[160px] rounded-full pointer-events-none" />
      )}
      {settings.theme === 'midnight' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-sky-500/10 blur-[160px] rounded-full pointer-events-none" />
      )}

      {topToolbarVisible && (
        <Toolbar
          book={currentBook}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onGoHome={() => setIsAtHome(true)}
          onOpenLibrary={() => setShowLibraryModal(true)}
          onOpenThumbnails={() => setShowThumbnails(true)}
          onOpenTouchGuide={() => setShowTouchGuide(true)}
          onHideToolbar={() => setTopToolbarVisible(false)}
        />
      )}

      <main
        className={`flex-1 min-h-0 w-full flex items-center justify-center z-10 relative ${
          topToolbarVisible ? 'p-2 sm:p-4' : 'px-0 pt-8'
        }`}
        style={{ paddingBottom: bottomReservedSpace }}
        onTouchStart={handleReaderTouchStart}
        onTouchEnd={handleReaderTouchEnd}
        onTouchCancel={() => {
          readerTouchStart.current = null;
        }}
      >
        <FlipBook
          book={currentBook}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          settings={settings}
          zoomLevel={zoomLevel}
        />
      </main>

      <PageNavigation
        currentPage={currentPage}
        totalPages={currentBook.totalPages}
        onPageChange={setCurrentPage}
        zoomLevel={zoomLevel}
        onZoomChange={setZoomLevel}
        onOpenBookmarks={() => setShowBookmarks(true)}
        bookmarksCount={bookmarks.length}
        state={bottomNavigationState}
        onStateChange={setBottomNavigationState}
        onReservedSpaceChange={setBottomReservedSpace}
      />
      {!topToolbarVisible && (
        <button
          type="button"
          onClick={() => setTopToolbarVisible(true)}
          className="fixed top-2 left-1/2 -translate-x-1/2 z-40 flex h-6 w-28 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/80 text-amber-300 shadow-lg backdrop-blur-md"
          aria-label="顯示頂部工具列"
          title="顯示頂部工具列"
        >
          <Minus className="h-4 w-4" />
        </button>
      )}

      {/* Drawers and Modals */}
      {showThumbnails && (
        <ThumbnailGrid
          book={currentBook}
          currentPage={currentPage}
          onPageSelect={setCurrentPage}
          onClose={() => setShowThumbnails(false)}
        />
      )}

      {showBookmarks && (
        <BookmarksDrawer
          book={currentBook}
          currentPage={currentPage}
          bookmarks={bookmarks}
          isLoading={isLoadingBookmarks}
          onAddBookmark={handleAddBookmark}
          onUpdateBookmark={handleUpdateBookmark}
          onRemoveBookmark={handleRemoveBookmark}
          onJumpToPage={setCurrentPage}
          onClose={() => setShowBookmarks(false)}
        />
      )}

      {showTouchGuide && <TouchGuideModal onClose={() => setShowTouchGuide(false)} />}

      {/* Floating Library Modal (Opened from top-right library button or toolbar) */}
      <LibraryModal
        isOpen={showLibraryModal}
        onClose={() => setShowLibraryModal(false)}
        uploadedBooks={uploadedBooks}
        currentBook={currentBook}
        onBookLoaded={handleSelectBook}
        onAddBook={handleAddBook}
        onRenameBook={handleRenameBook}
        onReorderBooks={handleReorderBooks}
        onDeleteBook={handleDeleteBook}
      />
    </div>
  );
}
