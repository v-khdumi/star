import React from 'react';
import FormInput from '../form/FormInput';
import VocabularyRequestDropdown from '../common/VocabularyRequestDropdown';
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
  handleSwitchToUrl = () => {},
  textSizeOverride,
  labelSizeOverride
}) => {
  const { isAdmin, isModerator } = useAuth();

  // Format options for VocabularyRequestDropdown
  const formattedCategoryOptions = categoryOptions.map(option => ({
    value: option.value,
    label: option.label
  }));

  const formattedGenreOptions = genreOptions.map(option => ({
    value: option.value,
    label: option.label
  }));

  const formattedLanguageOptions = languageOptions.map(option => ({
    value: option.value,
    label: option.label
  }));
  
  return (
    <div className="h-full overflow-y-auto custom-scrollbar max-h-[calc(100vh-400px)]">
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
       
        {/* Two-column layout for basic info fields */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">            
            <FormInput
              label="Titlu în română"
              name="name_ro"
              value={formData.name_ro}
              onChange={handleChange}
              required={true}
              error={errors.name_ro}
              placeholder="ex: Hamlet, Prințul Danemarcei..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <FormInput
              label="Titlu original"
              name="name_original"
              value={formData.name_original}
              onChange={handleChange}
              error={errors.name_original}
              placeholder="ex: The Tragedy of Hamlet..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
          
          <div className="space-y-4">            
            <FormInput
              label="Subtitlu"
              name="subtitle"
              value={formData.subtitle}
              onChange={handleChange}
              error={errors.subtitle}
              placeholder="ex: O tragedie în cinci acte..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <FormInput
              label="Limba originală"
              name="original_language"
              value={formData.original_language}
              onChange={handleChange}
              error={errors.original_language}
              placeholder="ex: Engleză, Franceză..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
        </div>

        {/* Category, Genre, Language selection with VocabularyRequestDropdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <VocabularyRequestDropdown
            label="Categorie"
            name="category_id"
            value={formData.category_id}
            onChange={handleChange}
            options={formattedCategoryOptions}
            error={errors.category_id}
            entityType="work"
            requestType="category"
            required
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          
          <VocabularyRequestDropdown
            label="Gen"
            name="genre"
            value={formData.genre}
            onChange={handleChange}
            options={formattedGenreOptions}
            error={errors.genre}
            entityType="work"
            requestType="genre"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          
          <VocabularyRequestDropdown
            label="Limbă"
            name="language"
            value={formData.language}
            onChange={handleChange}
            options={formattedLanguageOptions}
            error={errors.language}
            entityType="work"
            requestType="language"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>

        {/* Publication info */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">            
            <FormInput
              label="An publicare"
              name="publication_year"
              type="number"
              value={formData.publication_year}
              onChange={handleChange}
              error={errors.publication_year}
              placeholder="ex: 1603"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <FormInput
              label="Editura"
              name="publisher"
              value={formData.publisher}
              onChange={handleChange}
              error={errors.publisher}
              placeholder="ex: Editura Humanitas..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
          
          <div className="space-y-4">            
            <FormInput
              label="Loc publicare"
              name="publication_place"
              value={formData.publication_place}
              onChange={handleChange}
              error={errors.publication_place}
              placeholder="ex: București, London..."
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
            
            <FormInput
              label="Pagini"
              name="pages"
              type="number"
              value={formData.pages}
              onChange={handleChange}
              error={errors.pages}
              placeholder="ex: 350"
              textSizeOverride={textSizeOverride}
              labelSizeOverride={labelSizeOverride}
              compact={true}
            />
          </div>
        </div>

        {/* ISBN and Author */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">          
          <FormInput
            label="ISBN"
            name="isbn"
            value={formData.isbn}
            onChange={handleChange}
            error={errors.isbn}
            placeholder="ex: 978-3-16-148410-0"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          
          <FormInput
            label="Autor principal"
            name="author"
            value={formData.author}
            onChange={handleChange}
            error={errors.author}
            placeholder="ex: William Shakespeare"
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>

        {/* Authors management - compact */}
        <div>
          <label className={`block font-medium text-gray-700 mb-1 ${labelSizeOverride || 'text-xs'}`}>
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
              className={`flex-1 px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 ${textSizeOverride || 'text-xs'}`}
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
              className={`px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 ${textSizeOverride || 'text-xs'}`}
            >
              Adaugă
            </button>
          </div>
        </div>

        {/* Active status - consistent with other forms */}
        <div className="flex items-center">
          <input
            id="isActive"
            type="checkbox"
            name="is_active"
            checked={formData.is_active}
            onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
            className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="isActive" className={`ml-1.5 block text-gray-700 ${labelSizeOverride || 'text-xs'}`}>
            Operă activă în baza de date
          </label>
        </div>
      </div>
    </div>
  );
};

export default WorkBasicInfoTab;