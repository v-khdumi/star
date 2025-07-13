import React from 'react';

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
  return (
    <div className="space-y-4 bg-gray-50 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-900">Galerie imagini</h3>
        <label className="cursor-pointer">
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => handleGalleryImageUpload(e.target.files)}
            className="hidden"
            disabled={uploadingToGallery}
          />
          <span className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-xs font-medium text-gray-700 bg-white hover:bg-gray-50">
            <i className="fas fa-upload mr-1"></i>
            Încarcă imagini
          </span>
        </label>
      </div>

      {uploadingToGallery && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            <span className="text-sm text-blue-700">Se încarcă imaginile...</span>
          </div>
          <div className="mt-2 w-full bg-blue-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${galleryUploadProgress}%` }}
            ></div>
          </div>
        </div>
      )}

      {imageGallery.length > 0 ? (
        <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
          {imageGallery.map((image) => (
            <div
              key={image.id}
              className={`relative group cursor-pointer rounded-lg overflow-hidden border-2 transition-all ${
                selectedGalleryImage?.id === image.id
                  ? 'border-blue-500 shadow-md'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <img
                src={image.url}
                alt={image.name || 'Gallery image'}
                className="w-full h-24 object-cover"
                onClick={() => handleSelectFromGallery(image)}
              />
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center">
                <div className="hidden group-hover:flex gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectFromGallery(image);
                    }}
                    className="p-1.5 bg-white rounded-full text-gray-700 hover:bg-gray-100"
                    title="Selectează ca fotografie de profil"
                  >
                    <i className="fas fa-check text-xs"></i>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFromGallery(image.id);
                    }}
                    className="p-1.5 bg-white rounded-full text-red-600 hover:bg-red-50"
                    title="Șterge imaginea"
                  >
                    <i className="fas fa-trash text-xs"></i>
                  </button>
                </div>
              </div>
              {selectedGalleryImage?.id === image.id && (
                <div className="absolute top-1 right-1 bg-blue-500 text-white rounded-full w-5 h-5 flex items-center justify-center">
                  <i className="fas fa-star text-xs"></i>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-400">
          <i className="fas fa-images text-3xl mb-2"></i>
          <p className="text-sm">Nu există imagini în galerie</p>
        </div>
      )}

      {errors.gallery && (
        <div className="text-red-600 text-sm mt-2">{errors.gallery}</div>
      )}
    </div>
  );
};

export default GalleryTab;
