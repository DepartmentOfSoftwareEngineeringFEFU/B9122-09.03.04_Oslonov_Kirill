import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactCrop from 'react-image-crop';
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import 'react-image-crop/dist/ReactCrop.css';
import './App.css';

// Палитра кубика (по яркости для градиентного метода)
const RUBIK_PALETTE = [
  { name: 'Black/Shadow', rgb: [20, 20, 20], hex: '#141414' }, // Опционально для теней, если нужно
  { name: 'Blue', rgb: [0, 69, 173], hex: '#0045AD' },
  { name: 'Red', rgb: [185, 0, 0], hex: '#B90000' },
  { name: 'Green', rgb: [0, 155, 72], hex: '#009B48' },
  { name: 'Orange', rgb: [255, 88, 0], hex: '#FF5800' },
  { name: 'Yellow', rgb: [255, 213, 0], hex: '#FFD500' },
  { name: 'White', rgb: [255, 255, 255], hex: '#FFFFFF' },
].sort((a, b) => (a.rgb[0]+a.rgb[1]+a.rgb[2]) - (b.rgb[0]+b.rgb[1]+b.rgb[2]));

const App = () => {
  const [step, setStep] = useState(1);
  const [uploadedSrc, setUploadedSrc] = useState(null);
  const [croppedImg, setCroppedImg] = useState(null);
  const [crop, setCrop] = useState({ unit: '%', width: 50, aspect: 1 });
  const [completedCrop, setCompletedCrop] = useState(null);
  const imgRef = useRef(null);

  const [config, setConfig] = useState({
    cubesW: 30, // Кол-во кубиков в ширину
    cubesH: 30, // Кол-во кубиков в высоту
    resizeMethod: 'bilinear',
    brightness: 0,
    contrast: 0,
    gamma: 1.0,
    sharpen: 0,
    ditherMethod: 'gradient', // gradient, errorDiffusion, ordered
    ditherAmount: 1.0,
    showGrid: true
  });

  const [selectedColor, setSelectedColor] = useState(RUBIK_PALETTE[RUBIK_PALETTE.length - 1]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isPanDisabled, setIsPanDisabled] = useState(true);

  const canvasRef = useRef(null);

  // --- Загрузка и Кроп ---
  const onFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => { setUploadedSrc(reader.result); setStep(2); };
      reader.readAsDataURL(file);
    }
  };

  const applyCrop = () => {
    const image = imgRef.current;
    const canvas = document.createElement('canvas');
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    canvas.width = completedCrop.width * scaleX;
    canvas.height = completedCrop.height * scaleY;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, completedCrop.x * scaleX, completedCrop.y * scaleY, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    
    const img = new Image();
    img.onload = () => {
      setCroppedImg(img);
      const aspect = canvas.width / canvas.height;
      setConfig(prev => ({ ...prev, cubesH: Math.round(prev.cubesW / aspect) }));
      setStep(3);
    };
    img.src = canvas.toDataURL();
  };

  // --- Ядро обработки изображений ---
  const process = useCallback(() => {
    if (!croppedImg || !canvasRef.current) return;
    const canvas = canvasRef.current;
    
    // ВАЖНО: 1 кубик = 3х3 стикера. N кубиков = N*3 пикселей на канвасе.
    const sw = config.cubesW * 3;
    const sh = config.cubesH * 3;
    
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');

    // 1. Изменение размера
    ctx.imageSmoothingEnabled = config.resizeMethod !== 'nearest';
    ctx.drawImage(croppedImg, 0, 0, sw, sh);

    let imgData = ctx.getImageData(0, 0, sw, sh);
    let data = imgData.data;

    // 2. Резкость (Оператор Лапласа)
    if (config.sharpen > 0) {
      const amount = config.sharpen * 0.5;
      const kernel = [0, -amount, 0, -amount, 1 + amount * 4, -amount, 0, -amount, 0];
      const side = 3;
      const halfSide = 1;
      const output = new Uint8ClampedArray(data.length);
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          let r=0, g=0, b=0;
          for (let cy=0; cy<side; cy++) {
            for (let cx=0; cx<side; cx++) {
              const scy = Math.min(sh-1, Math.max(0, y + cy - halfSide));
              const scx = Math.min(sw-1, Math.max(0, x + cx - halfSide));
              const srcIdx = (scy * sw + scx) * 4;
              const wt = kernel[cy * side + cx];
              r += data[srcIdx] * wt; g += data[srcIdx+1] * wt; b += data[srcIdx+2] * wt;
            }
          }
          const i = (y * sw + x) * 4;
          output[i] = r; output[i+1] = g; output[i+2] = b; output[i+3] = 255;
        }
      }
      data = output;
    }

    // 3. Яркость и Контраст
    const contrastFactor = (259 * (config.contrast + 255)) / (255 * (259 - config.contrast));
    for (let i = 0; i < data.length; i += 4) {
      for (let j = 0; j < 3; j++) {
        let v = data[i+j];
        v += config.brightness; // Яркость
        v = contrastFactor * (v - 128) + 128; // Контраст
        if (config.gamma !== 1.0) v = 255 * Math.pow(v / 255, 1 / config.gamma); // Гамма
        data[i+j] = Math.max(0, Math.min(255, v));
      }
    }

    // 4. Пикселизация (Аппроксимация)
    const findClosest = (r, g, b) => {
      let min = Infinity, closest = RUBIK_PALETTE[0].rgb;
      RUBIK_PALETTE.forEach(c => {
        const d = Math.sqrt((r-c.rgb[0])**2 + (g-c.rgb[1])**2 + (b-c.rgb[2])**2);
        if (d < min) { min = d; closest = c.rgb; }
      });
      return closest;
    };

    if (config.ditherMethod === 'gradient') {
      // Метод градиента: яркость пикселя -> индекс в палитре
      for (let i = 0; i < data.length; i += 4) {
        const brightness = (data[i] + data[i+1] + data[i+2]) / 3;
        const idx = Math.floor((brightness / 256) * RUBIK_PALETTE.length);
        const c = RUBIK_PALETTE[Math.min(idx, RUBIK_PALETTE.length - 1)].rgb;
        data[i] = c[0]; data[i+1] = c[1]; data[i+2] = c[2];
      }
    } else if (config.ditherMethod === 'errorDiffusion') {
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const i = (y * sw + x) * 4;
          const old = [data[i], data[i+1], data[i+2]];
          const clr = findClosest(...old);
          data[i] = clr[0]; data[i+1] = clr[1]; data[i+2] = clr[2];
          const err = old.map((v, j) => (v - clr[j]) * config.ditherAmount);
          const distribute = (dx, dy, f) => {
            if (x+dx>=0 && x+dx<sw && y+dy<sh) {
              const ni = ((y+dy)*sw + (x+dx))*4;
              data[ni]+=err[0]*f; data[ni+1]+=err[1]*f; data[ni+2]+=err[2]*f;
            }
          };
          distribute(1,0,7/16); distribute(-1,1,3/16); distribute(0,1,5/16); distribute(1,1,1/16);
        }
      }
    } else {
        // Ordered Dithering
        const bayer = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
        for (let y = 0; y < sh; y++) {
          for (let x = 0; x < sw; x++) {
            const i = (y * sw + x) * 4;
            const th = (bayer[y%4][x%4]/16 - 0.5) * (64 * config.ditherAmount);
            const clr = findClosest(data[i]+th, data[i+1]+th, data[i+2]+th);
            data[i]=clr[0]; data[i+1]=clr[1]; data[i+2]=clr[2];
          }
        }
    }

    ctx.putImageData(new ImageData(data, sw, sh), 0, 0);
  }, [config, croppedImg]);

  useEffect(() => { if (step >= 3) process(); }, [config, step, process]);

  // Отрисовка сетки поверх
  const drawOverlay = (ctx, w, h) => {
    if (!config.showGrid) return;
    ctx.lineWidth = 0.1;
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    // Тонкая сетка (стикеры)
    for(let i=0; i<=w; i++) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,h); ctx.stroke(); }
    for(let i=0; i<=h; i++) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(w,i); ctx.stroke(); }
    // Жирная сетка (кубики)
    ctx.lineWidth = 0.3;
    ctx.strokeStyle = "black";
    for(let i=0; i<=w; i+=3) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,h); ctx.stroke(); }
    for(let i=0; i<=h; i+=3) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(w,i); ctx.stroke(); }
  };

  const handleDraw = (e) => {
    if ((!isDrawing && e.type !== 'mousedown') || !isPanDisabled) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) * (canvas.width / rect.width));
    const y = Math.floor((e.clientY - rect.top) * (canvas.height / rect.height));
    if (x >= 0 && x < canvas.width && y >= 0 && y < canvas.height) {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = selectedColor.hex;
      ctx.fillRect(x, y, 1, 1);
    }
  };

  return (
    <div className="rubik-app">
      <header className="app-header">
        <div className="logo">RUBIK-ART v2.0</div>
        <div className="nav">
          <button className={step===1?'active':''} onClick={()=>setStep(1)}>1. Загрузка</button>
          <button className={step===3?'active':''} disabled={!croppedImg} onClick={()=>setStep(3)}>2. Настройка</button>
          <button className={step===4?'active':''} disabled={!croppedImg} onClick={()=>setStep(4)}>3. Редактор</button>
        </div>
      </header>

      <main className="app-body">
        {step === 1 && (
          <div className="upload-screen">
            <input type="file" onChange={onFileChange} accept="image/*" />
            <p>Выберите фото для мозаики</p>
          </div>
        )}

        {step === 2 && (
          <div className="crop-screen">
            <ReactCrop crop={crop} onChange={c => setCrop(c)} onComplete={c => setCompletedCrop(c)}>
              <img src={uploadedSrc} ref={imgRef} alt="Source" />
            </ReactCrop>
            <button className="btn-action" onClick={applyCrop}>Далее</button>
          </div>
        )}

        {step >= 3 && (
          <div className="editor-view">
            <aside className="controls-panel">
              {step === 3 && (
                <div className="group">
                  <h3>Параметры Кубиков</h3>
                  <label>Размер (кубиков W):
                    <input type="number" value={config.cubesW} onChange={e => setConfig({...config, cubesW: +e.target.value})} />
                  </label>
                  <label>Метод сжатия:
                    <select value={config.resizeMethod} onChange={e => setConfig({...config, resizeMethod: e.target.value})}>
                      <option value="nearest">Ближайший сосед</option>
                      <option value="bilinear">Бикубическая</option>
                    </select>
                  </label>
                  <hr/>
                  <h3>Коррекция</h3>
                  <label>Яркость: {config.brightness} <input type="range" min="-100" max="100" value={config.brightness} onChange={e => setConfig({...config, brightness: +e.target.value})} /></label>
                  <label>Контраст: {config.contrast} <input type="range" min="-100" max="100" value={config.contrast} onChange={e => setConfig({...config, contrast: +e.target.value})} /></label>
                  <label>Резкость (Лаплас): {config.sharpen} <input type="range" min="0" max="10" step="1" value={config.sharpen} onChange={e => setConfig({...config, sharpen: +e.target.value})} /></label>
                  <hr/>
                  <h3>Пикселизация</h3>
                  <select value={config.ditherMethod} onChange={e => setConfig({...config, ditherMethod: e.target.value})}>
                    <option value="gradient">Метод градиента</option>
                    <option value="ordered">Упорядоченный дизеринг</option>
                    <option value="errorDiffusion">Диффузия ошибки</option>
                  </select>
                  <button className="btn-next" onClick={()=>setStep(4)}>В редактор →</button>
                </div>
              )}

              {step === 4 && (
                <div className="group">
                  <h3>Инструменты</h3>
                  <div className="tool-switcher">
                    <button className={!isPanDisabled?'active':''} onClick={()=>setIsPanDisabled(false)}>🖐 Панорама</button>
                    <button className={isPanDisabled?'active':''} onClick={()=>setIsPanDisabled(true)}>🖌 Кисть</button>
                  </div>
                  <div className="palette">
                    {RUBIK_PALETTE.map(c => (
                      <div key={c.name} className={`swatch ${selectedColor.name===c.name?'selected':''}`} 
                           style={{backgroundColor:c.hex}} onClick={()=>setSelectedColor(c)} />
                    ))}
                  </div>
                  <label><input type="checkbox" checked={config.showGrid} onChange={e => setConfig({...config, showGrid: e.target.checked})} /> Показать сетку</label>
                  <button className="btn-save" onClick={() => {
                    const link = document.createElement('a');
                    link.download = 'rubik-art.png';
                    link.href = canvasRef.current.toDataURL();
                    link.click();
                  }}>Скачать PNG</button>
                </div>
              )}
            </aside>

            <section className="canvas-container">
              <TransformWrapper initialScale={5} minScale={0.5} maxScale={50} disabled={isDrawing && isPanDisabled}>
                <TransformComponent wrapperStyle={{width: "100%", height: "100%"}}>
                  <div style={{position: 'relative'}}>
                    <canvas ref={canvasRef} className="pixel-canvas" 
                            onMouseDown={(e)=>{if(isPanDisabled){setIsDrawing(true); handleDraw(e)}}}
                            onMouseMove={handleDraw} onMouseUp={()=>setIsDrawing(false)} />
                  </div>
                </TransformComponent>
              </TransformWrapper>
              <div className="status-bar">
                Сетка: {config.cubesW * 3} x {config.cubesH * 3} стикеров | Всего кубиков: {config.cubesW * config.cubesH}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;