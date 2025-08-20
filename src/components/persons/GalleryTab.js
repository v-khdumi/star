import React from 'react';
import { useAuth } from '../../context/AuthContext';

const GalleryTab = ({
  imageGallery,
  selectedGalleryImage,
  uploadingToGallery,
  galleryUploadProgress,
  handleGalleryImageUpload,
  handleSelectFromGallery,
  handleDeleteFromGallery,
  handleSwitchToUrl,
  errors,
  // Image profile props
  formData,
  handleChange,
  previewImage,
  imageSourceType,
  setImageSourceType,
  textSizeOverride,
  labelSizeOverride
}) => {
  const { isAdmin, isEditor } = useAuth();

  return (
    <div className="space-y-4 bg-gray-50 rounded-lg p-0" style={{overflow: 'visible', maxHeight: 'none'}}>
      
      {/* Profile Image Section - moved from BasicInfoTab */}
      <div className="bg-white p-3 rounded-lg border border-gray-200">
        <h4 className={`font-medium text-gray-700 mb-2 flex items-center gap-1 ${labelSizeOverride || 'text-xs'}`}>
          <i className="fas fa-image text-gray-500"></i>
          Imagine de profil
        </h4>
          
        {/* Image source type selector */}
        {(isAdmin() || isEditor()) && (
          <div className="flex gap-2 mb-3">
            <button
              type="button"
              onClick={() => {
                setImageSourceType('url');
                handleSwitchToUrl();
              }}
              className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                imageSourceType === 'url' 
                  ? 'bg-blue-100 border-blue-300 text-blue-700' 
                  : 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <i className="fas fa-link text-xs mr-1"></i>
              URL
            </button>
            <button
              type="button"
              onClick={() => setImageSourceType('gallery')}
              className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                imageSourceType === 'gallery' 
                  ? 'bg-blue-100 border-blue-300 text-blue-700' 
                  : 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-gray-100'
              }`}
            >
              <i className="fas fa-images text-xs mr-1"></i>
              Galerie
            </button>
          </div>
        )}
        
        <div className="flex gap-3 items-start">
          {/* Image preview */}
          <div className="relative w-20 h-20 rounded-md overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0">
            <img
              src={previewImage}
              alt="Profil"
              className={`w-full h-full object-cover transition-opacity duration-200 ${
                previewImage === '/images/profile-placeholder.jpg' ? 'opacity-50' : 'opacity-100'
              }`}
            />
            {selectedGalleryImage && (
              <div className="absolute top-1 right-1 bg-blue-500 text-white rounded-full w-4 h-4 flex items-center justify-center">
                <i className="fas fa-images text-xs"></i>
              </div>
            )}
          </div>
          
          <div className="flex-1">
            {/* URL input mode */}
            {imageSourceType === 'url' && (
              <div>
                <label className={`block font-medium text-gray-700 mb-1 ${labelSizeOverride || 'text-xs'}`}>
                  URL imagine de profil
                </label>
                <input
                  type="url"                  name="image_url"
                  value={formData.image_url}
                  onChange={handleChange}
                  placeholder="https://example.com/image.jpg"
                  className={`w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 ${textSizeOverride || 'text-xs'}`}
                />
              </div>
            )}
              
            {/* Gallery selection mode */}
            {imageSourceType === 'gallery' && (isAdmin() || isEditor()) && (
              <div>
                <label className={`block font-medium text-gray-700 mb-1 ${labelSizeOverride || 'text-xs'}`}>
                  Selectează din galerie
                </label>
                {selectedGalleryImage ? (
                  <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-md">
                    <i className="fas fa-check-circle text-green-600 text-xs"></i>
                    <span className="text-xs text-green-700 flex-1">
                      Imagine selectată din galerie
                    </span>
                    <button
                      type="button"
                      onClick={handleSwitchToUrl}
                      className="text-xs text-green-600 hover:text-green-800"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-gray-500 p-2 border border-dashed border-gray-300 rounded-md text-center">
                    Selectează o imagine din galeria de mai jos
                  </div>
                )}
              </div>
            )}
              
            {/* Gallery mode for non-editors */}
            {imageSourceType === 'gallery' && !(isAdmin() || isEditor()) && (
              <div className="text-xs text-gray-500 p-2 border border-dashed border-gray-300 rounded-md text-center">
                Funcționalitatea galeriei este disponibilă doar pentru editori
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Gallery Management Section */}
      {isAdmin() || isEditor() ? (
        <>
          {/* Upload section */}
          <div className="bg-white p-4 rounded-lg border border-gray-200">
            <h4 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
              <i className="fas fa-cloud-upload-alt text-gray-500"></i>
              Încarcă imagini noi
            </h4>
            
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-400 transition-colors">
              <input
                type="file"
                id="gallery-upload"
                multiple
                accept="image/*"
                onChange={(e) => handleGalleryImageUpload(e.target.files)}
                className="hidden"
                disabled={uploadingToGallery}
              />
              <label
                htmlFor="gallery-upload"
                className={`cursor-pointer flex flex-col items-center gap-2 ${
                  uploadingToGallery ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                <i className="fas fa-images text-2xl text-gray-400"></i>
                <div className="text-xs text-gray-600">
                  <p className="font-medium">
                    {uploadingToGallery ? 'Se încarcă...' : 'Faceți clic pentru a selecta imagini'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Acceptă: JPG, PNG, GIF • Maxim 5MB per imagine • Multiple imagini
                  </p>
                </div>
              </label>
              
              {uploadingToGallery && (
                <div className="mt-3">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${galleryUploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">{galleryUploadProgress}% încărcat</p>
                </div>
              )}
            </div>
            
            {errors.galleryUpload && (
              <div className="mt-2 text-red-600 text-xs flex items-center gap-1">
                <i className="fas fa-exclamation-circle"></i>
                <span>{errors.galleryUpload}</span>
              </div>
            )}
          </div>

          {/* Gallery grid */}
          <div className="bg-white p-4 rounded-lg border border-gray-200">                    
            <h4 className="text-xs font-medium text-gray-700 mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <i className="fas fa-th text-gray-500"></i>
                Galeria imaginilor ({imageGallery.length})
              </span>
              <div className="flex items-center gap-2">
                {selectedGalleryImage && (
                  <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                    <i className="fas fa-check-circle text-xs mr-1"></i>
                    Imagine de profil selectată
                  </span>
                )}
                {selectedGalleryImage && (
                  <button
                    type="button"
                    onClick={handleSwitchToUrl}
                    className="text-xs text-gray-600 hover:text-gray-800 underline"
                    title="Reveniți la URL manual"
                  >
                    Folosește URL manual
                  </button>
                )}
              </div>
            </h4>
            
            {imageGallery.length > 0 ? (
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">                        
                {imageGallery.map((image) => (
                  <div
                    key={image.id}
                    className={`relative group aspect-square rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer ${
                      selectedGalleryImage?.id === image.id
                        ? 'border-blue-500 shadow-lg'
                        : 'border-gray-200 hover:border-blue-300'
                    }`}
                    onClick={() => handleSelectFromGallery(image)}
                    title={`${selectedGalleryImage?.id === image.id ? 'Imagine de profil activă' : 'Faceți clic pentru a selecta ca imagine de profil'} - ${image.filename}`}
                  >
                    <img
                      src={image.url}
                      alt="Gallery"
                      className="w-full h-full object-cover"
                    />
                    
                    {/* Selection indicator */}
                    {selectedGalleryImage?.id === image.id && (
                      <div className="absolute inset-0 bg-blue-500 bg-opacity-20 flex items-center justify-center">
                        <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center">
                          <i className="fas fa-check text-xs"></i>
                        </div>
                      </div>
                    )}
                    
                    {/* Hover overlay with actions */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectFromGallery(image);
                        }}
                        className="bg-blue-500 text-white p-1.5 rounded-full hover:bg-blue-600 transition-colors"
                        title="Selectează ca imagine de profil"
                      >
                        <i className="fas fa-check text-xs"></i>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm('Ștergeți această imagine din galerie?')) {
                            handleDeleteFromGallery(image.id);
                          }
                        }}                        className="bg-red-500 text-white px-2 py-1 rounded-full hover:bg-red-600 transition-colors flex items-center text-xs"
                        title="Șterge din galerie"
                      >
                        <i className="fas fa-trash text-xs mr-1"></i>
                        Șterge
                      </button>
                    </div>
                    
                    {/* Image info overlay */}
                    <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="truncate" title={image.filename}>
                        {image.filename}
                      </p>
                      {image.size && (
                        <p className="text-xs opacity-75">
                          {(image.size / 1024).toFixed(1)} KB
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <i className="fas fa-images text-3xl text-gray-300 mb-2"></i>
                <p className="text-xs">Nu există imagini în galerie</p>
                <p className="text-xs text-gray-400 mt-1">
                  Încărcați prima imagine folosind zona de mai sus
                </p>
              </div>
            )}
            
            {errors.galleryDelete && (
              <div className="mt-3 text-red-600 text-xs flex items-center gap-1">
                <i className="fas fa-exclamation-circle"></i>
                <span>{errors.galleryDelete}</span>
              </div>
            )}
          </div>                  
          
          {/* Gallery instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <h4 className="text-xs font-medium text-blue-800 mb-2 flex items-center gap-1">
              <i className="fas fa-info-circle text-blue-600"></i>
              Cum să folosești galeria
            </h4>                    
            <ul className="text-xs text-blue-700 space-y-1">
              <li className="flex items-start gap-1">
                <span className="text-blue-500 mt-0.5">•</span>
                <span>Încărcați multiple imagini deodată pentru a crea o galerie</span>
              </li>
              <li className="flex items-start gap-1">
                <span className="text-blue-500 mt-0.5">•</span>
                <span><strong>Faceți clic pe oricare imagine</strong> pentru a o selecta ca imagine de profil</span>
              </li>
              <li className="flex items-start gap-1">
                <span className="text-blue-500 mt-0.5">•</span>
                <span>Prima imagine încărcată este setată automat, dar <strong>puteți schimba oricând</strong></span>
              </li>
              <li className="flex items-start gap-1">
                <span className="text-blue-500 mt-0.5">•</span>
                <span>Imaginea selectată (cu bifa albastră) va fi folosită ca imagine de profil</span>
              </li>
              <li className="flex items-start gap-1">
                <span className="text-blue-500 mt-0.5">•</span>
                <span>Treceți cursorul peste imagini pentru a vedea opțiunile de ștergere</span>
              </li>
              <li className="flex items-start gap-1">
                <span className="text-blue-500 mt-0.5">•</span>
                <span>Alternativ, puteți introduce manual URL-ul unei imagini externe</span>
              </li>
            </ul>
          </div>
        </>
      ) : (
        <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
          <i className="fas fa-lock text-3xl text-gray-300 mb-3"></i>
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            Acces restricționat
          </h4>
          <p className="text-xs text-gray-500">
            Funcționalitatea galeriei de imagini este disponibilă doar pentru editori sau admini.
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Pentru a obține acces, contactați un administrator.
          </p>
        </div>
      )}
    </div>
  );
};

export default GalleryTab;
