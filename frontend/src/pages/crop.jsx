

function Crop(){
    return(
        <>
        {/* Main */}
      <div className="container-fluid mt-4">
        <div className="row gx-5">
          {/* Image area */}
          <div className="col-lg-10">
            <div className="workspace">
              <div className="image-wrapper">
                <img src="/portrait.png" alt="Изображение" />
                <div className="selection" />
              </div>
            </div>
          </div>

          {/* Control panel */}
          <div className="col-lg-2 bg-primary">
            <div className="control-panel">
              <div className="control-group">
                <strong>Размер пикселизированного изображения</strong>
                <div class="container justify-content-between">
                <div className="d-flex align-items-center justify-content-between mt-2">
                  <button className="btn btn-outline-secondary btn-icon ">
                    −
                  </button>
                  <span>35</span>
                  <button className="btn btn-outline-secondary btn-icon">
                    +
                  </button>

                  <span className="mx-2">×</span>

                  <button className="btn btn-outline-secondary btn-icon">
                    −
                  </button>
                  <span>35</span>
                  <button className="btn btn-outline-secondary btn-icon">
                    +
                  </button>
                </div>
              </div>

              <div className="control-group">
                <strong>Повернуть</strong>
                <div className="d-flex align-items-center justify-content-between mt-2">
                  <button className="btn btn-outline-secondary btn-icon">
                    −
                  </button>
                  <span>35°</span>
                  <button className="btn btn-outline-secondary btn-icon">
                    +
                  </button>
                </div>
              </div>
              </div>
              <div className="d-grid gap-2 mt-4">
                <button className="btn btn-outline-primary">
                  Выбрать другой файл
                </button>
                <button className="btn btn-primary">
                  Перейти к пикселизации
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
        
        </>
    )
}

export default Crop