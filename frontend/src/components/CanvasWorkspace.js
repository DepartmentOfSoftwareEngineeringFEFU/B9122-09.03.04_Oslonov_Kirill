import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";

const CanvasWorkspace = ({ 
  canvasRef, 
  config, 
  isDrawing, 
  isPanDisabled, 
  setIsDrawing, 
  handleDraw, 
  handleMouseUp 
}) => {
  
  return (
    <section className="canvas-container">
      <TransformWrapper 
        initialScale={5} 
        minScale={0.5} 
        maxScale={50} 
        disabled={isDrawing && isPanDisabled}
      >
        <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }}>
          <div style={{ position: 'relative' }}>
            <canvas
              ref={canvasRef}
              className="pixel-canvas"
              style={{ 
                display: 'block', 
                cursor: isPanDisabled ? 'crosshair' : 'grab' 
              }} 
              onMouseDown={(e) => { 
                if (isPanDisabled) { 
                  setIsDrawing(true); 
                  handleDraw(e, true); 
                } 
              }}
              onMouseMove={handleDraw}
              onMouseUp={handleMouseUp}
            />
          </div>
        </TransformComponent>
      </TransformWrapper>
      
      <div className="status-bar px-3">
        Размер: {config.cubesW} x {config.cubesH} = {config.cubesW * config.cubesH} кубов ({config.cubesW * 3} x {config.cubesH * 3} = {config.cubesW * config.cubesH * 9} стикеров)
      </div>
    </section>
  );
};

export default CanvasWorkspace;