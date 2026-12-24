import * as pdfjsLib from 'pdfjs-dist';
import { Book, BookPage } from '../types';

// Set up pdf.js worker URL
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
}

export async function parsePdfFile(
  file: File,
  onProgress?: (progress: number, current: number, total: number) => void
): Promise<Book> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  const pages: BookPage[] = [];
  let firstPageWidth = 600;
  let firstPageHeight = 800;
  let thumbnailDataUrl: string | undefined;

  for (let i = 1; i <= numPages; i++) {
    const page = await pdfDoc.getPage(i);
    // Render at 2.0 scale for crisp text and images
    const viewport = page.getViewport({ scale: 2.0 });

    if (i === 1) {
      firstPageWidth = viewport.width / 2;
      firstPageHeight = viewport.height / 2;
    }

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    if (context) {
      const renderContext = {
        canvasContext: context,
        viewport: viewport,
      };
      await page.render(renderContext).promise;
    }

    // Extract text snippet for search
    let textSnippet = '';
    try {
      const textContent = await page.getTextContent();
      textSnippet = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ');
    } catch {
      textSnippet = '';
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    if (i === 1) {
      const thumbnailCanvas = document.createElement('canvas');
      const thumbnailScale = Math.min(1, 360 / canvas.width);
      thumbnailCanvas.width = Math.round(canvas.width * thumbnailScale);
      thumbnailCanvas.height = Math.round(canvas.height * thumbnailScale);
      const thumbnailContext = thumbnailCanvas.getContext('2d');
      if (thumbnailContext) {
        thumbnailContext.drawImage(
          canvas,
          0,
          0,
          thumbnailCanvas.width,
          thumbnailCanvas.height
        );
        thumbnailDataUrl = thumbnailCanvas.toDataURL('image/jpeg', 0.8);
      }
    }

    pages.push({
      pageNumber: i,
      dataUrl,
      width: viewport.width / 2,
      height: viewport.height / 2,
      textSnippet,
    });

    if (onProgress) {
      onProgress(Math.round((i / numPages) * 100), i, numPages);
    }
  }

  const title = file.name.replace(/\.pdf$/i, '');
  const fileSizeMb = (file.size / (1024 * 1024)).toFixed(2) + ' MB';

  return {
    id: `pdf-${Date.now()}`,
    title,
    totalPages: numPages,
    pages,
    thumbnailDataUrl,
    aspectRatio: firstPageWidth / firstPageHeight,
    fileSize: fileSizeMb,
    uploadDate: new Date().toLocaleDateString('zh-TW'),
  };
}

export async function renderPdfThumbnail(file: Blob): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdfDoc = await loadingTask.promise;
    const page = await pdfDoc.getPage(1);
    const viewport = page.getViewport({ scale: 0.6 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('無法建立 PDF 縮圖畫布');

    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: context, viewport }).promise;
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally {
    await loadingTask.destroy();
  }
}

/**
 * Generate high-quality demo eBooks with vibrant graphics, rich typography,
 * diagrams, charts, and photography layouts.
 */
