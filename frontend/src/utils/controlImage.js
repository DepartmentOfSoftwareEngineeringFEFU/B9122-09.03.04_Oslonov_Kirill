import { RUBIK_PALETTE } from "./constants"


function SizeSettings({config, setConfig, handleDimensionChange}){
    return (
        <>
        <h3>Размеры (NxM)</h3>
          <div className="dimensions-row">
            <label>Ширина:
              <input className="form-control" type="number" min="1" value={config.cubesW} onChange={e => handleDimensionChange('cubesW', e.target.value)} />
            </label>
            <button className={`btn-lock ${config.lockAspect ? 'locked' : ''}`} onClick={() => setConfig({ ...config, lockAspect: !config.lockAspect })} title="Зафиксировать пропорции">
              {config.lockAspect ? '🔒' : '🔓'}
            </button>
            <label>Высота:
              <input className="form-control" type="number" min="1" value={config.cubesH} onChange={e => handleDimensionChange('cubesH', e.target.value)} />
            </label>
          </div>
        </>
    )
}

function InterpolationSettings({config, setConfig}){
  return (
    <>
    <label>Интерполяция:
            <select className="form-select" value={config.resizeMethod} onChange={e => setConfig({ ...config, resizeMethod: e.target.value })}>
              <option value="nearest">Ближайший сосед</option>
              <option value="bilinear">Билинейная</option>
              <option value="bicubic">Бикубическая</option>
            </select>
          </label>
    </>
  )
}

function CorrectionsSettings({config, setConfig}){
  return (
    <>
      <h3>Коррекция</h3>
          <label>Метод яркости:
            <select className="form-select" value={config.brightMethod} onChange={e => setConfig({ ...config, brightMethod: e.target.value })}>
              <option value="linear">Линейная</option>
              <option value="gamma">Гамма-коррекция</option>
            </select>
          </label>

          {config.brightMethod === 'linear' ? (
            <label>Уровень: {config.brightness} <input type="range" min="-100" max="100" value={config.brightness} onChange={e => setConfig({ ...config, brightness: +e.target.value })} /></label>
          ) : (
            <label>Гамма: {config.gamma} <input type="range" min="0.1" max="3.0" step="0.1" value={config.gamma} onChange={e => setConfig({ ...config, gamma: +e.target.value })} /></label>
          )}

          <label>Контраст: {config.contrast} <input type="range" min="-100" max="100" value={config.contrast} onChange={e => setConfig({ ...config, contrast: +e.target.value })} /></label>

          <label>Метод резкости:
            <select className="form-select" value={config.sharpenMethod} onChange={e => setConfig({ ...config, sharpenMethod: e.target.value })}>
              <option value="unsharp">Нечеткое маскирование</option>
              <option value="laplace">Оператор Лапласа</option>
            </select>
          </label>
          <label>Сила: {config.sharpen} <input type="range" min="0" max="10" step="1" value={config.sharpen} onChange={e => setConfig({ ...config, sharpen: +e.target.value })} /></label>
    </>
  )
}

function PixelizationSettings({config, setConfig, handleThresholdChange, thresholds}){
  return (
    <>
    <h3>Пикселизация</h3>
              <select className="form-select" value={config.ditherMethod} onChange={e => setConfig({ ...config, ditherMethod: e.target.value })}>
                <option value="gradient">Метод градиента</option>
                <option value="ordered">Упорядоченный дизеринг</option>
                <option value="errorDiffusion">Диффузия ошибки</option>
              </select>
    
              {config.ditherMethod === 'gradient' && (
                <div className="thresholds-container">
                   <label className="sub-label">Границы переходов:</label>
                   {thresholds.map((t, i) => (
                       <div key={i} className="thresh-control">
                           <small>{RUBIK_PALETTE[i].name} ➔ {RUBIK_PALETTE[i+1].name}</small>
                           <input 
                             type="range" 
                             min="0" 
                             max="255" 
                             value={t} 
                             onChange={(e) => handleThresholdChange(i, e.target.value)} 
                           />
                           <span>{t}</span>
                       </div>
                   ))}
                </div>
              )}
    
              {config.ditherMethod !== 'gradient' && (
                <label>Коэффициент: {config.ditherAmount} <input type="range" min="0" max="2" step="0.1" value={config.ditherAmount} onChange={e => setConfig({ ...config, ditherAmount: +e.target.value })} /></label>
              )}
    </>
  )
}

export {SizeSettings, InterpolationSettings, CorrectionsSettings, PixelizationSettings}