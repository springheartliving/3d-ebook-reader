import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Maximize2,
  Minimize2,
  Palette,
  LayoutGrid,
  Columns2,
  Square,
  HelpCircle,
  Library,
  Home,
  Menu,
  Layers,
  Sparkles,
  PanelTopClose,
} from 'lucide-react';
import { Book, ReaderSettings, ReaderTheme } from '../types';

interface ToolbarProps {
  book: Book;
  settings: ReaderSettings;
  onUpdateSettings: (newSettings: Partial<ReaderSettings>) => void;
  onGoHome?: () => void;
  onOpenLibrary?: () => void;
  onUploadNewPdf?: () => void;
  onOpenThumbnails: () => void;
  onOpenTouchGuide: () => void;
  onHideToolbar: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  book,
  settings,
  onUpdateSettings,
  onGoHome,
  onOpenLibrary,
  onUploadNewPdf,
  onOpenThumbnails,
  onOpenTouchGuide,
  onHideToolbar,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const themeMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const handleOpenLibrary = onOpenLibrary || onUploadNewPdf;

  // Listen to fullscreen changes from browser
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Click outside to close menus
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (themeMenuRef.current && !themeMenuRef.current.contains(target)) {
        setShowThemePicker(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setShowMoreMenu(false);
      }
    };

