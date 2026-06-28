import { RUBIK_PALETTE } from './constants';

// --- Helper Functions (Интерполяция и Свертка) ---

const cubicHermite = (A, B, C, D, t) => {
  const a = -A / 2.0 + (3.0 * B) / 2.0 - (3.0 * C) / 2.0 + D / 2.0;
  const b = A - (5.0 * B) / 2.0 + 2.0 * C - D / 2.0;
  const c = -A / 2.0 + C / 2.0;
  const d = B;
  return a * t * t * t + b * t * t + c * t + d;
};

const getPixelValue = (data, width, height, x, y, offset) => {
  x = Math.max(0, Math.min(width - 1, x));
  y = Math.max(0, Math.min(height - 1, y));
  return data[(y * width + x) * 4 + offset];
};

const applyBicubicResize = (srcCtx, srcW, srcH, destW, destH) => {
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;
  const destImg = new ImageData(destW, destH);
  const ratioX = srcW / destW;
  const ratioY = srcH / destH;

  for (let y = 0; y < destH; y++) {
    for (let x = 0; x < destW; x++) {
      const xMapping = x * ratioX;
      const yMapping = y * ratioY;
      const xInt = Math.floor(xMapping);
      const yInt = Math.floor(yMapping);
      const xDiff = xMapping - xInt;
      const yDiff = yMapping - yInt;

      for (let channel = 0; channel < 3; channel++) {
        const col0 = cubicHermite(
          getPixelValue(srcData, srcW, srcH, xInt - 1, yInt - 1, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 0, yInt - 1, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 1, yInt - 1, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 2, yInt - 1, channel),
          xDiff
        );
        const col1 = cubicHermite(
          getPixelValue(srcData, srcW, srcH, xInt - 1, yInt + 0, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 0, yInt + 0, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 1, yInt + 0, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 2, yInt + 0, channel),
          xDiff
        );
        const col2 = cubicHermite(
          getPixelValue(srcData, srcW, srcH, xInt - 1, yInt + 1, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 0, yInt + 1, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 1, yInt + 1, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 2, yInt + 1, channel),
          xDiff
        );
        const col3 = cubicHermite(
          getPixelValue(srcData, srcW, srcH, xInt - 1, yInt + 2, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 0, yInt + 2, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 1, yInt + 2, channel),
          getPixelValue(srcData, srcW, srcH, xInt + 2, yInt + 2, channel),
          xDiff
        );

        let val = cubicHermite(col0, col1, col2, col3, yDiff);
        destImg.data[(y * destW + x) * 4 + channel] = Math.max(0, Math.min(255, val));
      }
      destImg.data[(y * destW + x) * 4 + 3] = 255;
    }
  }
  return destImg;
};

const convolve = (data, w, h, kernel) => {
  const side = Math.round(Math.sqrt(kernel.length));
  const halfSide = Math.floor(side / 2);
  const output = new Uint8ClampedArray(data.length);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      for (let cy = 0; cy < side; cy++) {
        for (let cx = 0; cx < side; cx++) {
          const scy = Math.min(h - 1, Math.max(0, y + cy - halfSide));
          const scx = Math.min(w - 1, Math.max(0, x + cx - halfSide));
          const srcIdx = (scy * w + scx) * 4;
          const wt = kernel[cy * side + cx];
          r += data[srcIdx] * wt;
          g += data[srcIdx + 1] * wt;
          b += data[srcIdx + 2] * wt;
        }
      }
      const i = (y * w + x) * 4;
      output[i] = Math.min(255, Math.max(0, r));
      output[i + 1] = Math.min(255, Math.max(0, g));
      output[i + 2] = Math.min(255, Math.max(0, b));
      output[i + 3] = 255;
    }
  }
  return output;
};

const findClosestColor = (r, g, b) => {
  let min = Infinity, closest = RUBIK_PALETTE[0].rgb;
  RUBIK_PALETTE.forEach(c => {
    const d = Math.sqrt((r - c.rgb[0]) ** 2 + (g - c.rgb[1]) ** 2 + (b - c.rgb[2]) ** 2);
    if (d < min) { min = d; closest = c.rgb; }
  });
  return closest;
};

