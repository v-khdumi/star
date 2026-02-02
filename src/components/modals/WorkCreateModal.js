import React, { useState } from 'react';
import StandardButton from '../common/StandardButton';
import FormInput from '../form/FormInput';
import AutoResizeTextarea from '../form/AutoResizeTextarea';
import apiAdapter from '../../services/apiAdapter';

const WorkCreateModal = ({ 
  isOpen = false, 
  onClose = () => {}, 
  onWorkCreated = () => {},
  initialData = {}
}) => {
  // State for active tab - SIMPLIFIED: only 3 tabs
  const [activeTab, setActiveTab] = useState('basic');

  const [formData, setFormData] = useState({
    // Basic info - SIMPLIFIED
    name_ro: initialData.name_ro || '',
    name_original: initialData.name_original || '',
    category_id: initialData.category_id || '',
    publication_year: initialData.publication_year || '',
    publication_place: initialData.publication_place || '',
    // For Teatru category
    author: initialData.author || '',
    // For Muzică category
    composer: initialData.composer || '',
    librettist: initialData.librettist || '',
    // Description
    synopsis: initialData.synopsis || '',
    description: initialData.description || '',
    // System fields
    is_active: initialData.is_active !== undefined ? initialData.is_active : true,
    // External links
    wikipedia_url: initialData.wikipedia_url || '',
    imdb_url: initialData.imdb_url || '',
    youtube_url: initialData.youtube_url || '',
    website_url: initialData.website_url || '',
    ...initialData
  });
  
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Check if this is a Music category work
  const isMusicCategory = formData.category_id === 2 || formData.category_id === '2';

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.name_ro?.trim()) {
      setError('Titlul în română este obligatoriu.');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      // Prepare data for API
      const workData = {
        name_ro: formData.name_ro?.trim(),
        name_original: formData.name_original?.trim() || null,
        category_id: formData.category_id || null,
        publication_year: formData.publication_year || null,
        publication_place: formData.publication_place?.trim() || null,
        author: !isMusicCategory ? formData.author?.trim() || null : null,
        composer: isMusicCategory ? formData.composer?.trim() || null : null,
        librettist: isMusicCategory ? formData.librettist?.trim() || null : null,
        synopsis: formData.synopsis?.trim() || null,
        description: formData.description?.trim() || null,
        is_active: formData.is_active,
        wikipedia_url: formData.wikipedia_url?.trim() || null,
        imdb_url: formData.imdb_url?.trim() || null,
        youtube_url: formData.youtube_url?.trim() || null,
        website_url: formData.website_url?.trim() || null
      };

      console.log('📝 Creating work with simplified data:', workData);
      
      const response = await apiAdapter.createWork(workData);
      
      if (response && response.data) {
        console.log('✅ Work created successfully:', response.data);
        onWorkCreated(response.data);
        handleClose();
      }
    } catch (err) {
      console.error('❌ Error creating work:', err);
      setError(err.message || 'Eroare la crearea lucrării. Vă rugăm încercați din nou.');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    // Reset form
    setFormData({
      name_ro: '',
      name_original: '',
      category_id: '',
      publication_year: '',
      publication_place: '',
      author: '',
      composer: '',
      librettist: '',
      synopsis: '',
      description: '',
      is_active: true,
      wikipedia_url: '',
      imdb_url: '',
      youtube_url: '',
      website_url: ''
    });
    setError(null);
    setActiveTab('basic');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:p-0">
        {/* Overlay */}
        <div 
          className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
          onClick={handleClose}
        ></div>

        {/* Modal panel */}
        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white flex items-center">
                <i className="fas fa-book mr-2"></i>
                Adaugă lucrare nouă
              </h3>
              <button
                onClick={handleClose}
                className="text-white hover:text-gray-200 transition-colors"
              >
                <i className="fas fa-times text-lg"></i>
              </button>
            </div>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="px-4 py-4">
            {/* Error display */}
            {error && (
              <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600 flex items-center">
                  <i className="fas fa-exclamation-circle mr-1"></i>
                  {error}
                </p>
              </div>
            )}

            {/* SIMPLIFIED Tab navigation - only 3 tabs */}
            <div className="border-b border-gray-200 mb-3">
              <nav className="flex -mb-px space-x-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('basic')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'basic'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-info-circle mr-1 text-xs"></i>
                  Informații de bază
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('description')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'description'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-file-alt mr-1 text-xs"></i>
                  Descriere
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('external')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'external'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-link mr-1 text-xs"></i>
                  Linkuri
                </button>
              </nav>
            </div>

            {/* Tab Content */}
            <div className="pt-3">
              {/* Basic Information Tab */}
              {activeTab === 'basic' && (
                <div className="space-y-4">
                  {/* Titles */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Titlu original"
                      name="name_original"
                      value={formData.name_original}
                      onChange={handleInputChange}
                      placeholder="ex: The Tragedy of Hamlet, La Traviata..."
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Titlu în limba română *"
                      name="name_ro"
                      value={formData.name_ro}
                      onChange={handleInputChange}
                      placeholder="ex: Hamlet, Prințul Danemarcei..."
                      disabled={saving}
                      required
                    />
                  </div>

                  {/* Category and Publication */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Categorie
                      </label>
                      <select
                        name="category_id"
                        value={formData.category_id}
                        onChange={handleInputChange}
                        disabled={saving}
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="">Selectează...</option>
                        <option value="1">Teatru</option>
                        <option value="2">Muzică</option>
                      </select>
                    </div>
                    
                    <FormInput
                      label="An publicare"
                      name="publication_year"
                      type="number"
                      value={formData.publication_year}
                      onChange={handleInputChange}
                      placeholder="ex: 1603, 1853..."
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Țara / Loc publicare"
                      name="publication_place"
                      value={formData.publication_place}
                      onChange={handleInputChange}
                      placeholder="ex: Londra, Milano..."
                      disabled={saving}
                    />
                  </div>

                  {/* FOR TEATRU: Author field */}
                  {!isMusicCategory && (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <i className="fas fa-user-edit text-gray-600 text-sm"></i>
                        <span className="text-xs font-medium text-gray-800">Autor lucrare literară</span>
                      </div>
                      
                      <FormInput
                        label="Autor"
                        name="author"
                        value={formData.author}
                        onChange={handleInputChange}
                        placeholder="ex: William Shakespeare, Ion Luca Caragiale..."
                        disabled={saving}
                      />
                    </div>
                  )}

                  {/* FOR MUZICĂ: Composer and Librettist */}
                  {isMusicCategory && (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <i className="fas fa-music text-gray-600 text-sm"></i>
                        <span className="text-xs font-medium text-gray-800">Informații operă muzicală</span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <FormInput
                          label="Muzică (Compozitor)"
                          name="composer"
                          value={formData.composer}
                          onChange={handleInputChange}
                          placeholder="ex: Giuseppe Verdi, Giacomo Puccini..."
                          disabled={saving}
                        />
                        
                        <FormInput
                          label="Libret (Libretist)"
                          name="librettist"
                          value={formData.librettist}
                          onChange={handleInputChange}
                          placeholder="ex: Francesco Maria Piave, Luigi Illica..."
                          disabled={saving}
                        />
                      </div>
                    </div>
                  )}

                  {/* Active checkbox */}
                  <div className="flex items-center pt-2 border-t border-gray-200">
                    <input
                      id="isActiveModal"
                      type="checkbox"
                      name="is_active"
                      checked={formData.is_active}
                      onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                      className="h-3 w-3 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      disabled={saving}
                    />
                    <label htmlFor="isActiveModal" className="ml-1.5 block text-xs text-gray-700">
                      Lucrare activă în baza de date
                    </label>
                  </div>
                </div>
              )}

              {/* Description Tab */}
              {activeTab === 'description' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Sinopsis
                    </label>
                    <AutoResizeTextarea
                      name="synopsis"
                      value={formData.synopsis}
                      onChange={handleInputChange}
                      placeholder="Rezumatul detaliat al operei, intriga principală, desfășurarea acțiunii..."
                      disabled={saving}
                      rows={5}
                      maxRows={12}
                      minRows={5}
                      autoResize={true}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Scurtă descriere
                    </label>
                    <AutoResizeTextarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="O descriere succintă a operei pentru afișare în liste..."
                      disabled={saving}
                      rows={3}
                      maxRows={6}
                      minRows={3}
                      autoResize={true}
                      className="w-full"
                    />
                  </div>
                </div>
              )}

              {/* External Links Tab */}
              {activeTab === 'external' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Wikipedia URL"
                      name="wikipedia_url"
                      type="url"
                      value={formData.wikipedia_url}
                      onChange={handleInputChange}
                      placeholder="https://ro.wikipedia.org/wiki/..."
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="IMDb URL"
                      name="imdb_url"
                      type="url"
                      value={formData.imdb_url}
                      onChange={handleInputChange}
                      placeholder="https://www.imdb.com/title/..."
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="YouTube URL"
                      name="youtube_url"
                      type="url"
                      value={formData.youtube_url}
                      onChange={handleInputChange}
                      placeholder="https://www.youtube.com/watch?v=..."
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Site web oficial"
                      name="website_url"
                      type="url"
                      value={formData.website_url}
                      onChange={handleInputChange}
                      placeholder="https://www.example.com"
                      disabled={saving}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Submit Buttons */}
            <div className="flex justify-end space-x-2 pt-3 border-t mt-4">
              <StandardButton
                variant="ghost"
                onClick={handleClose}
                disabled={saving}
              >
                Anulează
              </StandardButton>
              
              <StandardButton
                type="submit"
                variant="primary"
                disabled={saving}
                icon={saving ? "fas fa-spinner fa-spin" : "fas fa-save"}
              >
                {saving ? 'Creez lucrarea...' : 'Creează lucrarea'}
              </StandardButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default WorkCreateModal;
