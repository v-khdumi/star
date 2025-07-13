import React from 'react';
import FormInput from '../form/FormInput';
import { useAuth } from '../../context/AuthContext';

const WorkBasicInfoTab = ({ 
  formData = {}, 
  handleChange = () => {}, 
  errors = {}, 
  categoryOptions = [],
  genreOptions = [],
  languageOptions = [],
  authors = [],
  setAuthors = () => {},
  newAuthor = '',
  setNewAuthor = () => {},
  handleAddAuthor = () => {},
  handleRemoveAuthor = () => {},
  previewImage = '/images/profile-placeholder.jpg',
  imageSourceType = 'url',
  setImageSourceType = () => {},
  selectedGalleryImage = null,
  setFormData = () => {},
  handleSwitchToUrl = () => {}
}) => {
  const { isAdmin, isModerator } = useAuth();
  
  return (    <div className="space-y-4 bg-gray-50 rounded-lg p-4">
      {/* Title section - 3 columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-2">
        <FormInput
          label="Titlu în română"
          name="name_ro"
          value={formData.name_ro}
          onChange={handleChange}
          required={true}
          error={errors.name_ro}
          compact={true}
        />
        
        <FormInput
          label="Titlu original"
          name="name_original"
          value={formData.name_original}
          onChange={handleChange}
          error={errors.name_original}
          compact={true}
        />
        
        <FormInput
          label="Subtitlu"
          name="subtitle"
          value={formData.subtitle}
          onChange={handleChange}
          error={errors.subtitle}
          compact={true}
        />
      </div>

      {/* Basic info - 4 columns */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 md:gap-2">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Categorie *
          </label>
          <select
            name="category_id"
            value={formData.category_id}
            onChange={handleChange}
            className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
          >
            {categoryOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          {errors.category_id && (
            <p className="mt-1 text-xs text-red-600">{errors.category_id}</p>
          )}
        </div>
        
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Gen
          </label>
          <select
            name="genre"
            value={formData.genre}
            onChange={handleChange}
            className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
          >
            {genreOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          {errors.genre && (
            <p className="mt-1 text-xs text-red-600">{errors.genre}</p>
          )}
        </div>
        
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Limba
          </label>
          <select
            name="language"
            value={formData.language}
            onChange={handleChange}
            className="w-full py-1.5 pl-2 pr-8 border border-gray-300 bg-white rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent text-xs"
          >
            {languageOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          {errors.language && (
            <p className="mt-1 text-xs text-red-600">{errors.language}</p>
          )}
        </div>
        
        <FormInput
          label="Limba originală"
          name="original_language"
          value={formData.original_language}
          onChange={handleChange}
          error={errors.original_language}
          compact={true}
        />
      </div>

      {/* Publication info - 4 columns */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 md:gap-2">
        <FormInput
          label="An publicare"
          name="publication_year"
          type="number"
          value={formData.publication_year}
          onChange={handleChange}
          error={errors.publication_year}
          compact={true}
        />
        
        <FormInput
          label="Loc publicare"
          name="publication_place"
          value={formData.publication_place}
          onChange={handleChange}
          error={errors.publication_place}
          compact={true}
        />
        
        <FormInput
          label="Editura"
          name="publisher"
          value={formData.publisher}
          onChange={handleChange}
          error={errors.publisher}
          compact={true}
        />
        
        <FormInput
          label="Pagini"
          name="pages"
          type="number"
          value={formData.pages}
          onChange={handleChange}
          error={errors.pages}
          compact={true}
        />
      </div>

      {/* ISBN and Author - 2 columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-2">
        <FormInput
          label="ISBN"
          name="isbn"
          value={formData.isbn}
          onChange={handleChange}
          error={errors.isbn}
          compact={true}
        />
        
        <FormInput
          label="Autor principal"
          name="author"
          value={formData.author}
          onChange={handleChange}
          error={errors.author}
          compact={true}
        />
      </div>      {/* Authors management - compact */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Autori adăugați
        </label>
        
        <div className="min-h-[24px] flex flex-wrap items-center gap-1 mb-2">
          {authors.length > 0 ? (
            authors.map((author) => (
              <span 
                key={author.id} 
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs"
              >
                {author.name}
                <button
                  type="button"
                  onClick={() => handleRemoveAuthor(author.id)}
                  className="p-0.5 hover:text-blue-800 focus:outline-none"
                >
                  <i className="fas fa-times-circle text-xs"></i>
                </button>
              </span>
            ))
          ) : (
            <span className="text-xs text-gray-500">Niciun autor adăugat</span>
          )}
        </div>
        
        <div className="flex gap-2">
          <input
            type="text"
            value={newAuthor}
            onChange={(e) => setNewAuthor(e.target.value)}
            placeholder="Nume autor..."
            className="flex-1 px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddAuthor();
              }
            }}
          />
          <button
            type="button"
            onClick={handleAddAuthor}
            className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-xs"
          >
            Adaugă
          </button>
        </div>
      </div>      {/* Cover image section - compact */}
      <div className="bg-white p-3 rounded-lg border border-gray-200">
        <h4 className="text-xs font-medium text-gray-700 mb-2 flex items-center gap-1">
          <i className="fas fa-image text-gray-500"></i>
          Imagine profil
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
          <div className="relative w-20 h-28 rounded-md overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0">
            <img
              src={previewImage}
              alt="Copertă"
              className={`w-full h-full object-cover transition-opacity duration-200 ${
                previewImage === '/images/profile-placeholder.jpg' ? 'opacity-50' : 'opacity-100'
              }`}
            />
          </div>
          
          <div className="flex-1">
            {imageSourceType === 'url' && (
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  URL imagine de profil
                </label>
                <input
                  type="url"
                  name="image_url"
                  value={formData.image_url}
                  onChange={handleChange}
                  placeholder="https://example.com/cover.jpg"
                  className="w-full px-2 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                />
              </div>
            )}
            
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
          </div>
        </div>
      </div>
      
      {/* Active status */}
      <div className="flex items-center">
        <input
          id="isActive"
          type="checkbox"
          name="is_active"
          checked={formData.is_active}
          onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
          className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
        />
        <label htmlFor="isActive" className="ml-1.5 block text-xs text-gray-700">
          Operă activă în baza de date
        </label>
      </div>
    </div>
  );
};

export default WorkBasicInfoTab;