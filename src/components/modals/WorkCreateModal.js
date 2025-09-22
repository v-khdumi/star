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
  // State for active tab
  const [activeTab, setActiveTab] = useState('basic');const [formData, setFormData] = useState({
    // Basic info fields matching WorkForm.js
    title: initialData.title || '',
    name_ro: initialData.name_ro || '',
    name_original: initialData.name_original || '',
    subtitle: initialData.subtitle || '',
    author: initialData.author || '',
    author_id: initialData.author_id || '',
    category_id: initialData.category_id || '',
    country_id: initialData.country_id || '',
    genre: initialData.genre || '',
    subgenre: initialData.subgenre || '',
    type: initialData.type || '',
    language: initialData.language || '',
    original_language: initialData.original_language || '',
    // Publication info
    publication_year: initialData.publication_year || '',
    publication_place: initialData.publication_place || '',
    publisher: initialData.publisher || '',
    pages: initialData.pages || '',
    isbn: initialData.isbn || '',
    // Dates and performance
    year_written: initialData.year_written || '',
    creation_year: initialData.creation_year || '',
    premiere_year: initialData.premiere_year || '',
    first_performance_year: initialData.first_performance_year || '',
    // Structure details
    acts_count: initialData.acts_count || '',
    scenes_count: initialData.scenes_count || '',
    characters_count: initialData.characters_count || '',
    duration_minutes: initialData.duration_minutes || '',
    // Location
    city: initialData.city || '',
    country: initialData.country || '',
    // Content - matching database schema
    description: initialData.description || '',
    description_en: initialData.description_en || '',
    short_desc: initialData.short_desc || '',
    short_desc_en: initialData.short_desc_en || '',
    synopsis: initialData.synopsis || '',
    notes: initialData.notes || '',
    // Analysis and context
    historical_context: initialData.historical_context || '',
    literary_analysis: initialData.literary_analysis || '',
    reception_impact: initialData.reception_impact || '',
    notable_quotes: initialData.notable_quotes || '',
    // Review and adaptation fields
    awards: initialData.awards || '',
    reviews: initialData.reviews || '',
    adaptations: initialData.adaptations || '',
    bibliography: initialData.bibliography || '',
    // System fields
    code: initialData.code || '',
    image_url: initialData.image_url || '',
    is_active: initialData.is_active !== undefined ? initialData.is_active : true,
    show_ai_search: initialData.show_ai_search || false,
    // External links - matching database schema
    wikipedia_url: initialData.wikipedia_url || '',
    imdb_url: initialData.imdb_url || '',
    goodreads_url: initialData.goodreads_url || '',
    google_books_url: initialData.google_books_url || '',
    amazon_url: initialData.amazon_url || '',
    cinemagia_url: initialData.cinemagia_url || '',
    website_url: initialData.website_url || '',
    library_url: initialData.library_url || '',
    academia_url: initialData.academia_url || '',
    jstor_url: initialData.jstor_url || '',
    youtube_url: initialData.youtube_url || '',
    podcast_url: initialData.podcast_url || '',
    digital_library_url: initialData.digital_library_url || '',
    other_urls_text: initialData.other_urls_text || '',
    ...initialData
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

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
    if (!formData.title.trim() && !formData.name_ro.trim()) {
      setError('Titlul lucrării este obligatoriu');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      // Prepare work data with all available fields
      const workData = {
        // Basic info
        title: formData.title.trim() || formData.name_ro.trim(),
        name_ro: formData.name_ro.trim() || formData.title.trim(),
        name_original: formData.name_original.trim(),
        subtitle: formData.subtitle.trim(),
        author: formData.author.trim(),
        author_id: formData.author_id || null,
        category_id: formData.category_id || null,
        country_id: formData.country_id || null,
        genre: formData.genre.trim(),
        subgenre: formData.subgenre.trim(),
        type: formData.type.trim(),
        language: formData.language.trim(),
        original_language: formData.original_language.trim(),
        // Publication info
        publication_year: formData.publication_year ? parseInt(formData.publication_year) : null,
        publication_place: formData.publication_place.trim(),
        publisher: formData.publisher.trim(),
        pages: formData.pages ? parseInt(formData.pages) : null,
        isbn: formData.isbn.trim(),
        // Dates and performance
        year_written: formData.year_written ? parseInt(formData.year_written) : null,
        creation_year: formData.creation_year ? parseInt(formData.creation_year) : null,
        premiere_year: formData.premiere_year ? parseInt(formData.premiere_year) : null,
        first_performance_year: formData.first_performance_year ? parseInt(formData.first_performance_year) : null,
        // Structure details
        acts_count: formData.acts_count ? parseInt(formData.acts_count) : null,
        scenes_count: formData.scenes_count ? parseInt(formData.scenes_count) : null,
        characters_count: formData.characters_count ? parseInt(formData.characters_count) : null,
        duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
        // Location
        city: formData.city.trim(),
        country: formData.country.trim(),
        // Content
        description: formData.description.trim(),
        description_en: formData.description_en.trim(),
        short_desc: formData.short_desc.trim(),
        short_desc_en: formData.short_desc_en.trim(),
        synopsis: formData.synopsis.trim(),
        notes: formData.notes.trim(),
        // Analysis and context
        historical_context: formData.historical_context.trim(),
        literary_analysis: formData.literary_analysis.trim(),
        reception_impact: formData.reception_impact.trim(),
        notable_quotes: formData.notable_quotes.trim(),
        // Review and adaptation fields
        awards: formData.awards.trim(),
        reviews: formData.reviews.trim(),
        adaptations: formData.adaptations.trim(),
        bibliography: formData.bibliography.trim(),
        // System fields
        code: formData.code.trim(),
        image_url: formData.image_url.trim(),
        is_active: formData.is_active,
        show_ai_search: formData.show_ai_search,
        // External links
        wikipedia_url: formData.wikipedia_url.trim(),
        imdb_url: formData.imdb_url.trim(),
        goodreads_url: formData.goodreads_url.trim(),
        google_books_url: formData.google_books_url.trim(),
        amazon_url: formData.amazon_url.trim(),
        cinemagia_url: formData.cinemagia_url.trim(),
        website_url: formData.website_url.trim(),
        library_url: formData.library_url.trim(),
        academia_url: formData.academia_url.trim(),
        jstor_url: formData.jstor_url.trim(),
        youtube_url: formData.youtube_url.trim(),
        podcast_url: formData.podcast_url.trim(),
        digital_library_url: formData.digital_library_url.trim(),
        other_urls_text: formData.other_urls_text.trim()
      };

      console.log('Creating work with data:', workData);

      const response = await apiAdapter.createWork(workData);
      
      if (response.success) {
        console.log('Work created successfully:', response.work);
        onWorkCreated(response.work);
        handleClose();
      } else {
        throw new Error(response.error || 'Eroare la crearea lucrării');
      }
    } catch (error) {
      console.error('Error creating work:', error);
      setError(error.message || 'Eroare la crearea lucrării');
    } finally {
      setSaving(false);
    }
  };
  const handleClose = () => {
    setFormData({
      title: '',
      name_ro: '',
      name_original: '',
      subtitle: '',
      author: '',
      author_id: '',
      category_id: '',
      country_id: '',
      genre: '',
      subgenre: '',
      type: '',
      language: '',
      original_language: '',
      publication_year: '',
      publication_place: '',
      publisher: '',
      pages: '',
      isbn: '',
      year_written: '',
      creation_year: '',
      premiere_year: '',
      first_performance_year: '',
      acts_count: '',
      scenes_count: '',
      characters_count: '',
      duration_minutes: '',
      city: '',
      country: '',
      description: '',
      description_en: '',
      short_desc: '',
      short_desc_en: '',
      synopsis: '',
      notes: '',
      historical_context: '',
      literary_analysis: '',
      reception_impact: '',
      notable_quotes: '',
      awards: '',
      reviews: '',
      adaptations: '',
      bibliography: '',
      code: '',
      image_url: '',
      is_active: true,
      show_ai_search: false,
      wikipedia_url: '',
      imdb_url: '',
      goodreads_url: '',
      google_books_url: '',
      amazon_url: '',
      cinemagia_url: '',
      website_url: '',
      library_url: '',
      academia_url: '',
      jstor_url: '',
      youtube_url: '',
      podcast_url: '',
      digital_library_url: '',
      other_urls_text: ''
    });
    setError(null);
    onClose();
  };

  if (!isOpen) return null;
  return (    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <i className="fas fa-book text-indigo-500 mr-2 text-sm"></i>
              Creează o nouă lucrare
            </h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              disabled={saving}
            >
              <i className="fas fa-times text-lg"></i>
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-3 p-2 rounded-md bg-red-50 border border-red-200">
              <div className="flex">
                <i className="fas fa-exclamation-circle text-red-400 mr-2 mt-0.5 text-xs"></i>                <div className="text-xs text-red-700">{error}</div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Tabs Navigation */}
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-3">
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
                </button>                <button
                  type="button"
                  onClick={() => setActiveTab('details')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'details'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-list-ul mr-1 text-xs"></i>
                  Detalii
                </button>                <button
                  type="button"
                  onClick={() => setActiveTab('content')}
                  className={`py-1.5 px-2 text-xs font-medium border-b-2 transition-colors ${
                    activeTab === 'content'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <i className="fas fa-file-alt mr-1 text-xs"></i>
                  Conținut
                </button>                <button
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
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Titlu lucrare *"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      placeholder="Titlul principal al lucrării"
                      disabled={saving}
                      required
                    />
                    
                    <FormInput
                      label="Numele în română"
                      name="name_ro"
                      value={formData.name_ro}
                      onChange={handleInputChange}
                      placeholder="Numele lucrării în română"
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Titlu original"
                      name="name_original"
                      value={formData.name_original}
                      onChange={handleInputChange}
                      placeholder="Titlul original al lucrării"
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Subtitlu"
                      name="subtitle"
                      value={formData.subtitle}
                      onChange={handleInputChange}
                      placeholder="Subtitlul lucrării"
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Autor"
                      name="author"
                      value={formData.author}
                      onChange={handleInputChange}
                      placeholder="Numele autorului"
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Cod lucrare"
                      name="code"
                      value={formData.code}
                      onChange={handleInputChange}
                      placeholder="Cod unic pentru lucrare"
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <FormInput
                      label="Categorie"
                      name="genre"
                      value={formData.genre}
                      onChange={handleInputChange}
                      placeholder="Ex: Dramă, Comedie, Tragedie"
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Subcategorie"
                      name="subgenre"
                      value={formData.subgenre}
                      onChange={handleInputChange}
                      placeholder="Ex: Clasic, Contemporan"
                      disabled={saving}
                    />

                    <FormInput
                      label="Tip"
                      name="type"
                      value={formData.type}
                      onChange={handleInputChange}
                      placeholder="Ex: Teatru, Operă, Roman"
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Limba"
                      name="language"
                      value={formData.language}
                      onChange={handleInputChange}
                      placeholder="Ex: Română, Engleză, Franceză"
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Limba originală"
                      name="original_language"
                      value={formData.original_language}
                      onChange={handleInputChange}
                      placeholder="Limba în care a fost scrisă inițial"
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Țara de origine"
                      name="country"
                      value={formData.country}
                      onChange={handleInputChange}
                      placeholder="Ex: România, Franța, Italia"
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Oraș"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="Orașul de origine sau publicare"
                      disabled={saving}
                    />
                  </div>

                  <FormInput
                    label="URL imagine"
                    name="image_url"
                    type="url"
                    value={formData.image_url}
                    onChange={handleInputChange}
                    placeholder="https://example.com/imagine.jpg"
                    disabled={saving}
                  />
                </div>
              )}

              {/* Details Tab */}
              {activeTab === 'details' && (
                <div className="space-y-3">
                  {/* Date Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <FormInput
                      label="Anul creării"
                      name="creation_year"
                      type="number"
                      value={formData.creation_year}
                      onChange={handleInputChange}
                      placeholder="YYYY"
                      disabled={saving}
                      min="1000"
                      max={new Date().getFullYear()}
                    />
                    
                    <FormInput
                      label="Anul scrierii"
                      name="year_written"
                      type="number"
                      value={formData.year_written}
                      onChange={handleInputChange}
                      placeholder="YYYY"
                      disabled={saving}
                      min="1000"
                      max={new Date().getFullYear()}
                    />

                    <FormInput
                      label="Anul premierei"
                      name="premiere_year"
                      type="number"
                      value={formData.premiere_year}
                      onChange={handleInputChange}
                      placeholder="YYYY"
                      disabled={saving}
                      min="1000"
                      max={new Date().getFullYear()}
                    />

                    <FormInput
                      label="Prima reprezentație"
                      name="first_performance_year"
                      type="number"
                      value={formData.first_performance_year}
                      onChange={handleInputChange}
                      placeholder="YYYY"
                      disabled={saving}
                      min="1000"
                      max={new Date().getFullYear()}
                    />
                  </div>

                  {/* Publication Info */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <FormInput
                      label="Anul publicării"
                      name="publication_year"
                      type="number"
                      value={formData.publication_year}
                      onChange={handleInputChange}
                      placeholder="YYYY"
                      disabled={saving}
                      min="1000"
                      max={new Date().getFullYear()}
                    />
                    
                    <FormInput
                      label="Locul publicării"
                      name="publication_place"
                      value={formData.publication_place}
                      onChange={handleInputChange}
                      placeholder="Oraș, țară"
                      disabled={saving}
                    />

                    <FormInput
                      label="Editura"
                      name="publisher"
                      value={formData.publisher}
                      onChange={handleInputChange}
                      placeholder="Numele editurii"
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Numărul de pagini"
                      name="pages"
                      type="number"
                      value={formData.pages}
                      onChange={handleInputChange}
                      placeholder="Ex: 150"
                      disabled={saving}
                      min="1"
                    />
                    
                    <FormInput
                      label="ISBN"
                      name="isbn"
                      value={formData.isbn}
                      onChange={handleInputChange}
                      placeholder="Ex: 978-3-16-148410-0"
                      disabled={saving}
                    />
                  </div>

                  {/* Structure Details */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <FormInput
                      label="Numărul de acte"
                      name="acts_count"
                      type="number"
                      value={formData.acts_count}
                      onChange={handleInputChange}
                      placeholder="Ex: 3"
                      disabled={saving}
                      min="1"
                    />
                    
                    <FormInput
                      label="Numărul de scene"
                      name="scenes_count"
                      type="number"
                      value={formData.scenes_count}
                      onChange={handleInputChange}
                      placeholder="Ex: 12"
                      disabled={saving}
                      min="1"
                    />

                    <FormInput
                      label="Numărul de personaje"
                      name="characters_count"
                      type="number"
                      value={formData.characters_count}
                      onChange={handleInputChange}
                      placeholder="Ex: 8"
                      disabled={saving}
                      min="1"
                    />

                    <FormInput
                      label="Durata (minute)"
                      name="duration_minutes"
                      type="number"
                      value={formData.duration_minutes}
                      onChange={handleInputChange}
                      placeholder="Ex: 120"
                      disabled={saving}
                      min="1"
                    />
                  </div>
                </div>
              )}

              {/* Content Tab */}
              {activeTab === 'content' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Descriere
                    </label>
                    <AutoResizeTextarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Descriere detaliată a lucrării..."
                      disabled={saving}
                      rows={3}
                      maxRows={8}
                      minRows={3}
                      autoResize={true}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Descriere în engleză
                    </label>
                    <AutoResizeTextarea
                      name="description_en"
                      value={formData.description_en}
                      onChange={handleInputChange}
                      placeholder="English description..."
                      disabled={saving}
                      rows={3}
                      maxRows={8}
                      minRows={3}
                      autoResize={true}
                      className="w-full"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Descriere scurtă
                      </label>
                      <AutoResizeTextarea
                        name="short_desc"
                        value={formData.short_desc}
                        onChange={handleInputChange}
                        placeholder="Descriere scurtă..."
                        disabled={saving}
                        rows={2}
                        maxRows={4}
                        minRows={2}
                        autoResize={true}
                        className="w-full"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Descriere scurtă (EN)
                      </label>
                      <AutoResizeTextarea
                        name="short_desc_en"
                        value={formData.short_desc_en}
                        onChange={handleInputChange}
                        placeholder="Short description..."
                        disabled={saving}
                        rows={2}
                        maxRows={4}
                        minRows={2}
                        autoResize={true}
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sinopsis
                    </label>
                    <AutoResizeTextarea
                      name="synopsis"
                      value={formData.synopsis}
                      onChange={handleInputChange}
                      placeholder="Sinopsisul lucrării, subiectul principal..."
                      disabled={saving}
                      rows={4}
                      maxRows={10}
                      minRows={4}
                      autoResize={true}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Context istoric
                    </label>
                    <AutoResizeTextarea
                      name="historical_context"
                      value={formData.historical_context}
                      onChange={handleInputChange}
                      placeholder="Contextul istoric în care a fost creată lucrarea..."
                      disabled={saving}
                      rows={3}
                      maxRows={6}
                      minRows={3}
                      autoResize={true}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Analiză literară
                    </label>
                    <AutoResizeTextarea
                      name="literary_analysis"
                      value={formData.literary_analysis}
                      onChange={handleInputChange}
                      placeholder="Analiză critică, teme, stilul literar..."
                      disabled={saving}
                      rows={3}
                      maxRows={6}
                      minRows={3}
                      autoResize={true}
                      className="w-full"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Recepția și impactul
                      </label>
                      <AutoResizeTextarea
                        name="reception_impact"
                        value={formData.reception_impact}
                        onChange={handleInputChange}
                        placeholder="Cum a fost primită lucrarea, impactul cultural..."
                        disabled={saving}
                        rows={3}
                        maxRows={5}
                        minRows={3}
                        autoResize={true}
                        className="w-full"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Citate notabile
                      </label>
                      <AutoResizeTextarea
                        name="notable_quotes"
                        value={formData.notable_quotes}
                        onChange={handleInputChange}
                        placeholder="Citate celebre din lucrare..."
                        disabled={saving}
                        rows={3}
                        maxRows={5}
                        minRows={3}
                        autoResize={true}
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Premii și recunoașteri
                      </label>
                      <AutoResizeTextarea
                        name="awards"
                        value={formData.awards}
                        onChange={handleInputChange}
                        placeholder="Premii câștigate, nominalizări..."
                        disabled={saving}
                        rows={2}
                        maxRows={4}
                        minRows={2}
                        autoResize={true}
                        className="w-full"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Adaptări
                      </label>
                      <AutoResizeTextarea
                        name="adaptations"
                        value={formData.adaptations}
                        onChange={handleInputChange}
                        placeholder="Adaptări pentru film, teatru, televiziune..."
                        disabled={saving}
                        rows={2}
                        maxRows={4}
                        minRows={2}
                        autoResize={true}
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Recenzii
                      </label>
                      <AutoResizeTextarea
                        name="reviews"
                        value={formData.reviews}
                        onChange={handleInputChange}
                        placeholder="Recenzii critice importante..."
                        disabled={saving}
                        rows={2}
                        maxRows={4}
                        minRows={2}
                        autoResize={true}
                        className="w-full"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Bibliografie
                      </label>
                      <AutoResizeTextarea
                        name="bibliography"
                        value={formData.bibliography}
                        onChange={handleInputChange}
                        placeholder="Surse bibliografice, referințe..."
                        disabled={saving}
                        rows={2}
                        maxRows={4}
                        minRows={2}
                        autoResize={true}
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Note
                    </label>
                    <AutoResizeTextarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleInputChange}
                      placeholder="Note suplimentare, observații..."
                      disabled={saving}
                      rows={2}
                      maxRows={4}
                      minRows={2}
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
                      label="Goodreads URL"
                      name="goodreads_url"
                      type="url"
                      value={formData.goodreads_url}
                      onChange={handleInputChange}
                      placeholder="https://www.goodreads.com/book/..."
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Google Books URL"
                      name="google_books_url"
                      type="url"
                      value={formData.google_books_url}
                      onChange={handleInputChange}
                      placeholder="https://books.google.com/books?id=..."
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Amazon URL"
                      name="amazon_url"
                      type="url"
                      value={formData.amazon_url}
                      onChange={handleInputChange}
                      placeholder="https://www.amazon.com/..."
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Cinemagia URL"
                      name="cinemagia_url"
                      type="url"
                      value={formData.cinemagia_url}
                      onChange={handleInputChange}
                      placeholder="https://www.cinemagia.ro/..."
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Site web oficial"
                      name="website_url"
                      type="url"
                      value={formData.website_url}
                      onChange={handleInputChange}
                      placeholder="https://www.example.com"
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="Bibliotecă online"
                      name="library_url"
                      type="url"
                      value={formData.library_url}
                      onChange={handleInputChange}
                      placeholder="Link către bibliotecă digitală"
                      disabled={saving}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput
                      label="Academia.edu URL"
                      name="academia_url"
                      type="url"
                      value={formData.academia_url}
                      onChange={handleInputChange}
                      placeholder="https://www.academia.edu/..."
                      disabled={saving}
                    />
                    
                    <FormInput
                      label="JSTOR URL"
                      name="jstor_url"
                      type="url"
                      value={formData.jstor_url}
                      onChange={handleInputChange}
                      placeholder="https://www.jstor.org/..."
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
                      label="Podcast URL"
                      name="podcast_url"
                      type="url"
                      value={formData.podcast_url}
                      onChange={handleInputChange}
                      placeholder="Link către podcast"
                      disabled={saving}
                    />
                  </div>

                  <FormInput
                    label="Bibliotecă digitală"
                    name="digital_library_url"
                    type="url"
                    value={formData.digital_library_url}
                    onChange={handleInputChange}
                    placeholder="Link către versiunea digitală"
                    disabled={saving}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Alte linkuri
                    </label>
                    <AutoResizeTextarea
                      name="other_urls_text"
                      value={formData.other_urls_text}
                      onChange={handleInputChange}
                      placeholder="Alte linkuri relevante (unul per linie)..."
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
            </div>            {/* Submit Buttons */}
            <div className="flex justify-end space-x-2 pt-3 border-t">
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
