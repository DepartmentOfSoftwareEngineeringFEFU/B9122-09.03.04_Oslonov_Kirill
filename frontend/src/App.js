import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactCrop from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import './App.css';

import { RUBIK_PALETTE, DEFAULT_CONFIG, DEFAULT_THRESHOLDS } from './utils/constants';
import { calculatePixelData } from './utils/imageProcessing';

import Sidebar from './components/Sidebar';
import CanvasWorkspace from './components/CanvasWorkspace';
import ImageDropzone from './pages/upload';
import { generateMosaicPDF } from './utils/pdfGenerator';
import { Header } from './pages/header';
import MosaicProcessor from './utils/mosaicProccessor';
import useHistory from './utils/useHistory';

const App = () => {
  const [step, setStep] = useState(1);
  const [uploadedSrc, setUploadedSrc] = useState(null);
  const [croppedImg, setCroppedImg] = useState(null);
  const [crop, setCrop] = useState({ unit: '%', width: 50, aspect: 0.5 });
  const [completedCrop, setCompletedCrop] = useState(null);
  const imgRef = useRef(null);

  const [config, setConfig] = useState(DEFAULT_CONFIG);

  const [thresholds, setThresholds] = useState(DEFAULT_THRESHOLDS);

  const [selectedColor, setSelectedColor] = useState(RUBIK_PALETTE[RUBIK_PALETTE.length - 1]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isPanDisabled, setIsPanDisabled] = useState(true);

  const canvasRef = useRef(null);

  const [pdfConfig, setPdfConfig] = useState({ blockW: 3, blockH: 4 });

  //const [pixelData, setPixelData] = useState(null); // Новое состояние для хранения пиксельных данных

  const [showModal, setShowModal] = useState(false);
  const [targetStep, setTargetStep] = useState(null);

  const [brushSize, setBrushSize] = useState(1)

  const RENDER_SCALE = 4;

  const [
    pixelData,
    addHistoryState,
    updatePixelData, 
    undo,
    redo,
    canUndo,
    canRedo,
    resetHistory
  ] = useHistory(null);

  const handleDownloadPDF = () => {
    if (!pixelData) return;
    const tempCanvas = document.createElement('canvas');
    const sw = config.cubesW * 3;
    const sh = config.cubesH * 3;
    tempCanvas.width = sw;
    tempCanvas.height = sh;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.putImageData(
      new ImageData(pixelData.data, pixelData.width, pixelData.height),
      0,
      0
    );
    generateMosaicPDF(tempCanvas, config, pdfConfig);
  };


  const handleImageUpload = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedSrc(reader.result); 
      setStep(2); 
    };
    reader.readAsDataURL(file);
  };


  const handleSaveProject = () => {
  if (!pixelData || !croppedImg) {
    alert("Нет данных для сохранения!");
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = croppedImg.width;
  canvas.height = croppedImg.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(croppedImg, 0, 0);
  const croppedImageBase64 = canvas.toDataURL('image/png');

  const projectData = {
    meta: { type: "wlc-project", version: "1.1" },
    config,
    thresholds,
    sourceImage: croppedImageBase64, 
    pixelData: {
      width: pixelData.width,
      height: pixelData.height,
      data: Array.from(pixelData.data)
    }
  };

  const jsonString = JSON.stringify(projectData);
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.href = url;
  link.download = `project_${new Date().getTime()}.wlc`;
  link.click();
  URL.revokeObjectURL(url);
};

  const loadImageObject = (src) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; 
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error("Ошибка загрузки изображения в объект"));
    img.src = src;
  });
};

  // --- ЗАГРУЗКА ПРОЕКТА ---
  const handleLoadProject = (file) => {
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const json = JSON.parse(e.target.result);

        setConfig(json.config);
        if (json.thresholds) setThresholds(json.thresholds);
        if (json.pdfConfig) setPdfConfig(json.pdfConfig);

        if (json.sourceImage) {
          setUploadedSrc(json.sourceImage);

          try {
            const imgObj = await loadImageObject(json.sourceImage);
            setCroppedImg(imgObj);
            setCompletedCrop({
              unit: 'px',
              width: imgObj.width,
              height: imgObj.height,
              aspect: imgObj.width / imgObj.height,
              x: 0,
              y: 0
            });

          } catch (e) {
            console.error("Не удалось восстановить объект картинки", e);
          }
        }

        if (json.pixelData) {
          const loadedPixelData = {
            width: json.pixelData.width,
            height: json.pixelData.height,
            data: new Uint8ClampedArray(json.pixelData.data)
          };
          updatePixelData(loadedPixelData);
          resetHistory(loadedPixelData);
        }

        setStep(5);

      } catch (err) {
        console.error(err);
        alert("Ошибка при чтении файла проекта");
      }
    };
    reader.readAsText(file);
  };

  const applyCrop = () => {
    const image = imgRef.current;
    if (!image || !completedCrop) return;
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

  const process = useCallback(() => {
    if (!croppedImg) return;
    const { data, width, height } = calculatePixelData(croppedImg, config, thresholds);
    //setPixelData({ data, width, height });
    updatePixelData({ data, width, height });
  }, [config, croppedImg, thresholds, updatePixelData]);


  useEffect(() => {
    if (step >= 3 && pixelData && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d')
      const renderW = pixelData.width * RENDER_SCALE;
      const renderH = pixelData.height * RENDER_SCALE;

      canvas.width = renderW;
      canvas.height = renderH;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#111'; 
      ctx.fillRect(0, 0, renderW, renderH);
      const data = pixelData.data;
      const w = pixelData.width;
      const h = pixelData.height;
      const gap = config.showPixelGrid ? 1 : 0;
      const cellSize = RENDER_SCALE - gap;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;

          if (data[i + 3] === 0) continue;

          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          ctx.fillStyle = `rgb(${r},${g},${b})`;

          ctx.fillRect(
            x * RENDER_SCALE,
            y * RENDER_SCALE,
            cellSize,
            cellSize
          );
        }
      }

      if (config.showGrid) {
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(0, 0, 0, 1)"; 

        for (let x = 0; x <= w; x += 3) {
          if (x === 0) continue; 
          const xPos = x * RENDER_SCALE;
          ctx.moveTo(xPos, 0);
          ctx.lineTo(xPos, renderH);
        }

        for (let y = 0; y <= h; y += 3) {
          if (y === 0) continue;
          const yPos = y * RENDER_SCALE;
          ctx.moveTo(0, yPos);
          ctx.lineTo(renderW, yPos);
        }
        ctx.stroke();
      }
    }
  }, [pixelData, config, step]);


  useEffect(() => {
    if ((step >= 3) & (step < 5)) process();
  }, [config, step, thresholds, process]);


  const paintPixels = (startX, startY, currentDataObj) => {
    const { width, height, data } = currentDataObj;
    const newData = new Uint8ClampedArray(data); 
    const [r, g, b] = RUBIK_PALETTE.find(c => c.hex === selectedColor.hex)?.rgb || [0, 0, 0];

    const offset = Math.floor(brushSize / 2);

    for (let dy = -offset; dy < brushSize - offset; dy++) {
      for (let dx = -offset; dx < brushSize - offset; dx++) {
        const px = startX + dx;
        const py = startY + dy;

        if (px >= 0 && px < width && py >= 0 && py < height) {
          const i = (py * width + px) * 4;
          newData[i] = r;
          newData[i + 1] = g;
          newData[i + 2] = b;
          newData[i + 3] = 255;
        }
      }
    }
    return { ...currentDataObj, data: newData };
  };


  const handleDraw = (e, isClick = false) => {
    if ((!isDrawing && !isClick) || !isPanDisabled || !pixelData) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const rawX = (e.clientX - rect.left) * scaleX;
    const rawY = (e.clientY - rect.top) * scaleY;
    const x = Math.floor(rawX / RENDER_SCALE);
    const y = Math.floor(rawY / RENDER_SCALE);

    if (x >= 0 && x < pixelData.width && y >= 0 && y < pixelData.height) {
      const newPixelData = paintPixels(x, y, pixelData);
      updatePixelData(newPixelData);
    }
  };


  const handleStepChange = (nextStep) => {
    if (step === 5 && nextStep < 5) {
      setTargetStep(nextStep);
      setShowModal(true);
    } else {
      setStep(nextStep);
    }
  };

  const handleConfirmLeave = () => {
    if (pixelData) resetHistory(pixelData);
    setStep(targetStep);
    setShowModal(false); 
  };

  const handleMouseUp = () => {
    if (isDrawing) {
      setIsDrawing(false);
      if (pixelData) {
        addHistoryState(pixelData);
      }
    }
  };

  const download = () => {
    const link = document.createElement('a');
    link.download = 'rubik-art.png';
    link.href = canvasRef.current.toDataURL();
    link.click();
  };


  return (
    <div className="container-fluid px-0 ">

      <Header
        step={step}
        onStepChange={handleStepChange}
        croppedImg={croppedImg}
        pixelData={pixelData}
      />
      <main className="row g-0">


        {step === 7 && pixelData && (
          <MosaicProcessor
            pixelData={pixelData.data}
            width={pixelData.width}
            height={pixelData.height}
            config={config}
            pdfConfig={pdfConfig}
            canvas={canvasRef.current}
          />
        )}

        {step === 1 && (
          <div className="col-12 upload-zone ">
            <ImageDropzone
              onImageUpload={handleImageUpload}
              onProjectLoad={handleLoadProject}
            />
          </div>
        )}


        {step === 2 && (
          <div className="crop-screen">
            <div className='d-flex justify-content-center'>
              <ReactCrop crop={crop} onChange={c => setCrop(c)} onComplete={c => setCompletedCrop(c)}>
                <img src={uploadedSrc} ref={imgRef} alt="Source" />
              </ReactCrop>
            </div>
            <button className="btn-action" onClick={applyCrop}>Далее</button>
          </div>
        )}

        {(step >= 3) && (step < 7) && (
          <div className="col-12 px-0">
            <div className="editor-view row px-0 g-0">
              <div className='col-10 px-0 h-100'>
                <CanvasWorkspace
                  canvasRef={canvasRef}
                  config={config}
                  pixelData={pixelData} 
                  isDrawing={isDrawing}
                  isPanDisabled={isPanDisabled}
                  setIsDrawing={setIsDrawing}
                  handleDraw={handleDraw}
                  handleMouseUp={handleMouseUp} 
                  brushSize={brushSize} 
                />
              </div>
              <div className='col-2 px-0 h-100'>
                <Sidebar
                  pixelData={pixelData}
                  step={step}
                  config={config}
                  setConfig={setConfig}
                  setStep={setStep}
                  isPanDisabled={isPanDisabled}
                  setIsPanDisabled={setIsPanDisabled}
                  selectedColor={selectedColor}
                  setSelectedColor={setSelectedColor}
                  onDownload={download}
                  completedCrop={completedCrop}
                  thresholds={thresholds}
                  setThresholds={setThresholds}
                  pdfConfig={pdfConfig}
                  setPdfConfig={setPdfConfig}
                  onDownloadPDF={handleDownloadPDF}
                  onRedo={redo}
                  onUndo={undo}
                  canRedo={canRedo}
                  canUndo={canUndo}
                  brushSize={brushSize}
                  setBrushSize={setBrushSize}
                  onSaveProject={handleSaveProject}
                />
              </div>
            </div>
          </div>
        )}
      </main>
      {showModal && <div className="modal-backdrop fade show"></div>}

      {/* Bootstrap Modal */}
      <div className={`modal fade ${showModal ? 'show d-block' : ''}`} tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content text-dark">
            <div className="modal-header">
              <h5 className="modal-title">Внимание!</h5>
              <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
            </div>
            <div className="modal-body">
              <p>При возврате к настройкам все ваши правки кистью будут удалены. Вы уверены, что хотите продолжить?</p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Отмена
              </button>
              <button type="button" className="btn btn-danger" onClick={handleConfirmLeave}>
                Да, сбросить и вернуться
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;