export function generateDemoBook(type: 'photo' | 'tech' | 'magazine'): Book {
  const configs = {
    photo: {
      title: '極簡視覺與光影攝影集',
      category: 'PHOTOGRAPHY & ART',
      accentColor: '#f59e0b',
      pagesCount: 12,
      subtitle: 'MINIMALIST LIGHT & SHADOW',
    },
    tech: {
      title: '2026 前沿科技與 AI 趨勢白皮書',
      category: 'TECH & AI REPORT',
      accentColor: '#38bdf8',
      pagesCount: 10,
      subtitle: 'ARTIFICIAL INTELLIGENCE ERA',
    },
    magazine: {
      title: 'SLOW LIFE 質感生活風格誌',
      category: 'LIFESTYLE MAGAZINE',
      accentColor: '#d97706',
      pagesCount: 14,
      subtitle: 'CRAFTING MINDFUL EVERYDAY',
    },
  };

  const config = configs[type];
  const pages: BookPage[] = [];
  const width = 600;
  const height = 800;

  for (let i = 1; i <= config.pagesCount; i++) {
    const canvas = document.createElement('canvas');
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.scale(2, 2);

      // Determine colors based on book type
      let bgColor = '#18181c';
      let textColor = '#f1f5f9';
      let mutedColor = '#94a3b8';
      let cardBg = '#27272a';
      let borderCol = '#3f3f46';

      if (type === 'magazine') {
        bgColor = i === 1 ? '#2c221e' : i % 2 === 0 ? '#fcf9f2' : '#f5efe6';
        textColor = i === 1 ? '#fcf9f2' : '#292524';
        mutedColor = i === 1 ? '#d6d3d1' : '#78716c';
        cardBg = i === 1 ? '#3d302b' : '#e7e0d3';
        borderCol = i === 1 ? '#52433d' : '#d6cebe';
      } else if (type === 'tech') {
        bgColor = '#0f172a';
        textColor = '#f8fafc';
        mutedColor = '#94a3b8';
        cardBg = '#1e293b';
        borderCol = '#334155';
      } else {
        // photo
        bgColor = '#111115';
        textColor = '#f8fafc';
        mutedColor = '#a1a1aa';
        cardBg = '#1f1f24';
        borderCol = '#2d2d35';
      }

      // Background fill
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);

      // Outer margin frame
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.strokeRect(20, 20, width - 40, height - 40);

      if (i === 1) {
        // --- COVER PAGE (Page 1) ---
        // Header Category Badge
        ctx.fillStyle = config.accentColor;
        ctx.fillRect(50, 65, 140, 26);
        ctx.fillStyle = type === 'magazine' ? '#ffffff' : '#0f172a';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(config.category, 60, 82);

        // Title
        ctx.font = 'bold 30px sans-serif';
        ctx.fillStyle = textColor;
        ctx.fillText(config.title, 50, 140);

        // Subtitle
        ctx.font = '500 14px sans-serif';
        ctx.fillStyle = config.accentColor;
        ctx.fillText(config.subtitle, 50, 170);

        // Decorative Art Illustration Box
        ctx.save();
        ctx.fillStyle = cardBg;
        ctx.fillRect(50, 210, width - 100, 420);
        ctx.strokeStyle = config.accentColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(65, 225, width - 130, 390);

        if (type === 'photo') {
          // Camera Lens Artwork
          ctx.beginPath();
          ctx.arc(width / 2, 420, 110, 0, Math.PI * 2);
          ctx.strokeStyle = config.accentColor;
          ctx.lineWidth = 4;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(width / 2, 420, 75, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
          ctx.fill();

          ctx.fillStyle = '#f8fafc';
          ctx.font = '14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('• 35mm f/1.4 Art Lens •', width / 2, 570);
          ctx.textAlign = 'left';
        } else if (type === 'tech') {
          // Tech Neural Network Nodes
          const nodes = [
            { x: 180, y: 320 },
            { x: 420, y: 320 },
            { x: 300, y: 420 },
            { x: 180, y: 520 },
            { x: 420, y: 520 },
          ];

          nodes.forEach((n1, idx) => {
            nodes.forEach((n2, idx2) => {
              if (idx < idx2) {
                ctx.beginPath();
                ctx.moveTo(n1.x, n1.y);
                ctx.lineTo(n2.x, n2.y);
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
              }
            });

            ctx.beginPath();
            ctx.arc(n1.x, n1.y, 14, 0, Math.PI * 2);
            ctx.fillStyle = config.accentColor;
            ctx.fill();
          });

          ctx.fillStyle = '#38bdf8';
          ctx.font = '14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('NEURAL ARCHITECTURE DIAGRAM 2026', width / 2, 580);
          ctx.textAlign = 'left';
        } else {
          // Magazine Coffee & Botanical Pattern
          ctx.beginPath();
          ctx.arc(width / 2, 400, 90, 0, Math.PI * 2);
          ctx.fillStyle = '#d97706';
          ctx.globalAlpha = 0.2;
          ctx.fill();
          ctx.globalAlpha = 1.0;

          ctx.font = 'bold 20px serif';
          ctx.fillStyle = '#d97706';
          ctx.textAlign = 'center';
          ctx.fillText('SLOW LIVING & MINDFULNESS', width / 2, 405);
          ctx.font = '13px sans-serif';
          ctx.fillStyle = mutedColor;
          ctx.fillText('ISSUE 42 • SPRING EDITION', width / 2, 435);
          ctx.textAlign = 'left';
        }
        ctx.restore();

        // Footer Instructions
        ctx.font = '12px sans-serif';
        ctx.fillStyle = mutedColor;
        ctx.fillText('互動式 3D 電子書 • 點擊右側或拖曳角落翻頁', 50, height - 55);
        ctx.fillText('支援手機觸控滑動手勢與擬真紙張音效', 50, height - 35);
      } else if (i === 2) {
        // --- PAGE 2: TABLE OF CONTENTS ---
        ctx.font = 'bold 22px sans-serif';
        ctx.fillStyle = textColor;
        ctx.fillText('目 錄 與 專 題 導 讀', 50, 70);

        ctx.strokeStyle = config.accentColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(50, 85);
        ctx.lineTo(180, 85);
        ctx.stroke();

        const tocItems = [
          { num: '01', title: '主題簡介與設計核心理念', page: '03' },
          { num: '02', title: '視覺韻律與空間構圖法則', page: '05' },
          { num: '03', title: '光影變化與材質質感探討', page: '07' },
          { num: '04', title: '當代數位互動美學演進', page: '09' },
          { num: '05', title: '使用者體驗與感官體驗融合', page: '11' },
        ];

        let tocY = 130;
        tocItems.forEach((item) => {
          // Card Box
          ctx.fillStyle = cardBg;
          ctx.fillRect(50, tocY, width - 100, 65);

          // Number badge
          ctx.fillStyle = config.accentColor;
          ctx.font = 'bold 18px sans-serif';
          ctx.fillText(item.num, 70, tocY + 38);

          // Title
          ctx.fillStyle = textColor;
          ctx.font = 'bold 14px sans-serif';
          ctx.fillText(item.title, 115, tocY + 38);

          // Page Number
          ctx.fillStyle = mutedColor;
          ctx.font = '13px sans-serif';
          ctx.fillText(`P. ${item.page}`, width - 100, tocY + 38);

          tocY += 80;
        });

        // Bottom Highlight Callout Box
        ctx.fillStyle = cardBg;
        ctx.fillRect(50, tocY + 10, width - 100, 110);
        ctx.strokeStyle = config.accentColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(50, tocY + 10, width - 100, 110);

        ctx.fillStyle = config.accentColor;
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('【 本期特別企劃 】', 70, tocY + 35);

        ctx.fillStyle = textColor;
        ctx.font = '13px sans-serif';
        ctx.fillText('本冊完美示範網頁 3D 電子書的高品質渲染，包含自動縮圖導覽、', 70, tocY + 60);
        ctx.fillText('跨裝置 RWD 響應式佈局以及擬真音效體驗。', 70, tocY + 82);
      } else {
        // --- PAGE 3+: CONTENT PAGES ---
        // Header
        ctx.font = '12px sans-serif';
        ctx.fillStyle = mutedColor;
        ctx.fillText(config.title, 50, 48);
        ctx.fillText(`PAGE ${i} / ${config.pagesCount}`, width - 130, 48);

        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(50, 58);
        ctx.lineTo(width - 50, 58);
        ctx.stroke();

        // Page Title
        const titles = [
          '',
          '',
          '01. 空間韻律與視覺層次',
          '02. 色彩哲學與氛圍塑造',
          '03. 數位時代的質感再現',
          '04. 光影交錯的極簡幾何',
          '05. 跨界創新與未來展望',
          '06. 互動觸控與人機對話',
          '07. 典藏圖集與美學精選',
          '08. 數據視覺化與精準呈現',
          '09. 經典案例剖析與思維',
          '10. 結語與出版致謝誌',
        ];

        const pageTitle = titles[i - 1] || `專題單元 0${i}：創新與質感探索`;
        ctx.font = 'bold 20px sans-serif';
        ctx.fillStyle = textColor;
        ctx.fillText(pageTitle, 50, 95);

        // Graphic Illustration Block
        ctx.fillStyle = cardBg;
        ctx.fillRect(50, 120, width - 100, 230);

        // Draw dynamic graphic content depending on theme
        if (type === 'tech') {
          // Render a mockup Bar Chart / Metric Graph on Canvas
          ctx.fillStyle = config.accentColor;
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText('【 效能數據成長趨勢分析圖 】', 75, 150);

          const bars = [
            { label: 'Q1', val: 110 },
            { label: 'Q2', val: 150 },
            { label: 'Q3', val: 190 },
            { label: 'Q4', val: 240 },
          ];

          bars.forEach((bar, bIdx) => {
            const bx = 110 + bIdx * 90;
            const bh = bar.val * 0.6;
            const by = 300 - bh;

            ctx.fillStyle = config.accentColor;
            ctx.fillRect(bx, by, 45, bh);

            ctx.fillStyle = textColor;
            ctx.font = '12px sans-serif';
            ctx.fillText(bar.label, bx + 12, 320);
            ctx.fillText(`+${bar.val}%`, bx + 5, by - 8);
          });
        } else if (type === 'photo') {
          // Render Framed Gallery Image Mockup
          ctx.strokeStyle = config.accentColor;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(80, 145, width - 160, 180);

          ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
          ctx.beginPath();
          ctx.arc(width / 2, 235, 50, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = config.accentColor;
          ctx.font = '13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`EXHIBITION GALLERY #0${i} • TOKYO 2026`, width / 2, 240);
          ctx.textAlign = 'left';
        } else {
          // Render Magazine Layout Illustration
          ctx.fillStyle = config.accentColor;
          ctx.font = 'bold 15px serif';
          ctx.fillText('“ 簡約並非缺少細節，而是細節的完美凝練。”', 80, 180);

          ctx.fillStyle = mutedColor;
          ctx.font = '13px sans-serif';
          ctx.fillText('— 典藏專題專訪 • 質感生活的 100 種可能性', 80, 220);

          ctx.strokeStyle = config.accentColor;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(80, 250);
          ctx.lineTo(width - 80, 250);
          ctx.stroke();
        }

        // Paragraph Body Text
        ctx.font = '14px sans-serif';
        ctx.fillStyle = textColor;

        const paragraphs = [
          '閱讀器在網頁端重現真實書籍的翻頁質感，結合 3D 弧形光影變化與自然彎曲視角，帶來無與倫比的沉浸式閱讀體驗。',
          '無論是在手機上使用直立觸控滑動手勢，還是在大螢幕桌機上欣賞雙頁對開，視覺比例與元件解析度皆能自動調配至最佳狀態。',
          '透過劃線書籤、頁面全景縮圖導覽以及多款奢華閱讀主題切換，讓每一本上傳的 PDF 文件都如同精品雜誌般煥發全新活力。',
        ];

        let textY = 380;
        paragraphs.forEach((p) => {
          ctx.fillText(p, 50, textY);
          textY += 32;
        });

        // Highlight Callout Card at bottom
        ctx.fillStyle = cardBg;
        ctx.fillRect(50, 520, width - 100, 180);
        ctx.strokeStyle = config.accentColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(50, 520, width - 100, 180);

        ctx.fillStyle = config.accentColor;
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(`【 KEY HIGHLIGHT • CHAPTER 0${i} 】`, 70, 550);

        ctx.fillStyle = textColor;
        ctx.font = '13px sans-serif';
        ctx.fillText('1. 拖曳或點擊可上傳個人專屬 PDF 文件檔。', 70, 580);
        ctx.fillText('2. 支援鍵盤 Left/Right 方向鍵、滾輪與手機觸控翻頁。', 70, 608);
        ctx.fillText('3. 內建擬真紙張翻頁聲效與可自訂全螢幕情境氛圍。', 70, 636);
        ctx.fillText('4. 右下角書籤按鈕可隨時釘選重點與撰寫心得筆記。', 70, 664);

        // Page Number
        ctx.font = '12px font-mono sans-serif';
        ctx.fillStyle = mutedColor;
        ctx.fillText(`- ${i} -`, width / 2 - 10, height - 35);
      }
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    pages.push({
      pageNumber: i,
      dataUrl,
      width,
      height,
      textSnippet: `頁面 ${i} ${config.title}`,
    });
  }

  return {
    id: `demo-${type}-${Date.now()}`,
    title: config.title,
    totalPages: config.pagesCount,
    pages,
    aspectRatio: width / height,
    fileSize: '3.5 MB',
    uploadDate: new Date().toLocaleDateString('zh-TW'),
  };
}