// --- Вычисление пиксельных данных (без отрисовки) ---
export const calculatePixelData = (croppedImg, config, thresholds) => {

  // const startTime = performance.now();

  if (!croppedImg || typeof croppedImg === 'string') {
    console.warn("Ожидание загрузки объекта изображения...");
    return;
  }

  const sw = config.cubesW * 3;
  const sh = config.cubesH * 3;

  const calcCanvas = document.createElement('canvas');
  calcCanvas.width = sw;
  calcCanvas.height = sh;
  const ctx = calcCanvas.getContext('2d');

  // 1. ИНТЕРПОЛЯЦИЯ (Nearest, Bilinear, Bicubic)
  if (config.resizeMethod === 'bicubic') {
    const tempC = document.createElement('canvas');
    tempC.width = croppedImg.width;
    tempC.height = croppedImg.height;
    const tempCtx = tempC.getContext('2d');
    tempCtx.drawImage(croppedImg, 0, 0);
    const bicubicData = applyBicubicResize(tempCtx, croppedImg.width, croppedImg.height, sw, sh);
    ctx.putImageData(bicubicData, 0, 0);
  } else {
    // Включаем сглаживание для bilinear, выключаем для nearest
    ctx.imageSmoothingEnabled = config.resizeMethod !== 'nearest';
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(croppedImg, 0, 0, sw, sh);
  }

  let imgData = ctx.getImageData(0, 0, sw, sh);
  let data = imgData.data;

  // 2. РЕЗКОСТЬ (Лаплас или Unsharp)
  if (config.sharpen > 0) {
    let kernel;
    const amount = config.sharpen * 0.2;
    if (config.sharpenMethod === 'laplace') {
      // Матрица Лапласа (выделение краев)
      kernel = [0, -amount, 0, -amount, 1 + 4 * amount, -amount, 0, -amount, 0];
    } else {
      // Unsharp masking
      kernel = [-amount, -amount, -amount, -amount, 8 * amount + 1, -amount, -amount, -amount, -amount];
    }
    const sharpened = convolve(data, sw, sh, kernel);
    data.set(sharpened);
  }

  // 3. ЦВЕТОКОРРЕКЦИЯ
  const contrastFactor = (259 * (config.contrast + 255)) / (255 * (259 - config.contrast));
  for (let i = 0; i < data.length; i += 4) {
    for (let j = 0; j < 3; j++) {
      let v = data[i + j];

      // Яркость
      if (config.brightMethod === 'linear') {
        v += config.brightness;
      } else if (config.gamma > 0) {
        v = 255 * Math.pow(v / 255, 1 / config.gamma);
      }

      // Контраст
      v = contrastFactor * (v - 128) + 128;
      data[i + j] = Math.max(0, Math.min(255, v));
    }
  }

  // 4. ПИКСЕЛИЗАЦИЯ
  if (config.ditherMethod === 'gradient') {
    // Используем ручные пороги (thresholds)
    // Палитра отсортирована: [Blue(темный), Red, Orange, Yellow, White(светлый)]
    // thresholds - массив границ, например [50, 100, 150, 200]
    for (let i = 0; i < data.length; i += 4) {
      const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;

      let colorIndex = 0;
      // Находим в какой диапазон попадает яркость
      for (let k = 0; k < thresholds.length; k++) {
        if (brightness > thresholds[k]) {
          colorIndex = k + 1;
        }
      }
      // Ограничитель на всякий случай
      colorIndex = Math.min(colorIndex, RUBIK_PALETTE.length - 1);

      const c = RUBIK_PALETTE[colorIndex].rgb;
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2];
    }
  } else if (config.ditherMethod === 'errorDiffusion') {
    // Floyd-Steinberg
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const i = (y * sw + x) * 4;
        const old = [data[i], data[i + 1], data[i + 2]];
        const clr = findClosestColor(...old);
        data[i] = clr[0]; data[i + 1] = clr[1]; data[i + 2] = clr[2];
        const err = old.map((v, j) => (v - clr[j]) * config.ditherAmount);
        const distribute = (dx, dy, f) => {
          if (x + dx >= 0 && x + dx < sw && y + dy < sh) {
            const ni = ((y + dy) * sw + (x + dx)) * 4;
            data[ni] += err[0] * f; data[ni + 1] += err[1] * f; data[ni + 2] += err[2] * f;
          }
        };
        distribute(1, 0, 7 / 16); distribute(-1, 1, 3 / 16); distribute(0, 1, 5 / 16); distribute(1, 1, 1 / 16);
      }
    }
  } else {
    // Ordered (Bayer)
    const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const i = (y * sw + x) * 4;
        const th = (bayer[y % 4][x % 4] / 16 - 0.5) * (64 * config.ditherAmount);
        const clr = findClosestColor(data[i] + th, data[i + 1] + th, data[i + 2] + th);
        data[i] = clr[0]; data[i + 1] = clr[1]; data[i + 2] = clr[2];
      }
    }
  }

  // const endTime = performance.now();
  // const executionTime = ((endTime - startTime) / 1000).toFixed(3);

  // console.log(
  //   `Время пикселизации (${config.ditherMethod}): ${executionTime} сек`
  // );

  return {
    data: new Uint8ClampedArray(imgData.data),
    width: sw,
    height: sh
  };
};
