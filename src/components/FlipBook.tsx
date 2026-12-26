import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Book, ReaderSettings } from '../types';
import { pageTurnSound } from '../utils/soundHelper';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface FlipBookProps {
  book: Book;
  currentPage: number; // 1-indexed
  onPageChange: (pageNumber: number) => void;
  settings: ReaderSettings;
  zoomLevel: number;
}

export const FlipBook: React.FC<FlipBookProps> = ({
  book,
  currentPage,
  onPageChange,
  settings,
  zoomLevel,
}) => {
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null);
  const [isFlipping, setIsFlipping] = useState(false);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [, setHoverCorner] = useState<'tr' | 'br' | 'tl' | 'bl' | null>(null);

  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bookFrameRef = useRef<HTMLDivElement>(null);
  const bookContentRef = useRef<HTMLDivElement>(null);
  const panGestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  } | null>(null);
  const suppressPageClickRef = useRef(false);

  useEffect(() => {
    if (zoomLevel <= 1) {
      setPanOffset({ x: 0, y: 0 });
      setIsPanning(false);
      panGestureRef.current = null;
    }
  }, [zoomLevel, book.id]);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const gesture = panGestureRef.current;
      if (!gesture || event.pointerId !== gesture.pointerId) return;

      const deltaX = event.clientX - gesture.startX;
      const deltaY = event.clientY - gesture.startY;
      if (!gesture.moved && Math.hypot(deltaX, deltaY) < 4) return;

      gesture.moved = true;
      suppressPageClickRef.current = true;
      setIsPanning(true);
      event.preventDefault();

      const frame = bookFrameRef.current;
      const content = bookContentRef.current;
      if (!frame || !content) return;

      const maxX = Math.max(0, (content.offsetWidth * zoomLevel - frame.clientWidth) / 2);
      const maxY = Math.max(0, (content.offsetHeight * zoomLevel - frame.clientHeight) / 2);
      setPanOffset({
        x: Math.max(-maxX, Math.min(maxX, gesture.startPanX + deltaX)),
        y: Math.max(-maxY, Math.min(maxY, gesture.startPanY + deltaY)),
      });
    };

    const handlePointerEnd = (event: PointerEvent) => {
      const gesture = panGestureRef.current;
      if (!gesture || event.pointerId !== gesture.pointerId) return;

      panGestureRef.current = null;
      setIsPanning(false);
      if (gesture.moved) {
        window.setTimeout(() => {
          suppressPageClickRef.current = false;
        }, 0);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
    };
  }, [zoomLevel]);

  // Determine viewport & layout mode with orientation awareness
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const isPortrait = window.innerWidth < window.innerHeight;
    return (window.innerWidth < 768 && isPortrait) || window.innerWidth < 600;
  });

  useEffect(() => {
    const handleResize = () => {
      const isPortrait = window.innerWidth < window.innerHeight;
      setIsMobile((window.innerWidth < 768 && isPortrait) || window.innerWidth < 600);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  const isSinglePageMode =
    settings.viewMode === 'single' || (settings.viewMode === 'auto' && isMobile);

  // Helper to get Page object by 1-indexed page number
  const getPage = (num: number) => book.pages.find((p) => p.pageNumber === num);

  // Determine current spread
  // In double page mode: Page 1 is cover (on the right).
  // Pages 2-3, 4-5, 6-7...
  let leftPageNum: number | null = null;
  let rightPageNum: number | null = null;

  if (isSinglePageMode) {
    rightPageNum = currentPage;
  } else {
    if (currentPage === 1) {
      leftPageNum = null;
      rightPageNum = 1;
    } else {
      // Even page on left, odd page on right
      leftPageNum = currentPage % 2 === 0 ? currentPage : currentPage - 1;
      rightPageNum = leftPageNum + 1 <= book.totalPages ? leftPageNum + 1 : null;
    }
  }

  const leftPage = leftPageNum ? getPage(leftPageNum) : null;
  const rightPage = rightPageNum ? getPage(rightPageNum) : null;

  // Turn page logic
  const handleTurnNext = useCallback(() => {
    if (isFlipping) return;

    let nextPageNum = currentPage;
    if (isSinglePageMode) {
      if (currentPage < book.totalPages) nextPageNum = currentPage + 1;
    } else {
      if (currentPage === 1) nextPageNum = 2;
      else if (currentPage + 2 <= book.totalPages) nextPageNum = currentPage + 2;
      else if (currentPage + 1 <= book.totalPages) nextPageNum = currentPage + 1;
    }

    if (nextPageNum !== currentPage) {
      setFlipDirection('next');
      setIsFlipping(true);
      if (settings.soundEnabled) pageTurnSound.play();

      setTimeout(() => {
        onPageChange(nextPageNum);
        setIsFlipping(false);
        setFlipDirection(null);
      }, 500);
    }
  }, [currentPage, book.totalPages, isFlipping, isSinglePageMode, settings.soundEnabled, onPageChange]);

  const handleTurnPrev = useCallback(() => {
    if (isFlipping) return;

    let prevPageNum = currentPage;
    if (isSinglePageMode) {
      if (currentPage > 1) prevPageNum = currentPage - 1;
    } else {
      if (currentPage <= 2) prevPageNum = 1;
      else prevPageNum = currentPage % 2 === 0 ? currentPage - 2 : currentPage - 3;
    }

    if (prevPageNum !== currentPage) {
      setFlipDirection('prev');
      setIsFlipping(true);
      if (settings.soundEnabled) pageTurnSound.play();

      setTimeout(() => {
        onPageChange(prevPageNum);
        setIsFlipping(false);
        setFlipDirection(null);
      }, 500);
    }
  }, [currentPage, isFlipping, isSinglePageMode, settings.soundEnabled, onPageChange]);

  // Touch Swipe Handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoomLevel > 1) {
      touchStartRef.current = null;
      return;
    }
    if (e.touches.length === 1) {
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        time: Date.now(),
      };
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (zoomLevel > 1) {
      touchStartRef.current = null;
      return;
    }
    if (!touchStartRef.current) return;
    const touchEnd = e.changedTouches[0];
    const deltaX = touchEnd.clientX - touchStartRef.current.x;
    const deltaY = touchEnd.clientY - touchStartRef.current.y;
    const deltaTime = Date.now() - touchStartRef.current.time;

    if (Math.abs(deltaX) > 35 && Math.abs(deltaX) > Math.abs(deltaY) && deltaTime < 450) {
      if (deltaX < 0) handleTurnNext();
      else handleTurnPrev();
    }
    touchStartRef.current = null;
  };

  // Responsive sizing dimensions with viewport height and width optimization
  const [viewportSize, setViewportSize] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });
  const [stageSize, setStageSize] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  useEffect(() => {
    const handleResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateSize = (width: number, height: number) => {
      setStageSize({ w: width, h: height });
    };
    const measureStage = () => {
      const style = window.getComputedStyle(stage);
      updateSize(
        stage.clientWidth -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight),
        stage.clientHeight -
          parseFloat(style.paddingTop) -
          parseFloat(style.paddingBottom),
      );
    };

    measureStage();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measureStage);
      return () => window.removeEventListener('resize', measureStage);
    }

    const observer = new ResizeObserver(([entry]) => {
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const isDesktop = viewportSize.w >= 1024;

  const availHeight = Math.max(0, stageSize.h);

  // Available width considering side buttons on desktop (hidden on mobile/tablet)
  const sideMargin = isDesktop ? 72 : 0;
  const maxTotalWidth = Math.max(0, stageSize.w - sideMargin);

  const maxPageWidthByWidth = isSinglePageMode ? maxTotalWidth : maxTotalWidth / 2;
  const maxPageWidthByHeight = availHeight * book.aspectRatio;

  const pageWidth = Math.max(1, Math.min(maxPageWidthByWidth, maxPageWidthByHeight));
  const pageHeight = Math.round(pageWidth / book.aspectRatio);

  return (
    <div
      ref={stageRef}
      className="relative w-full h-full flex flex-col items-center justify-center p-0 sm:p-2 overflow-hidden select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 3D Stage Container */}
      <div
        className="flex items-center justify-center w-full"
      >
        <div className="flex items-center justify-center gap-2 lg:gap-6 w-full max-w-[100vw]">
          {/* Left Side Navigation Button (Desktop Only: hidden on mobile & tablet) */}
          <button
            onClick={handleTurnPrev}
            disabled={currentPage <= 1 || isFlipping}
            className="hidden lg:flex flex-shrink-0 p-3.5 rounded-full bg-slate-900/90 hover:bg-amber-500 hover:text-slate-950 text-slate-200 border border-slate-700/80 shadow-2xl backdrop-blur-md transition-all disabled:opacity-20 disabled:pointer-events-none z-30 group"
            title="上一頁"
          >
            <ChevronLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
          </button>

          {/* BOOK FRAME CONTAINER - Maximized presentation area with crisp rounded frame */}
          <div
            ref={bookFrameRef}
            onPointerDown={(event) => {
              if (zoomLevel <= 1 || !event.isPrimary || event.button !== 0) return;
              panGestureRef.current = {
                pointerId: event.pointerId,
                startX: event.clientX,
                startY: event.clientY,
                startPanX: panOffset.x,
                startPanY: panOffset.y,
                moved: false,
              };
            }}
            onClickCapture={(event) => {
              if (!suppressPageClickRef.current) return;
              event.preventDefault();
              event.stopPropagation();
              suppressPageClickRef.current = false;
            }}
            className={`relative flex items-center justify-center shadow-2xl rounded-xl overflow-hidden bg-slate-900 border border-slate-800 ${
              zoomLevel > 1 ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : ''
            }`}
            style={{
              perspective: '2200px',
              perspectiveOrigin: '50% 50%',
            }}
          >
            {/* BOOK SPREAD CANVAS AREA */}
            <div
              ref={bookContentRef}
              className="flex items-center justify-center relative bg-slate-950"
              style={{
                width: isSinglePageMode ? `${pageWidth}px` : `${pageWidth * 2}px`,
                height: `${pageHeight}px`,
                transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})`,
                transformOrigin: 'center center',
                transition: isPanning ? 'none' : 'transform 200ms ease-out',
                touchAction: zoomLevel > 1 ? 'none' : 'auto',
              }}
            >
              {/* BOOK CENTER SPINE & SHADOW */}
              {!isSinglePageMode && (
                <div className="absolute left-1/2 top-0 bottom-0 w-6 -translate-x-1/2 z-20 pointer-events-none bg-gradient-to-r from-black/40 via-black/10 to-black/40 border-x border-slate-950/20 shadow-inner" />
              )}

              {/* LEFT PAGE SLOT */}
              {!isSinglePageMode && (
                <div
                  className="relative h-full overflow-hidden bg-slate-950 border-r border-slate-800/80 cursor-pointer group"
                  style={{ width: `${pageWidth}px` }}
                  onClick={handleTurnPrev}
                  onMouseEnter={() => setHoverCorner('tl')}
                  onMouseLeave={() => setHoverCorner(null)}
                >
                  {leftPage ? (
                    <>
                      <img
                        src={leftPage.dataUrl}
                        alt={`Page ${leftPage.pageNumber}`}
                        className="w-full h-full object-cover block pointer-events-none"
                      />
                      {/* Left Page Hover Curl Effect */}
                      <div className="absolute top-0 left-0 w-12 h-12 bg-gradient-to-br from-amber-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-700 p-6 text-center space-y-2 bg-gradient-to-br from-slate-950 to-slate-900">
                      <div className="w-16 h-16 rounded-full border border-slate-800 flex items-center justify-center text-slate-800 font-serif text-2xl font-bold">
                        3D
                      </div>
                      <span className="text-xs text-slate-600 font-mono">BOOK COVER BACK</span>
                    </div>
                  )}
                </div>
              )}

              {/* RIGHT PAGE SLOT */}
              <div
                className="relative h-full overflow-hidden bg-slate-950 cursor-pointer group"
                style={{ width: `${pageWidth}px` }}
                onClick={handleTurnNext}
                onMouseEnter={() => setHoverCorner('tr')}
                onMouseLeave={() => setHoverCorner(null)}
              >
                {rightPage ? (
                  <>
                    <img
                      src={rightPage.dataUrl}
                      alt={`Page ${rightPage.pageNumber}`}
                      className="w-full h-full object-cover block pointer-events-none"
                    />
                    {/* Right Page Hover Corner Curl Highlight */}
                    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-amber-400/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-bl-3xl" />
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-600 font-mono text-xs bg-slate-950">
                    封底 • 閱讀結束
                  </div>
                )}
              </div>

              {/* 3D FLIPPING ANIMATED LEAF OVERLAY */}
              <AnimatePresence>
                {isFlipping && flipDirection === 'next' && rightPage && (
                  <motion.div
                    key="flip-next-leaf"
                    initial={{ rotateY: 0, opacity: 1 }}
                    animate={{ rotateY: -180, opacity: 0.95 }}
                    transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      width: `${pageWidth}px`,
                      height: `${pageHeight}px`,
                      transformOrigin: 'left center',
                      transformStyle: 'preserve-3d',
                      zIndex: 30,
                    }}
                    className="rounded-r-xl overflow-hidden shadow-2xl border-l border-amber-500/30"
                  >
                    <img
                      src={rightPage.dataUrl}
                      alt="Flipping page"
                      className="w-full h-full object-cover block"
                    />
                    {/* Dynamic Shadow Layer */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 0.6, 0] }}
                      transition={{ duration: 0.5 }}
                      className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-transparent pointer-events-none"
                    />
                  </motion.div>
                )}

                {isFlipping && flipDirection === 'prev' && leftPage && (
                  <motion.div
                    key="flip-prev-leaf"
                    initial={{ rotateY: 0, opacity: 1 }}
                    animate={{ rotateY: 180, opacity: 0.95 }}
                    transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: `${pageWidth}px`,
                      height: `${pageHeight}px`,
                      transformOrigin: 'right center',
                      transformStyle: 'preserve-3d',
                      zIndex: 30,
                    }}
                    className="rounded-l-xl overflow-hidden shadow-2xl border-r border-amber-500/30"
                  >
                    <img
                      src={leftPage.dataUrl}
                      alt="Flipping page"
                      className="w-full h-full object-cover block"
                    />
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 0.6, 0] }}
                      transition={{ duration: 0.5 }}
                      className="absolute inset-0 bg-gradient-to-l from-black/80 via-black/30 to-transparent pointer-events-none"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Side Navigation Button (Desktop Only: hidden on mobile & tablet) */}
          <button
            onClick={handleTurnNext}
            disabled={currentPage >= book.totalPages || isFlipping}
            className="hidden lg:flex flex-shrink-0 p-3.5 rounded-full bg-slate-900/90 hover:bg-amber-500 hover:text-slate-950 text-slate-200 border border-slate-700/80 shadow-2xl backdrop-blur-md transition-all disabled:opacity-20 disabled:pointer-events-none z-30 group"
            title="下一頁"
          >
            <ChevronRight className="w-6 h-6 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};

