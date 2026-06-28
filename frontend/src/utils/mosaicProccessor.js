import React, { useState, useMemo } from 'react';
import axios from 'axios'; 
import RubikFace from './rubicFace';
import { generateAlgorithmsPDF } from './pdfGenerator';


const MosaicProcessor = ({ pixelData, width, height, config, pdfConfig, canvas }) => {
  const [algorithms, setAlgorithms] = useState([]);
  const [loading, setLoading] = useState(false);

  const { cubesW, cubesH } = config;
  const { blockW, blockH } = pdfConfig;

  const handleProcess = async () => {
    setLoading(true);
    const startTime = performance.now();
    try {
      const response = await axios.post('http://localhost:8000/api/process-image/', {
        pixelData: Array.from(pixelData),
        width,
        height
      });
      setAlgorithms(response.data.results);

      requestAnimationFrame(() => {
      const endTime = performance.now();
      const executionTime = ((endTime - startTime) / 1000).toFixed(3);

      console.log(
        `Время генерации алгоритмов: ${executionTime} сек`
      );
    });
    
    } catch (error) {
      console.error('Error processing image', error);
    }
    setLoading(false);
  };



  // --- ЛОГИКА ПЕРЕГРУППИРОВКИ ---
  const sortedAlgorithms = useMemo(() => {
    if (algorithms.length === 0) return [];

    const numCols = Math.ceil(cubesW / blockW);
    const numRows = Math.ceil(cubesH / blockH);
    const result = [];

    for (let r = numRows - 1; r >= 0; r--) {
      for (let c = 0; c < numCols; c++) {
        
        const colLetter = String.fromCharCode(65 + c);
        const rowNum = numRows - r;
        const blockTitle = `${colLetter}${rowNum}`;

        const blockCubes = [];

        for (let by = 0; by < blockH; by++) {
          for (let bx = 0; bx < blockW; bx++) {
            const actualCubeY = r * blockH + by;
            const actualCubeX = c * blockW + bx;

            if (actualCubeY < cubesH && actualCubeX < cubesW) {
              const originalIdx = actualCubeY * cubesW + actualCubeX;
              if (algorithms[originalIdx]) {
                blockCubes.push({
                  ...algorithms[originalIdx],
                  cubePos: `Row ${by + 1}, Column ${bx + 1}`
                });
              }
            }
          }
        }

        if (blockCubes.length > 0) {
          result.push({
            blockTitle,
            cubes: blockCubes
          });
        }
      }
    }
    return result;
  }, [algorithms, cubesW, cubesH, blockW, blockH]);

  const handleAlgorithms = () =>{
    generateAlgorithmsPDF(sortedAlgorithms, pdfConfig)
  }

  return (
  <div className="container my-4">
  <div className="d-flex justify-content-between align-items-center mb-3 p-3 bg-light rounded shadow-sm">
    <div>
      <h5 className="mb-1">Генерация алгоритмов</h5>
      <small className="text-muted">Сначала сгенерируйте, затем скачайте результат</small>
    </div>

    <div className="d-flex gap-2">
      <button 
        onClick={handleProcess} 
        disabled={loading} 
        className={`btn ${loading ? 'btn-secondary' : 'btn-primary'} shadow-sm`}
      >
        {loading ? (
          <>
            <span className="spinner-border spinner-border-sm me-2"></span>
            Процесс генерации...
          </>
        ) : 'Сгенерировать'}
      </button>

      <button 
        onClick={handleAlgorithms}
        disabled={sortedAlgorithms.length === 0}
        className="btn btn-outline-primary shadow-sm"
      >
        Скачать
      </button>
    </div>
  </div>

  <div className="blocks-container">
    {sortedAlgorithms.map((block) => (
      <div key={block.blockTitle} className="card shadow-sm">
        <div className="card-header bg-dark text-white">
          <h4 className="m-0">Блок {block.blockTitle}</h4>
        </div>
        <div className="card-body">
          <div 
            className="grid-algs" 
            style={{ 
              gridTemplateColumns: `repeat(${blockW}, 1fr)` 
            }}
          >
            {block.cubes.map((item, idx) => (
              <div key={idx} className="cube-item">
                <span className="cube-pos">{item.cubePos}</span>
                <div className="my-2">
                  <RubikFace pattern={item.pattern} />
                </div>
                <p className="algo-text">{item.algorithm}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    ))}
  </div>
</div>
);
}


export default MosaicProcessor;