
function SavePNG({onDownload}){
    return (
        <>
            <button className="btn-save" onClick={onDownload}>Скачать PNG</button>
        </>
    )
}


function SavePdf({ pdfConfig, setPdfConfig, onDownloadPDF }) {
    return (
        <>
            <h3>Экспорт в PDF</h3>
            <div className="pdf-settings">
                <label>Блок Ш (кубы):
                    <input type="number" value={pdfConfig.blockW}
                        onChange={e => setPdfConfig({ ...pdfConfig, blockW: +e.target.value })} />
                </label>
                <label>Блок В (кубы):
                    <input type="number" value={pdfConfig.blockH}
                        onChange={e => setPdfConfig({ ...pdfConfig, blockH: +e.target.value })} />
                </label>
            </div>
            <button className="btn-pdf" onClick={onDownloadPDF}><b>Скачать PDF-инструкцию</b></button>
        </>
    )
}

function ExportWLC ({onSaveProject}) {
    return (
        <>
            <h6>Управление проектом</h6>
  <button className="btn btn-outline-primary w-100 mb-2" onClick={onSaveProject}>
    💾 Сохранить проект (.wlc)
  </button>
  <small className="text-muted">
    Сохраняет все настройки, цвета и ручные правки для дальнейшей работы.
  </small>
        </>
    )
}

export { SavePdf, SavePNG, ExportWLC }