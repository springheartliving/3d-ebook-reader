export interface BookPage {
  pageNumber: number;
  dataUrl: string; // High-res image rendered from PDF canvas
  width: number;
  height: number;
  textSnippet?: string;
}

export interface Book {
  id: string;
  title: string;
  totalPages: number;
  pages: BookPage[];
  thumbnailDataUrl?: string;
  aspectRatio: number; // width / height
  fileSize?: string;
  uploadDate: string;
}

export interface Bookmark {
  id: string;
  pageNumber: number;
  title: string;
  note?: string;
  color: string;
  createdAt: string;
}

export type ViewMode = 'auto' | 'double' | 'single';

export type ReaderTheme = 'dark-luxury' | 'warm-paper' | 'minimal-light' | 'wood-dark' | 'midnight';

export interface ReaderSettings {
  soundEnabled: boolean;
  autoPlay: boolean;
  autoPlayInterval: number; // in seconds
  viewMode: ViewMode;
  theme: ReaderTheme;
  shadowIntensity: number;
}
