import { jsPDF } from "jspdf";
import { RUBIK_PALETTE } from "./constants";

const COLOR_TO_LETTER = {
  'White': 'W', 'Yellow': 'Y', 'Red': 'R', 'Orange': 'O', 'Blue': 'B', 'Green': 'G'
};

const getPixelInfo = (ctx, x, y, SCALE) => {
  const sampleX = (x * SCALE) + Math.floor(SCALE / 2);
  const sampleY = (y * SCALE) + Math.floor(SCALE / 2);
  const data = ctx.getImageData(sampleX, sampleY, 1, 1).data;
  const r = data[0], g = data[1], b = data[2];
  
  let minD = Infinity, closest = RUBIK_PALETTE[0];
  RUBIK_PALETTE.forEach(c => {
    const d = Math.sqrt((r - c.rgb[0]) ** 2 + (g - c.rgb[1]) ** 2 + (b - c.rgb[2]) ** 2);
    if (d < minD) { minD = d; closest = c; }
  });

  const brightness = (closest.rgb[0] + closest.rgb[1] + closest.rgb[2]) / 3;
  return {
    rgb: closest.rgb,
    letter: COLOR_TO_LETTER[closest.name] || '?',
    isDark: brightness < 128
  };
};

export const generateMosaicPDF = (canvas, config, pdfConfig) => {

  const startTime = performance.now();
  const doc = new jsPDF('portrait', 'mm', 'a4');
  const { blockW, blockH } = pdfConfig;
  const { cubesW, cubesH } = config;
  const ctx = canvas.getContext('2d');

  const stickersW = cubesW * 3;
  const stickersH = cubesH * 3;
  const stickersPerBlockW = blockW * 3;
  const stickersPerBlockH = blockH * 3;

  const numCols = Math.ceil(cubesW / blockW);
  const numRows = Math.ceil(cubesH / blockH);

  const SCALE = canvas.width / stickersW; 

  const fullImageData = canvas.toDataURL('image/png');

  // --- ТИТУЛЬНЫЙ ЛИСТ ---
  doc.setFont("helvetica", "bold");
  doc.text(`${cubesW}x${cubesH}=${cubesH * cubesW}`, 15, 20);
  doc.addImage(fullImageData, 'PNG', 15, 30, 180, (180 * stickersH) / stickersW);

  // --- ЦИКЛ ПО БЛОКАМ ---
  // Начинаем с нижнего ряда (r = numRows - 1)
  for (let r = numRows - 1; r >= 0; r--) {
    for (let c = 0; c < numCols; c++) {
      doc.addPage();
      
      const colLetter = String.fromCharCode(65 + c);
      const rowNum = numRows - r;
      const blockTitle = `${colLetter}${rowNum}`;

      // Координаты начала текущего блока в стикерах
      const startXSticker = c * stickersPerBlockW;
      const startYSticker = r * stickersPerBlockH;

      // Реальный размер блока (для краевых блоков, которые могут быть меньше)
      const currentBlockStickersW = Math.min(stickersPerBlockW, stickersW - startXSticker);
      const currentBlockStickersH = Math.min(stickersPerBlockH, stickersH - startYSticker);

      // 1. МИНИ-КАРТА (Навигация)
      const miniW = 60;
      const miniH = (miniW * stickersH) / stickersW;
      const miniX = 15;
      const miniY = 10;
      doc.addImage(fullImageData, 'PNG', miniX, miniY, miniW, miniH);
      

      doc.setLineWidth(0.6);
      doc.setDrawColor(0); // чёрная рамка
      doc.rect(miniX, miniY, miniW, miniH, 'D');
      // РАСЧЕТ РАМКИ 
      const scale = miniW / stickersW;
      const rectX = miniX + (startXSticker * scale);
      const rectY = miniY + (startYSticker * scale);
      const rectW = currentBlockStickersW * scale;
      const rectH = currentBlockStickersH * scale;

      doc.setLineWidth(0.6);
      doc.setDrawColor(0, 255, 0);
      doc.rect(rectX, rectY, rectW, rectH, 'D');

      // 2. ЗАГОЛОВОК
      doc.setFontSize(100);
      doc.setTextColor(0);
      doc.text(blockTitle, 195, miniY + 30, { align: "right" });

      // 3. СЕТКА СТИКЕРОВ
      const margin = 15;
      const maxGridAreaWidth = 180;
      const bottomMargin = 15;
      const pageHeight = 297;
      const startGridY = Math.max(miniY + miniH + 10, 45);
      const availableHeight = pageHeight - startGridY - bottomMargin;

      // Адаптивный размер стикера
      const stickerSizeW = maxGridAreaWidth / currentBlockStickersW;
      const stickerSizeH = availableHeight / currentBlockStickersH;
      const stickerSize = Math.min(stickerSizeW, stickerSizeH);

      // Адаптивная ширина сетки 
      const gridWidth = currentBlockStickersW * stickerSize;
      const gridStartX = margin + (maxGridAreaWidth - gridWidth) / 2; // Центрируем по горизонтали для лучшего вида

      for (let by = 0; by < currentBlockStickersH; by++) {
        for (let bx = 0; bx < currentBlockStickersW; bx++) {
          const info = getPixelInfo(ctx, startXSticker + bx, startYSticker + by, SCALE);
          const posX = gridStartX + (bx * stickerSize);
          const posY = startGridY + (by * stickerSize);

          // закрашенный квадрат с рамкой (имитация пластика)
          doc.setLineWidth(0.1);
          doc.setDrawColor(160); // Светло-серая сетка между пикселями
          doc.setFillColor(info.rgb[0], info.rgb[1], info.rgb[2]);
          doc.rect(posX, posY, stickerSize, stickerSize, 'FD');

          // Буква
          doc.setFontSize(stickerSize * 1.5);
          doc.setTextColor(info.isDark ? 255 : 0);
          doc.text(info.letter, posX + (stickerSize / 2), posY + (stickerSize / 1.5), { align: "center" });
        }
      }

      // 4. ЖИРНАЯ СЕТКА (Разделение на кубики 3х3)
      doc.setLineWidth(0.5);
      doc.setDrawColor(0);
      // Вертикальные линии
      for (let i = 0; i <= Math.ceil(currentBlockStickersW / 3); i++) {
        const x = gridStartX + (i * 3 * stickerSize);
        doc.line(x, startGridY, x, startGridY + (currentBlockStickersH * stickerSize));
      }
      // Горизонтальные линии
      for (let j = 0; j <= Math.ceil(currentBlockStickersH / 3); j++) {
        const y = startGridY + (j * 3 * stickerSize);
        doc.line(gridStartX, y, gridStartX + (currentBlockStickersW * stickerSize), y);
      }
    }
  }

  doc.save(`Mosaic_Instruction.pdf`);
  const endTime = performance.now();
  const executionTime = ((endTime - startTime) / 1000).toFixed(3);

  console.log(
    `Время пикселизации (${executionTime} сек`
  );
};


