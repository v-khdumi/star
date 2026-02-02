import React from 'react';
import FormInput from '../form/FormInput';
import VocabularyRequestDropdown from '../common/VocabularyRequestDropdown';
import PersonDropdown from '../common/PersonDropdown';

// Component for displaying selected persons as tags with remove buttons
const SelectedPersonsList = ({ persons, onRemove, label }) => {
  if (!persons || persons.length === 0) return null;
  
  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-1">
        {persons.map((person, index) => (
          <span 
            key={`${person.id || person.name}-${index}`}
            className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs"
          >
            {person.name || person}
            <button
              type="button"
              onClick={() => onRemove(index)}
              className="p-0.5 hover:text-blue-900 focus:outline-none"
              title="Elimină"
            >
              <i className="fas fa-times-circle text-xs"></i>
            </button>
          </span>
        ))}
      </div>
    </div>
  );
};

// Reusable component for multi-person selection fields
const MultiPersonField = ({
  label,
  fieldName,
  selectedPersons,
  onPersonSelect,
  onRemovePerson,
  onPersonCreated,
  placeholder,
  textSizeOverride,
  labelSizeOverride,
  icon
}) => (
  <div className="space-y-1 relative">
    <label className={`block text-left font-medium text-gray-700 ${labelSizeOverride || 'text-xs'}`}>
      {icon && <i className={`${icon} mr-1`}></i>}
      {label}
    </label>
    <PersonDropdown
      onSelect={onPersonSelect(fieldName)}
      placeholder={placeholder}
      className={textSizeOverride || 'text-sm'}
      onPersonCreated={onPersonCreated(fieldName)}
    />
    <SelectedPersonsList 
      persons={selectedPersons[fieldName] || []}
      onRemove={(index) => onRemovePerson(fieldName, index)}
      label={label}
    />
    {selectedPersons[fieldName]?.length > 0 && (
      <div className="text-xs text-gray-500 mt-1">
        {selectedPersons[fieldName].length} {selectedPersons[fieldName].length === 1 ? 'persoană selectată' : 'persoane selectate'}
      </div>
    )}
  </div>
);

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
  labelSizeOverride,
  // New props for multi-select person fields
  selectedPersons = {},
  handlePersonSelect = () => () => {},
  handleRemovePerson = () => {},  handlePersonCreated = () => () => {}
}) => {
  // Use categoryOptions from props (loaded from DB) - they already have value/label format
  const formattedCategoryOptions = categoryOptions.length > 0 
    ? categoryOptions
    : [
        { value: 1, label: 'Teatru' },
        { value: 2, label: 'Muzică' }
      ];

  // Check if this is a Music category work
  const isMusicCategory = formData.category_id === 2 || 
    formData.category_id === '2' ||
    categoryOptions.find(c => c.value === formData.category_id)?.label === 'Muzică';
  
  return (
    <div>
      <div className="space-y-6 bg-gray-50 rounded-lg p-6">
        {/* SECTION 1: Titles */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <FormInput
            label="Titlu original"
            name="name_original"
            value={formData.name_original}
            onChange={handleChange}
            error={errors.name_original}
            placeholder="ex: The Tragedy of Hamlet, La Traviata..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
          
          <FormInput
            label="Titlu în limba română"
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
        </div>

        {/* SECTION 2: Category and Publication */}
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
          
          <FormInput
            label="An publicare"
            name="publication_year"
            type="number"
            value={formData.publication_year}
            onChange={handleChange}
            error={errors.publication_year}
            placeholder="ex: 1603, 1853..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
            <FormInput
            label="Țara / Loc publicare"
            name="publication_place"
            value={formData.publication_place}
            onChange={handleChange}
            error={errors.publication_place}
            placeholder="ex: România, Franța, SUA..."
            textSizeOverride={textSizeOverride}
            labelSizeOverride={labelSizeOverride}
            compact={true}
          />
        </div>        {/* SECTION 3A: Author field - Only for Teatru (non-Music) category */}
        {!isMusicCategory && (
          <div className="bg-white border border-gray-200 rounded-lg p-4 relative overflow-visible">
            <div className="flex items-center gap-2 mb-3">
              <i className="fas fa-user-edit text-gray-600"></i>
              <span className="text-sm font-medium text-gray-800">Autor lucrare literară</span>
              <span className="text-xs text-gray-500 ml-auto">
                <i className="fas fa-info-circle mr-1"></i>
                Poți selecta mai mulți autori
              </span>
            </div>
            
            <div className="relative">
              <MultiPersonField
                label="Autor"
                fieldName="author"
                selectedPersons={selectedPersons}
                onPersonSelect={handlePersonSelect}
                onRemovePerson={handleRemovePerson}
                onPersonCreated={handlePersonCreated}
                placeholder="Caută sau adaugă autor..."
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                icon="fas fa-user-edit"
              />
            </div>
          </div>
        )}        {/* SECTION 3B: Composer and Librettist - Only for Muzică category */}
        {isMusicCategory && (
          <div className="bg-white border border-gray-200 rounded-lg p-4 relative overflow-visible">
            <div className="flex items-center gap-2 mb-3">
              <i className="fas fa-music text-gray-600"></i>
              <span className="text-sm font-medium text-gray-800">Informații operă muzicală</span>
              <span className="text-xs text-gray-500 ml-auto">
                <i className="fas fa-info-circle mr-1"></i>
                Poți selecta mai multe persoane pentru fiecare rol
              </span>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 relative">
              <MultiPersonField
                label="Muzică (Compozitor)"
                fieldName="composer"
                selectedPersons={selectedPersons}
                onPersonSelect={handlePersonSelect}
                onRemovePerson={handleRemovePerson}
                onPersonCreated={handlePersonCreated}
                placeholder="Caută sau adaugă compozitor..."
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                icon="fas fa-music"
              />
              
              <MultiPersonField
                label="Libret (Libretist)"
                fieldName="librettist"
                selectedPersons={selectedPersons}
                onPersonSelect={handlePersonSelect}
                onRemovePerson={handleRemovePerson}
                onPersonCreated={handlePersonCreated}
                placeholder="Caută sau adaugă libretist..."
                textSizeOverride={textSizeOverride}
                labelSizeOverride={labelSizeOverride}
                icon="fas fa-book"
              />
            </div>
          </div>
        )}

        {/* Active status */}
        <div className="flex items-center pt-2 border-t border-gray-200">
          <input
            id="isActive"
            type="checkbox"
            name="is_active"
            checked={formData.is_active}
            onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
            className="h-3 w-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="isActive" className={`ml-1.5 block text-gray-700 ${labelSizeOverride || 'text-xs'}`}>
            Lucrare activă în baza de date
          </label>
        </div>
      </div>
    </div>
  );
};

export default WorkBasicInfoTab;