    document.addEventListener('pointerdown', handleClickOutside);
    return () => document.removeEventListener('pointerdown', handleClickOutside);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
      }
    }
  };

  const themes: { id: ReaderTheme; name: string; bgClass: string; color: string }[] = [
    { id: 'dark-luxury', name: '深色奢華', bgClass: 'bg-[#171923] border-slate-600', color: '#171923' },
    { id: 'warm-paper', name: '經典暖紙', bgClass: 'bg-[#ead2ad] border-amber-300 text-amber-950', color: '#ead2ad' },
    { id: 'minimal-light', name: '極簡純白', bgClass: 'bg-[#f8fafc] border-slate-300 text-slate-800', color: '#f8fafc' },
    { id: 'wood-dark', name: '木紋奢華', bgClass: 'bg-[#2a1b15] border-amber-900', color: '#2a1b15' },
    { id: 'midnight', name: '現代暗夜', bgClass: 'bg-[#0b1f3a] border-sky-800', color: '#0b1f3a' },
  ];

  return (
    <header className="relative z-30 bg-slate-900/85 backdrop-blur-md border-b border-slate-800/80 px-2 sm:px-6 py-2 flex items-center justify-between text-slate-200 select-none shadow-lg">
      {/* Left: Home Button & Book Title (Expands to fill all remaining space!) */}
      <div className="flex items-center gap-1.5 sm:gap-3 overflow-hidden flex-1 min-w-0 mr-2 sm:mr-4">
        {onGoHome && (
          <button
            onClick={onGoHome}
            className="flex items-center gap-1.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-amber-300 border border-slate-700/80 p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold transition-all shadow-xs shrink-0 cursor-pointer group"
            title="回到首頁"
          >
            <Home className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
            <span className="hidden sm:inline">首頁</span>
          </button>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2 overflow-hidden min-w-0 flex-1">
          <BookOpen className="w-4 h-4 text-amber-400 shrink-0 hidden md:block" />
          <div className="truncate min-w-0 flex-1">
            <h1
              className="text-xs sm:text-sm font-bold text-slate-100 truncate"
              title={book.title}
            >
              {book.title}
            </h1>
            <p className="text-[10px] sm:text-[11px] text-slate-400 truncate hidden xs:block sm:block">
              共 {book.totalPages} 頁 • {book.fileSize || '電子書'}
            </p>
          </div>
        </div>
      </div>

      {/* Right Controls (Fixed width, never squishes book title) */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* ========================================================= */}
        {/* DESKTOP & TABLET CONTROLS (hidden on mobile, sm:flex/block) */}
        {/* ========================================================= */}

        {/* Desktop View Mode Switcher */}
        <div className="hidden sm:flex items-center bg-slate-800/80 rounded-xl p-0.5 border border-slate-700/60">
          <button
            onClick={() => onUpdateSettings({ viewMode: 'auto' })}
            className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all cursor-pointer ${
              settings.viewMode === 'auto'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="自動適應模式 (直向單頁、橫向雙頁)"
          >
            自動
          </button>
          <button
            onClick={() => onUpdateSettings({ viewMode: 'double' })}
            className={`px-2 py-1 text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
              settings.viewMode === 'double'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="雙頁對開"
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">雙頁</span>
          </button>
          <button
            onClick={() => onUpdateSettings({ viewMode: 'single' })}
            className={`px-2 py-1 text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
              settings.viewMode === 'single'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="單頁縱向"
          >
            <Square className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">單頁</span>
          </button>
        </div>

        {/* Desktop Thumbnails View Button */}
        <button
          onClick={onOpenThumbnails}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-amber-300 border border-slate-700/50 transition-colors cursor-pointer hidden sm:block"
          title="頁面全景縮圖"
        >
          <LayoutGrid className="w-4 h-4" />
        </button>

        {/* Desktop Theme Picker Dropdown */}
        <div className="relative hidden sm:block" ref={themeMenuRef}>
          <button
            onClick={() => setShowThemePicker(!showThemePicker)}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              showThemePicker
                ? 'bg-slate-700 text-amber-300 border-slate-600'
                : 'bg-slate-800/80 text-slate-300 hover:text-amber-300 border-slate-700/50'
            }`}
            title="閱讀器主題背景"
          >
            <Palette className="w-4 h-4" />
          </button>

          {showThemePicker && (
            <div className="absolute right-0 mt-2 w-44 bg-slate-900/95 backdrop-blur-xl border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 space-y-1 animate-in fade-in zoom-in-95 duration-150">
              <div className="text-[11px] font-semibold text-slate-400 px-2 py-1 uppercase tracking-wider">
                選擇閱讀氛圍
              </div>
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    onUpdateSettings({ theme: t.id });
                    setShowThemePicker(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs rounded-xl flex items-center justify-between border transition-all cursor-pointer ${
                    settings.theme === t.id
                      ? 'border-amber-500 bg-amber-500/10 text-amber-300 font-bold'
                      : 'border-transparent hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <span>{t.name}</span>
                  <div
                    className="w-3.5 h-3.5 rounded-full border border-slate-600 shadow-xs"
                    style={{ backgroundColor: t.color }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Desktop Sound Toggle */}
        <button
          onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
          className={`p-2 rounded-xl border transition-colors cursor-pointer hidden sm:flex ${
            settings.soundEnabled
              ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              : 'bg-slate-800/80 text-slate-500 border-slate-700/50 hover:text-slate-300'
          }`}
          title={settings.soundEnabled ? '關閉翻頁音效' : '開啟翻頁音效'}
        >
          {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* Desktop Slideshow Auto Play */}
        <button
          onClick={() => onUpdateSettings({ autoPlay: !settings.autoPlay })}
          className={`p-2 rounded-xl border transition-colors cursor-pointer hidden sm:flex ${
            settings.autoPlay
              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40 animate-pulse'
              : 'bg-slate-800/80 text-slate-300 border-slate-700/50 hover:text-emerald-300'
          } items-center gap-1.5 text-xs font-medium`}
          title={settings.autoPlay ? '停止自動播放' : '自動簡報播放'}
        >
          {settings.autoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span className="hidden md:inline">{settings.autoPlay ? '播放中' : '自動播放'}</span>
        </button>

        {/* Desktop Mobile Touch Guide */}
        <button
          onClick={onOpenTouchGuide}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-amber-300 border border-slate-700/50 transition-colors hidden sm:block cursor-pointer"
          title="手機觸控手勢教學"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Desktop Fullscreen Button */}
        <button
          onClick={toggleFullscreen}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-amber-300 border border-slate-700/50 transition-colors hidden sm:block cursor-pointer"
          title={isFullscreen ? '退出全螢幕' : '全螢幕閱讀'}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {/* ========================================================= */}
        {/* MOBILE EXCLUSIVE: "MORE OPTIONS" MENU (sm:hidden)        */}
        {/* Uses hamburger/horizontal lines icon (Menu)               */}
        {/* Aside from "書庫", all features are consolidated here!    */}
        {/* ========================================================= */}
        <div className="relative sm:hidden" ref={moreMenuRef}>
          <button
            onClick={() => setShowMoreMenu(!showMoreMenu)}
            className={`px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold ${
              showMoreMenu
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md font-bold'
                : settings.autoPlay
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 animate-pulse'
                : 'bg-slate-800/90 text-slate-200 hover:text-amber-300 border-slate-700/80 shadow-xs'
            }`}
            title="閱讀功能選單"
          >
            {/* Horizontal lines icon (三條橫線漢堡圖標) */}
            <Menu className="w-4 h-4" />
            <span>選單</span>
            {settings.autoPlay && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 ml-0.5 animate-ping" />
            )}
          </button>

          {showMoreMenu && (
            <div className="absolute right-0 mt-2 w-72 max-h-[82vh] overflow-y-auto bg-slate-900/98 backdrop-blur-2xl border border-slate-700/90 rounded-2xl shadow-2xl p-3 z-50 space-y-3 animate-in fade-in zoom-in-95 duration-150 overscroll-contain">
              {/* Menu Header (Clean and informative, removed confusing "一般" tag) */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  閱讀功能選單
                </span>
                {settings.autoPlay ? (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                    自動播放中
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400">
                    {settings.viewMode === 'double' ? '雙頁模式' : settings.viewMode === 'single' ? '單頁模式' : '自動適應'}
                  </span>
                )}
              </div>

              {/* 1. 版面顯示模式 (View Mode) */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  <span>版面顯示模式</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-800/70 rounded-xl border border-slate-700/60">
                  <button
                    onClick={() => onUpdateSettings({ viewMode: 'auto' })}
                    className={`py-2 px-1 rounded-lg text-xs font-semibold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                      settings.viewMode === 'auto'
                        ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                        : 'text-slate-300 hover:bg-slate-700/70'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span className="text-[11px]">自動</span>
                  </button>
                  <button
                    onClick={() => onUpdateSettings({ viewMode: 'double' })}
                    className={`py-2 px-1 rounded-lg text-xs font-semibold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                      settings.viewMode === 'double'
                        ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                        : 'text-slate-300 hover:bg-slate-700/70'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    <span className="text-[11px]">雙頁對開</span>
                  </button>
                  <button
                    onClick={() => onUpdateSettings({ viewMode: 'single' })}
                    className={`py-2 px-1 rounded-lg text-xs font-semibold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                      settings.viewMode === 'single'
                        ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                        : 'text-slate-300 hover:bg-slate-700/70'
                    }`}
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span className="text-[11px]">單頁縱向</span>
                  </button>
                </div>
              </div>

              {/* 2. 頁面全景縮圖導覽 (Thumbnails) */}
              <div>
                <button
                  onClick={() => {
                    setShowMoreMenu(false);
                    onOpenThumbnails();
                  }}
                  className="w-full text-left px-3 py-2.5 text-xs rounded-xl flex items-center justify-between text-slate-100 hover:text-amber-300 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 transition-all cursor-pointer shadow-xs group"
                >
                  <div className="flex items-center gap-2.5">
                    <LayoutGrid className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                    <span className="font-bold text-slate-100 group-hover:text-amber-300">頁面全景縮圖導覽</span>
                  </div>
                  <span className="text-[10px] text-amber-400/90 bg-amber-500/10 px-2 py-0.5 rounded-full font-mono font-bold">
                    共 {book.totalPages} 頁
                  </span>
                </button>
              </div>

              {/* 3. 閱讀氛圍主題切換 (Theme Picker) */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-amber-400" />
                  <span>閱讀氛圍主題</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5 p-1.5 bg-slate-800/70 rounded-xl border border-slate-700/60">
                  {themes.map((t) => {
                    const isActive = settings.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => onUpdateSettings({ theme: t.id })}
                        className={`p-1.5 rounded-lg flex flex-col items-center gap-1 transition-all cursor-pointer ${
                          isActive
                            ? 'bg-slate-700/90 ring-2 ring-amber-400 shadow-xs'
                            : 'hover:bg-slate-700/40 opacity-70 hover:opacity-100'
                        }`}
                        title={t.name}
                      >
                        <div
                          className="w-4 h-4 rounded-full border border-slate-600 shadow-xs"
                          style={{ backgroundColor: t.color }}
                        />
                        <span className={`text-[9px] font-bold truncate max-w-full ${isActive ? 'text-amber-300' : 'text-slate-300'}`}>
                          {t.name.slice(0, 2)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. 自動簡報播放、音效、全螢幕、教學列表 */}
              <div className="space-y-1 pt-1 border-t border-slate-800">
                {/* 自動播放 */}
                <button
                  onClick={() => onUpdateSettings({ autoPlay: !settings.autoPlay })}
                  className={`w-full text-left px-2.5 py-2 text-xs rounded-xl flex items-center justify-between transition-all cursor-pointer ${
                    settings.autoPlay
                      ? 'bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/40'
                      : 'text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {settings.autoPlay ? (
                      <Pause className="w-4 h-4 text-emerald-400 animate-pulse" />
                    ) : (
                      <Play className="w-4 h-4 text-slate-400" />
                    )}
                    <span className="font-semibold">自動簡報播放</span>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      settings.autoPlay
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {settings.autoPlay ? '播放中' : '關閉'}
                  </span>
                </button>

                {/* 翻頁音效 */}
                <button
                  onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                  className={`w-full text-left px-2.5 py-2 text-xs rounded-xl flex items-center justify-between transition-all cursor-pointer ${
                    settings.soundEnabled
                      ? 'bg-amber-500/10 text-amber-300 font-bold border border-amber-500/30'
                      : 'text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {settings.soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-amber-400" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-400" />
                    )}
                    <span className="font-semibold">翻頁立體音效</span>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      settings.soundEnabled
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {settings.soundEnabled ? '開啟' : '靜音'}
                  </span>
                </button>

                {/* 全螢幕切換 */}
                <button
                  onClick={toggleFullscreen}
                  className="w-full text-left px-2.5 py-2 text-xs rounded-xl flex items-center justify-between text-slate-200 hover:bg-slate-800/80 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    {isFullscreen ? (
                      <Minimize2 className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Maximize2 className="w-4 h-4 text-slate-400" />
                    )}
                    <span className="font-semibold">{isFullscreen ? '退出全螢幕' : '全螢幕閱讀'}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {isFullscreen ? '已全螢幕' : '點擊切換'}
                  </span>
                </button>

                {/* 手勢教學 */}
                <button
                  onClick={() => {
                    setShowMoreMenu(false);
                    onOpenTouchGuide();
                  }}
                  className="w-full text-left px-2.5 py-2 text-xs rounded-xl flex items-center justify-between text-slate-200 hover:bg-slate-800/80 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <HelpCircle className="w-4 h-4 text-slate-400" />
                    <span className="font-semibold">手機觸控手勢教學</span>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* LIBRARY FLOATING WINDOW BUTTON                            */}
        {/* Always visible on both Mobile & Desktop!                  */}
        {/* ========================================================= */}
        <button
          onClick={handleOpenLibrary}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-xs transition-all cursor-pointer flex-shrink-0"
          title="開啟書庫 (浮動視窗)"
        >
          <Library className="w-4 h-4" />
          <span>書庫</span>
        </button>
        <button
          type="button"
          onClick={onHideToolbar}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-amber-300 border border-slate-700/50 transition-colors cursor-pointer"
          aria-label="隱藏頂部工具列"
          title="隱藏頂部工具列"
        >
          <PanelTopClose className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
