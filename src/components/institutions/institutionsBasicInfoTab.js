import React from 'react';
import { useAuth } from '../../context/AuthContext';

const BasicInfoTab = ({ 
  formData = {}, 
  handleChange = () => {},
  errors = {},
  typeOptions = [],
  previewImage,
  imageSourceType,
  setImageSourceType,
  handleSwitchToUrl,
  selectedGalleryImage
}) => {
  const { isAdmin, isModerator } = useAuth();
  return (
    <div className="max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
      <div className="space-y-4 bg-gray-50 rounded-lg p-4">
        {/* Basic institution information - 3 columns compact layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Nume complet *
            </label>
            <input
              name="name"
              value={formData.name || ''}
              onChange={handleChange}
              className="w-full py-1.5 pl-2 pr-2 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
              placeholder="ex: Teatrul Național..."
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600">{errors.name}</p>
            )}
          </div>
          
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Nume în engleză
            </label>
            <input
              name="name_en"
              value={formData.name_en || ''}
              onChange={handleChange}
              className="w-full py-1.5 pl-2 pr-2 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
              placeholder="ex: National Theatre"
            />
            {errors.name_en && (
              <p className="mt-1 text-xs text-red-600">{errors.name_en}</p>
            )}
          </div>
          
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Nume scurt
            </label>
            <input
              name="short_name"
              value={formData.short_name || ''}
              onChange={handleChange}
              className="w-full py-1.5 pl-2 pr-2 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
              placeholder="ex: TNB"
            />
            {errors.short_name && (
              <p className="mt-1 text-xs text-red-600">{errors.short_name}</p>
            )}
          </div>
        </div>

        {/* Type selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Tip instituție *
            </label>
            <select
              name="type"
              value={formData.type || ''}
              onChange={handleChange}
              className="w-full py-1.5 pl-2 pr-2 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
            >
              <option value="">Selectează tipul...</option>
              {typeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.type && (
              <p className="mt-1 text-xs text-red-600">{errors.type}</p>
            )}
          </div>
          
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Anul înființării
            </label>
            <input
              name="founded_year"
              type="number"
              value={formData.founded_year || ''}
              onChange={handleChange}
              className="w-full py-1.5 pl-2 pr-2 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
              placeholder="ex: 1950"
              min="1800"
              max={new Date().getFullYear()}
            />
            {errors.founded_year && (
              <p className="mt-1 text-xs text-red-600">{errors.founded_year}</p>
            )}
          </div>
        </div>      {/* Images section with gallery support */}
        <div className="bg-white p-3 rounded-lg border border-gray-200">
          <h4 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
            <i className="fas fa-image text-gray-500"></i>
            Imagine de profil
          </h4>
          
          {/* Image source type selector */}
          {(isAdmin() || isModerator()) && (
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
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    URL imagine de profil
                  </label>
                  <input
                    type="url"
                    name="image_url"
                    value={formData.image_url || ''}
                    onChange={handleChange}
                    placeholder="https://example.com/image.jpg"
                    className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                  />
                  {errors.image_url && (
                    <p className="mt-1 text-xs text-red-600">{errors.image_url}</p>
                  )}
                </div>
              )}
              
              {/* Gallery selection mode */}
              {imageSourceType === 'gallery' && (isAdmin() || isModerator()) && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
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
                      Mergi la tab-ul "Galerie" pentru a selecta o imagine
                    </div>
                  )}
                </div>
              )}
              
              {/* Gallery mode for non-moderators */}
              {imageSourceType === 'gallery' && !(isAdmin() || isModerator()) && (
                <div className="text-xs text-gray-500 p-2 border border-dashed border-gray-300 rounded-md text-center">
                  Funcționalitatea galeriei este disponibilă doar pentru moderatori
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BasicInfoTab;
