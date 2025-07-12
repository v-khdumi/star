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
  errors
}) => {
  const { isAdmin, isModerator } = useAuth();

  if (!isAdmin() && !isModerator()) {
    return (
      <div className="space-y-4 bg-gray-50 rounded-lg p-0" style={{overflow: 'visible', maxHeight: 'none'}}>
        <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
          <i className="fas fa-lock text-3xl text-gray-300 mb-3"></i>
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            Acces restricționat
          </h4>
          <p className="text-xs text-gray-500">
            Funcționalitatea galeriei de imagini este disponibilă doar pentru moderatori sau admini.
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Pentru a obține acces, contactați un administrator.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 bg-gray-50 rounded-lg p-0" style={{overflow: 'visible', maxHeight: 'none'}}>
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-medium text-gray-700 flex items-center gap-1">
          <i className="fas fa-images text-gray-500"></i>
          Galeria de imagini
        </h3>
      </div>
      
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
          {selectedGalleryImage && (
            <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
              <i className="fas fa-check-circle text-xs mr-1"></i>
              Imagine de profil selectată
            </span>
          )}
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
                    }}
                    className="bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors"
                    title="Șterge din galerie"
                  >
                    <i className="fas fa-trash text-xs"></i>
                  </button>
                </div>
                
                {/* Image info overlay */}
                <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="truncate" title={image.filename || image.name}>
                    {image.filename || image.name}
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
            <span>Faceți clic pe o imagine pentru a o selecta ca imagine de profil</span>
          </li>
          <li className="flex items-start gap-1">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>Treceți cursorul peste imagini pentru a vedea opțiunile de ștergere</span>
          </li>
          <li className="flex items-start gap-1">
            <span className="text-blue-500 mt-0.5">•</span>
            <span>Imaginea selectată va fi folosită ca imagine de profil în locul URL-ului</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default GalleryTab;
