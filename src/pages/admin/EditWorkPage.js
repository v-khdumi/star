import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import StandardCard from '../../components/common/StandardCard';
import EditableTextSection from '../../components/common/EditableTextSection';
import EditableDropdownSection from '../../components/common/EditableDropdownSection';
import apiAdapter from '../../services/apiAdapter';

const EditWorkPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [work, setWork] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState(null);

  // State for rich text content updates
  const [currentData, setCurrentData] = useState({});

  // Options for dropdown fields
  const categoryOptions = [
    { value: 1, label: 'Dramă' },
    { value: 2, label: 'Comedie' },
    { value: 3, label: 'Tragedie' },
    { value: 4, label: 'Musical' },
    { value: 5, label: 'Operă' },
    { value: 6, label: 'Balet' },
    { value: 7, label: 'Eseu' },
    { value: 8, label: 'Proză' },
    { value: 9, label: 'Operetă' },
    { value: 10, label: 'Altele' }
  ];
  
  const languageOptions = [
    { value: 'romana', label: 'Română' },
    { value: 'engleza', label: 'Engleză' },
    { value: 'franceza', label: 'Franceză' },
    { value: 'germana', label: 'Germană' },
    { value: 'italiana', label: 'Italiană' },
    { value: 'spaniola', label: 'Spaniolă' },
    { value: 'rusa', label: 'Rusă' },
    { value: 'altele', label: 'Altele' }
  ];

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setCurrentData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };
  // Update currentData when work changes
  useEffect(() => {
    if (work) {
      // Extract the actual work data from the API response
      const workData = work.data || work;
      setCurrentData(workData);
    } else {
      setCurrentData({});
    }
  }, [work]);
  // Load work data
  useEffect(() => {
    const loadWork = async () => {
      try {
        setIsLoading(true);
        setMessage(null);
        
        const response = await apiAdapter.getWork(id);
        if (response.success && response.data) {
          setWork(response.data);
        } else {
          setMessage({ 
            type: 'error', 
            text: 'Lucrarea nu a fost găsită.' 
          });
        }
      } catch (error) {
        console.error('❌ Error loading work:', error);
        setMessage({ 
          type: 'error', 
          text: 'Eroare la încărcarea lucrării.' 
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      loadWork();
    }
  }, [id]);


  if (isLoading) {
    return (
      <StandardPageLayout 
        title="Editează lucrarea"
        subtitle="Se încarcă datele..."
        icon="fas fa-book"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Lucrări', to: '/lucrari' },
          { label: 'Editează', to: null }
        ]}
        showBackButton={true}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-12">
            <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
            <p className="text-gray-600">Se încarcă datele lucrării...</p>
          </div>
        </div>
      </StandardPageLayout>
    );
  }
  
  if (!work && !isLoading && message?.type === 'error') {
    return (
      <StandardPageLayout 
        title="Editează lucrarea"
        subtitle="Eroare"
        icon="fas fa-book"
        breadcrumbs={[
          { label: 'Acasă', to: '/' },
          { label: 'Lucrări', to: '/lucrari' },
          { label: 'Editează', to: null }
        ]}
        showBackButton={true}
      >        <div className="text-center py-12">
          <i className="fas fa-exclamation-triangle text-3xl text-red-400 mb-4"></i>
          <p className="text-red-600 mb-4">{message.text}</p>
          <button
            onClick={() => navigate('/lucrari')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Înapoi la lucrări
          </button>
        </div>
      </StandardPageLayout>
    );
  }
  return (
    <StandardPageLayout 
      title={work?.data ? `Editează lucrarea: ${work.data.name_ro || work.data.title || 'Necunoscută'}` : 'Editează lucrare'}
      subtitle="Modificați informațiile lucrării"
      icon="fas fa-book"
      breadcrumbs={[
        { label: 'Acasă', to: '/' },
        { label: 'Lucrări', to: '/lucrari' },
        { label: work?.data ? (work.data.name_ro || work.data.title || 'Editează') : 'Editează', to: null }
      ]}
      showBackButton={true}
    >      <div className="space-y-6 sm:space-y-8">
        {/* Message display */}
        {message && (
          <div className={`mb-4 p-4 rounded-md flex items-center gap-2 ${
            message.type === 'success' 
              ? 'bg-green-100 border border-green-400 text-green-700' 
              : 'bg-red-100 border border-red-400 text-red-700'
          }`}>
            <i className={`fas ${message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}`}></i>
            {message.text}
          </div>
        )}        {/* Profile Header Card */}
        {work && (
          <StandardCard>
            <div className="relative">
              {/* Header Background */}
              <div className="relative h-24 sm:h-32 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 rounded-t-lg" style={{ 
                background: 'rgb(44, 82, 130)'
              }}>
                <div className="absolute inset-0 opacity-20" style={{ 
                  backgroundImage: 'url(/assets/images/pattern.png)',
                  backgroundRepeat: 'repeat',
                  backgroundSize: '120px',
                }}></div>
                
                {/* Book Icon */}
                <div className="absolute -bottom-8 sm:-bottom-12 left-4 sm:left-6 w-16 sm:w-24 h-16 sm:h-24 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white flex items-center justify-center">
                  <i className="fas fa-book text-2xl sm:text-4xl text-indigo-600"></i>
                </div>
                
                {/* Title and Author */}
                <div className="absolute bottom-2 sm:bottom-3 left-20 sm:left-32 right-4 sm:right-6 text-white">
                  <h1 className="text-lg sm:text-xl font-bold truncate">
                    {(currentData.name_ro || currentData.title || currentData.name_original || work.data?.name_ro || work.data?.title || work.data?.name_original) || 'Lucrare'}
                  </h1>
                  {(currentData.author_name || work.data?.author_name) && (
                    <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">
                      {currentData.author_name || work.data.author_name}
                    </p>
                  )}
                </div>
              </div>
              
              {/* Space for book icon */}
              <div className="h-8 sm:h-12"></div>
            </div>
          </StandardCard>
        )}

        {/* Work Details with Inline Editing */}
        {work && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
            {/* Left Column - Basic Information */}
            <div className="xl:col-span-1 space-y-4 sm:space-y-6">
              
              {/* Basic Information */}
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                  Informații de bază
                </h3>
                
                <div className="space-y-3 text-sm">
                  <EditableTextSection
                    title="Titlu (română)"
                    icon="fas fa-heading"
                    content={currentData.name_ro || currentData.title}
                    type="work"
                    entityId={currentData.id}
                    fieldName="name_ro"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este înregistrat titlul în română pentru această lucrare. Faceți clic pentru a adăuga conținut."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Titlu original"
                    icon="fas fa-language"
                    content={currentData.name_original}
                    type="work"
                    entityId={currentData.id}
                    fieldName="name_original"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu există titlu original pentru această lucrare."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Subtitlu"
                    icon="fas fa-heading"
                    content={currentData.subtitle}
                    type="work"
                    entityId={currentData.id}
                    fieldName="subtitle"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu există subtitlu pentru această lucrare."
                    compact={true}
                  />

                  <EditableDropdownSection
                    title="Categorie"
                    icon="fas fa-tags"
                    content={currentData.category_id}
                    options={categoryOptions}
                    placeholder="Selectează categoria..."
                    type="work"
                    entityId={currentData.id}
                    fieldName="category_id"
                    onContentUpdate={handleContentUpdate}
                  />
                  
                  <EditableDropdownSection
                    title="Limbă"
                    icon="fas fa-globe"
                    content={currentData.language}
                    options={languageOptions}
                    placeholder="Selectează limba..."
                    type="work"
                    entityId={currentData.id}
                    fieldName="language"
                    onContentUpdate={handleContentUpdate}
                  />

                  <EditableTextSection
                    title="Limba originală"
                    icon="fas fa-globe-americas"
                    content={currentData.original_language}
                    type="work"
                    entityId={currentData.id}
                    fieldName="original_language"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificată limba originală."
                    compact={true}
                  />

                  <EditableTextSection
                    title="An publicare"
                    icon="fas fa-calendar-alt"
                    content={currentData.publication_year}
                    type="work"
                    entityId={currentData.id}
                    fieldName="publication_year"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat anul publicării."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Editura"
                    icon="fas fa-building"
                    content={currentData.publisher}
                    type="work"
                    entityId={currentData.id}
                    fieldName="publisher"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificată editura."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Loc publicare"
                    icon="fas fa-map-marker-alt"
                    content={currentData.publication_place}
                    type="work"
                    entityId={currentData.id}
                    fieldName="publication_place"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat locul publicării."
                    compact={true}
                  />
                </div>
              </StandardCard>

              {/* External Links */}
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-external-link-alt text-indigo-500 mr-2"></i>
                  Referințe externe
                </h3>
                
                <div className="space-y-3 text-sm">
                  <EditableTextSection
                    title="Wikipedia"
                    icon="fab fa-wikipedia-w"
                    content={currentData.wikipedia_url}
                    type="work"
                    entityId={currentData.id}
                    fieldName="wikipedia_url"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat link-ul Wikipedia."
                    compact={true}
                  />

                  <EditableTextSection
                    title="IMDb"
                    icon="fas fa-film"
                    content={currentData.imdb_url}
                    type="work"
                    entityId={currentData.id}
                    fieldName="imdb_url"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat link-ul IMDb."
                    compact={true}
                  />

                  <EditableTextSection
                    title="Cinemagia"
                    icon="fas fa-video"
                    content={currentData.cinemagia_url}
                    type="work"
                    entityId={currentData.id}
                    fieldName="cinemagia_url"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Nu este specificat link-ul Cinemagia."
                    compact={true}
                  />
                </div>
              </StandardCard>
            </div>

            {/* Right Column - Detailed Information */}
            <div className="xl:col-span-2 space-y-4 sm:space-y-6">
              
              {/* Synopsis */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-file-alt text-indigo-500 mr-2"></i>
                  Sinopsis
                </h3>
                <EditableTextSection
                  content={currentData.synopsis}
                  type="work"
                  entityId={currentData.id}
                  fieldName="synopsis"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată o sinopsis pentru această lucrare."
                />
              </StandardCard>

              {/* Description */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>
                <EditableTextSection
                  content={currentData.description}
                  type="work"
                  entityId={currentData.id}
                  fieldName="description"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată o descriere pentru această lucrare."
                />
              </StandardCard>

              {/* English Description */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Descriere în engleză
                </h3>
                <EditableTextSection
                  content={currentData.short_desc_en || currentData.description_en}
                  type="work"
                  entityId={currentData.id}
                  fieldName="short_desc_en"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrată descrierea în engleză pentru această lucrare."
                />
              </StandardCard>

              {/* Historical Context */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-history text-indigo-500 mr-2"></i>
                  Context istoric
                </h3>
                <EditableTextSection
                  content={currentData.historical_context}
                  type="work"
                  entityId={currentData.id}
                  fieldName="historical_context"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu este înregistrat contextul istoric pentru această lucrare."
                />
              </StandardCard>

              {/* Notable Quotes */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-quote-left text-indigo-500 mr-2"></i>
                  Citate notabile
                </h3>
                <EditableTextSection
                  content={currentData.notable_quotes}
                  type="work"
                  entityId={currentData.id}
                  fieldName="notable_quotes"
                  onContentUpdate={handleContentUpdate}              
                  placeholder="Nu sunt înregistrate citate notabile pentru această lucrare."
                />
              </StandardCard>

              {/* Reviews */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-comment-dots text-indigo-500 mr-2"></i>
                  Recenzii
                </h3>
                <EditableTextSection              
                  content={currentData.reviews}
                  type="work"
                  entityId={currentData.id}
                  fieldName="reviews"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate recenzii pentru această lucrare."
                />
              </StandardCard>

              {/* Adaptations */}
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-film text-indigo-500 mr-2"></i>
                  Adaptări
                </h3>
                <EditableTextSection
                  content={currentData.adaptations}
                  type="work"
                  entityId={currentData.id}
                  fieldName="adaptations"
                  onContentUpdate={handleContentUpdate}
                  placeholder="Nu sunt înregistrate adaptări pentru această lucrare."
                />              </StandardCard>
            </div>
          </div>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default EditWorkPage;
