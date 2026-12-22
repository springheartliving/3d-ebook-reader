import React, { useState, useEffect, useCallback } from 'react';
import { Book, ReaderSettings, Bookmark } from './types';
import { DropZone } from './components/DropZone';
import { FlipBook } from './components/FlipBook';
import { Toolbar } from './components/Toolbar';
import { PageNavigation } from './components/PageNavigation';
import { ThumbnailGrid } from './components/ThumbnailGrid';
import { BookmarksDrawer } from './components/BookmarksDrawer';
import { TouchGuideModal } from './components/TouchGuideModal';
import { LibraryModal } from './components/LibraryModal';
import { generateDemoBook } from './utils/pdfHelper';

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
  const [showThumbnails, setShowThumbnails] = useState<boolean>(false);
  const [showBookmarks, setShowBookmarks] = useState<boolean>(false);
  const [showTouchGuide, setShowTouchGuide] = useState<boolean>(false);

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
    setBookmarks([]);
    setShowLibraryModal(false);
    setIsAtHome(false);
  };

  const handleAddBook = (book: Book) => {
    setUploadedBooks((prev) => {
      const idx = prev.findIndex((b) => b.id === book.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = book;
        return updated;
      }
      return [book, ...prev];
    });
  };

  const handleRenameBook = (id: string, newTitle: string) => {
    setUploadedBooks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, title: newTitle } : b))
    );
    if (currentBook && currentBook.id === id) {
      setCurrentBook((prev) => (prev ? { ...prev, title: newTitle } : null));
    }
  };

  const handleReorderBooks = (newBooks: Book[]) => {
    setUploadedBooks(newBooks);
  };

  const handleDeleteBook = (id: string) => {
    setUploadedBooks((prev) => {
      const remaining = prev.filter((b) => b.id !== id);
      if (currentBook && currentBook.id === id) {
        if (remaining.length > 0) {
          setCurrentBook(remaining[0]);
          setCurrentPage(1);
        } else {
          setCurrentBook(null);
          setShowLibraryModal(false);
        }
      }
      return remaining;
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
    setBookmarks((prev) => [newBookmark, ...prev]);
  };

  const handleRemoveBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  // Background Theme Styles
  const getThemeBackground = () => {
    switch (settings.theme) {
      case 'warm-paper':
        return 'bg-[#e8decb] text-amber-950';
      case 'minimal-light':
        return 'bg-slate-200 text-slate-900';
      case 'wood-dark':
        return 'bg-[#18110e] text-amber-100';
      case 'midnight':
        return 'bg-[#060911] text-sky-100';
      case 'dark-luxury':
      default:
        return 'bg-slate-950 text-slate-100';
    }
  };

  if (!currentBook || isAtHome) {
    return (
      <DropZone
        uploadedBooks={uploadedBooks}
        currentBook={currentBook}
        onBookLoaded={(book) => {
          handleBookLoaded(book);
          setIsAtHome(false);
        }}
        onAddBook={handleAddBook}
        onRenameBook={handleRenameBook}
        onReorderBooks={handleReorderBooks}
        onDeleteBook={handleDeleteBook}
        onReturnToReader={currentBook ? () => setIsAtHome(false) : undefined}
      />
    );
  }

  return (
    <div className={`min-h-screen w-full flex flex-col relative overflow-hidden transition-colors duration-500 font-sans ${getThemeBackground()}`}>
      {/* Background Ambient Glow Effects */}
      {settings.theme === 'dark-luxury' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-amber-500/5 blur-[160px] rounded-full pointer-events-none" />
      )}
      {settings.theme === 'midnight' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-sky-500/5 blur-[160px] rounded-full pointer-events-none" />
      )}

      {/* Top Header Controls */}
      <Toolbar
        book={currentBook}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onGoHome={() => setIsAtHome(true)}
        onOpenLibrary={() => setShowLibraryModal(true)}
        onOpenThumbnails={() => setShowThumbnails(true)}
        onOpenTouchGuide={() => setShowTouchGuide(true)}
      />

      {/* Center Interactive 3D Flipbook Stage (with bottom padding so dock never overlaps content) */}
      <main className="flex-1 w-full flex items-center justify-center p-2 sm:p-4 pb-20 sm:pb-24 z-10 relative">
        <FlipBook
          book={currentBook}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          settings={settings}
          zoomLevel={zoomLevel}
        />
      </main>

      {/* Bottom Floating Navigation Dock */}
      <PageNavigation
        currentPage={currentPage}
        totalPages={currentBook.totalPages}
        onPageChange={setCurrentPage}
        zoomLevel={zoomLevel}
        onZoomChange={setZoomLevel}
        onOpenBookmarks={() => setShowBookmarks(true)}
        bookmarksCount={bookmarks.length}
      />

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
          currentPage={currentPage}
          bookmarks={bookmarks}
          onAddBookmark={handleAddBookmark}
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
        onBookLoaded={handleBookLoaded}
        onAddBook={handleAddBook}
        onRenameBook={handleRenameBook}
        onReorderBooks={handleReorderBooks}
        onDeleteBook={handleDeleteBook}
      />
    </div>
  );
}
