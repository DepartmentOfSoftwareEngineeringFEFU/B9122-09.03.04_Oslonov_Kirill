
import { RUBIK_PALETTE } from "./constants"

function ToolsSwitcher({isPanDisabled, setIsPanDisabled}){
    return (
        <>
        <h3>Инструменты</h3>
          <div className="tool-switcher">
            <button className={!isPanDisabled ? 'active' : ''} onClick={() => setIsPanDisabled(false)}>🖐 Панорама</button>
            <button className={isPanDisabled ? 'active' : ''} onClick={() => setIsPanDisabled(true)}>🖌 Кисть</button>
          </div>
        </>
    )
}

function PaletteSwitch({selectedColor, setSelectedColor}){
    return (
        <>
        <div className="palette">
                    {RUBIK_PALETTE.map(c => (
                      <div key={c.name} className={`swatch ${selectedColor.name === c.name ? 'selected' : ''}`}
                        style={{ backgroundColor: c.hex }} onClick={() => setSelectedColor(c)} />
                    ))}
                  </div>
        </>
    )
}

function GridCheck({config, setConfig}){
    return (
        <>
        <div className="checkbox-group">
            <label><input type="checkbox" checked={config.showGrid} onChange={e => setConfig({ ...config, showGrid: e.target.checked })} /> Сетка блоков (3x3)</label>
            <label><input type="checkbox" checked={config.showPixelGrid} onChange={e => setConfig({ ...config, showPixelGrid: e.target.checked })} /> Сетка пикселей (1x1)</label>
          </div>
        </>
    )

}


function SettingsButtons({onUndo, canUndo, onRedo, canRedo, brushSize, setBrushSize}){
    return(
<>
<div className="tools-section p-3">
  <h5>Инструменты</h5>
  
  {/* Undo / Redo */}
  <div className="btn-group mb-3 w-100">
    <button className="btn btn-secondary" onClick={onUndo} disabled={!canUndo}>
       ↩ Назад
    </button>
    <button className="btn btn-secondary" onClick={onRedo} disabled={!canRedo}>
       Вперед ↪
    </button>
  </div>

  {/* Размер кисти */}
  <div className="brush-size-control mb-3">
    <label className="form-label">Размер кисти: {brushSize}px</label>
    <input 
      type="range" 
      className="form-range"
      min="1" 
      max="30" 
      step="1"
      value={brushSize}
      onChange={(e) => setBrushSize(parseInt(e.target.value))}
    />
  </div>
</div>

</>

    )
}

export {ToolsSwitcher, PaletteSwitch, GridCheck, SettingsButtons}