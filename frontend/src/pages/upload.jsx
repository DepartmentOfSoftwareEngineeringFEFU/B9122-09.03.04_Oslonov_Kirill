import { useCallback } from "react";
import { useDropzone } from "react-dropzone";

function ImageDropzone({ onImageUpload, onProjectLoad }) {
  
  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const isProject = file.name.endsWith('.wlc') || file.name.endsWith('.json');

    if (isProject) {
      if (onProjectLoad) {
        onProjectLoad(file);
      }
    } else {
      onImageUpload(file);
    }
  }, [onImageUpload, onProjectLoad]);

  const {
    getRootProps,
    getInputProps,
    isDragActive
  } = useDropzone({
    onDrop,
    accept: {
      "image/*": [], 
      "application/json": [".json", ".wlc"]
    },
    multiple: false
  });

  return (
    <div
      className="m-2 d-flex align-items-center justify-content-center"
      {...getRootProps()}
      style={{
        border: "2px dashed #999",
        borderRadius: "12px",
        padding: "40px",
        height: "800px", 
        textAlign: "center",
        cursor: "pointer",
        justifyContent: "center", 
        flexDirection: "column", 
        background: isDragActive ? "#f0f0f0" : "#fff",
        transition: "background 0.2s ease"
      }}
    >
      <input {...getInputProps()} />

      {isDragActive ? (
        <p className="fs-4">Отпускай файл сюда 👇</p>
      ) : (
        <div>
          <p className="fs-5 mb-2">Перетащи изображение или файл проекта <b>.wlc</b></p>
          <small className="text-muted">или кликни для выбора</small>
        </div>
      )}
    </div>
  );
}

export default ImageDropzone;