const COLOR_MAP = {
  'W': [255, 255, 255], 
  'Y': [255, 213, 0],   
  'G': [0, 255, 0],    
  'B': [0, 0, 255],    
  'O': [255, 88, 0],    
  'R': [255, 0, 0],   
  'unknown': [255, 255, 255] 
};

const getRGB = (char) => {
  if (!char) return COLOR_MAP['unknown'];
  const key = String(char).trim().charAt(0).toUpperCase(); 
  return COLOR_MAP[key] || COLOR_MAP['unknown'];
};

export const generateAlgorithmsPDF = (sortedAlgorithms, pdfConfig) => {

  const startTime = performance.now();

  const doc = new jsPDF('portrait', 'mm', 'a4');
  const { blockW, blockH } = pdfConfig;

  sortedAlgorithms.forEach((block, blockIdx) => {
    if (blockIdx > 0) doc.addPage();

    const margin = 15;
    
    // --- ЗАГОЛОВОК СТРАНИЦЫ ---
    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.setTextColor(50);
    doc.text(`Block ${block.blockTitle}`, margin, 20);
    
    doc.setDrawColor(180);
    doc.setLineWidth(0.5);
    doc.line(margin, 25, 195, 25);

    // --- ПАРАМЕТРЫ СЕТКИ ---
    const startGridY = 35;
    const availableWidth = 210 - (margin * 2);
    // Оставляем место снизу страницы
    const availableHeight = 297 - startGridY - 15; 

    const cellWidth = availableWidth / blockW;
    const cellHeight = availableHeight / blockH;

    // --- ОТРИСОВКА КУБИКОВ ---
    block.cubes.forEach((cube, index) => {
      // Рассчитываем координаты ячейки
      const bx = index % blockW; // колонка
      const by = Math.floor(index / blockW); // строка

      const startX = margin + (bx * cellWidth);
      const startY = startGridY + (by * cellHeight);

      // Размеры миниатюры 3x3 внутри ячейки
      // Ограничиваем размер, чтобы не было гигантских кубов, если блоков мало
      const faceSize = Math.min(cellWidth * 0.7, cellHeight * 0.5, 22);
      const stickerSize = faceSize / 3;
      
      const faceStartX = startX + (cellWidth - faceSize) / 2;
      const faceStartY = startY + 8; // Чуть ниже верхней границы ячейки

      // --- ЛОГИКА ОБРАБОТКИ ПАТТЕРНА ---
      let patternArray = [];
      
      if (cube.pattern) {
        // Если это строка типа "WWYWWYWWY", разбиваем её посимвольно
        if (typeof cube.pattern === 'string') {
          patternArray = cube.pattern.split(''); 
        } else if (Array.isArray(cube.pattern)) {
          patternArray = cube.pattern;
        }
      }

      if (patternArray.length === 9) {
        patternArray.forEach((char, i) => {
          const row = Math.floor(i / 3);
          const col = i % 3;
          
          const rgb = getRGB(char);

          // Заливка
          doc.setFillColor(rgb[0], rgb[1], rgb[2]);
          // Обводка (черная и тонкая), чтобы белые стикеры были видны
          doc.setDrawColor(20); 
          doc.setLineWidth(0.1); 

          // 'FD' = Fill + Draw
          doc.rect(
            faceStartX + (col * stickerSize), 
            faceStartY + (row * stickerSize), 
            stickerSize, 
            stickerSize, 
            'FD'
          );
        });
      } else {
        // Если данных нет, рисуем пустой квадрат с крестиком
        doc.setDrawColor(200);
        doc.rect(faceStartX, faceStartY, faceSize, faceSize);
        doc.line(faceStartX, faceStartY, faceStartX + faceSize, faceStartY + faceSize);
      }

      // --- ТЕКСТ: ПОЗИЦИЯ ---
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100);
      doc.text(
        cube.cubePos, 
        startX + (cellWidth / 2), 
        faceStartY - 2, 
        { align: "center" }
      );

      // --- ТЕКСТ: АЛГОРИТМ ---
      doc.setFont("courier", "bold");
      doc.setFontSize(10);
      doc.setTextColor(0);
      
      const algoText = cube.algorithm || "SOLVED";
      // Разбиваем текст, если он шире ячейки
      const splitAlgo = doc.splitTextToSize(algoText, cellWidth - 2);
      
      doc.text(
        splitAlgo, 
        startX + (cellWidth / 2), 
        faceStartY + faceSize + 5, 
        { align: "center" }
      );
      
      doc.setDrawColor(240);
      doc.rect(startX, startY, cellWidth, cellHeight);
    });
  });

  doc.save(`Mosaic_Guide_${new Date().getTime()}.pdf`);
  
  const endTime = performance.now();
  const executionTime = ((endTime - startTime) / 1000).toFixed(3);

  console.log(
    `Время пикселизации (${executionTime} сек`
  );
};