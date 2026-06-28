import { SizeSettings, InterpolationSettings, CorrectionsSettings, PixelizationSettings } from '../utils/controlImage';
import { ToolsSwitcher, PaletteSwitch, GridCheck, SettingsButtons } from '../utils/intaractiveUpdate';
import { ExportWLC, SavePdf, SavePNG } from '../utils/export';

function NextButton({ step, setStep }) {
    switch (step) {
        case 3:
            return (
                <>
                    <button className="btn-next" onClick={() => setStep(4)}>Настройка изображения →</button>
                </>
            )
        case 4:
            return (
                <>
                    <button className="btn-next" onClick={() => setStep(5)}>В редактор →</button>
                </>
            )
        case 5:
            return (
                <>
                    <button className="btn-next" onClick={() => setStep(6)}>Экспорт →</button>
                </>
            )


        default:
            return (<></>)
    }

}

const Sidebar = ({
    step, pixelData, config, setConfig, setStep,
    isPanDisabled, setIsPanDisabled,
    selectedColor, setSelectedColor,
    onDownload, completedCrop,
    thresholds, setThresholds,
    pdfConfig, setPdfConfig,
    onDownloadPDF, onUndo, canUndo,
    onRedo, canRedo, brushSize, setBrushSize, onSaveProject
}) => {


    const handleDimensionChange = (field, value) => {
        const val = parseInt(value) || 1;
        let newConfig = { ...config, [field]: val };
        if (config.lockAspect && completedCrop) {
            const aspect = completedCrop.width / completedCrop.height;
            if (field === 'cubesW') newConfig.cubesH = Math.round(val / aspect) || 1;
            else newConfig.cubesW = Math.round(val * aspect) || 1;
        }
        setConfig(newConfig);
    };

    const handleThresholdChange = (index, value) => {
        const newThresh = [...thresholds];
        newThresh[index] = Number(value);
        setThresholds(newThresh);
    };

    if (step < 3) return null;

    return (
        <>
        <div className="controls-panel">
            <div>
            {step === 3 && (
                <>
                    <div className="group">
                        <SizeSettings
                            config={config}
                            setConfig={setConfig}
                            handleDimensionChange={handleDimensionChange}
                        />
                    </div>
                    <div className="group">
                        <InterpolationSettings
                            config={config}
                            setConfig={setConfig}
                            handleDimensionChange={handleDimensionChange}
                        />

                    </div>
                </>
            )}

            {step === 4 && (
                <>
                    <div className="group">
                        <CorrectionsSettings
                            config={config}
                            setConfig={setConfig}

                        />
                    </div>

                    <div className="group">
                        <PixelizationSettings
                            config={config}
                            setConfig={setConfig}
                            handleThresholdChange={handleThresholdChange}
                            thresholds={thresholds}
                        />

                    </div>
                </>
            )}

            {step == 5 && (
                <>
                    <div className='group'>
                        <ToolsSwitcher
                            isPanDisabled={isPanDisabled}
                            setIsPanDisabled={setIsPanDisabled}
                        />
                    </div>
                    <div className="group">
                        <PaletteSwitch
                            selectedColor={selectedColor}
                            setSelectedColor={setSelectedColor}
                        />
                    </div>
                    <div className="group">
                        <SettingsButtons
                            setBrushSize={setBrushSize}
                            brushSize={brushSize}
                            onRedo={onRedo}
                            onUndo={onUndo}
                            canRedo={canRedo}
                            canUndo={canUndo}
                        />
                    </div>
                    <div className="group">
                        <GridCheck
                            config={config}
                            setConfig={setConfig}
                        />

                    </div>
                </>
            )
            }

            {step == 6 && (
                <>
                    <div className="group">
                        <SavePdf
                            pdfConfig={pdfConfig}
                            setPdfConfig={setPdfConfig}
                            onDownloadPDF={onDownloadPDF}
                        />
                    </div>

                    <div className='group'>
                        <SavePNG
                            onDownload={onDownload}
                        />
                    </div>
                    <div className='group'>
                        <ExportWLC
                            onSaveProject={onSaveProject}
                        />
                    </div>

                </>
            )
            }
            </div>
            <div>
            <NextButton step={step} setStep={setStep} />
            </div>
            
        </div>
        <div className="status-bar">
        Б9122-09.03.04 Ослонов К.С.
      </div>
        </>
    );
};

export default Sidebar;