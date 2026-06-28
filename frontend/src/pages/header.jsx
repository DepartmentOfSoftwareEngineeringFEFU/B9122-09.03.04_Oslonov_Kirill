export function Header({ step, onStepChange, croppedImg, pixelData }) {
  
  const canEdit = croppedImg || (pixelData && pixelData.data && pixelData.data.length > 0);
  
  const canConfigure = !!croppedImg;

  return (
    <header className="app-header mx-0">
      <div className="logo">
        <b>Whole Lotta Cube</b>
      </div>
      <div className="nav">
        
        <button 
          className={step === 1 ? 'active' : ''} 
          onClick={() => onStepChange(1)}
        >
          1. Загрузка
        </button>
        
        <button 
          className={step === 3 ? 'active' : ''} 
          disabled={!canConfigure} 
          onClick={() => onStepChange(3)}
        >
          2. Настройка размера
        </button>
        
        <button 
          className={step === 4 ? 'active' : ''} 
          disabled={!canConfigure} 
          onClick={() => onStepChange(4)}
        >
          3. Настройка изображения
        </button>

        <button 
          className={step === 5 ? 'active' : ''} 
          disabled={!canEdit} 
          onClick={() => onStepChange(5)}
        >
          4. Редактирование
        </button>

        <button 
          className={step === 6 ? 'active' : ''} 
          disabled={!canEdit} 
          onClick={() => onStepChange(6)}
        >
          5. Экспорт
        </button>

        <button 
          className={step === 7 ? 'active' : ''} 
          disabled={!canEdit} 
          onClick={() => onStepChange(7)}
        >
          6. Генерация алгоритмов узоров
        </button>
      </div>
    </header>
  );
}