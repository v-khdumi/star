// Pagina de editare inline pentru lucrări cu design identic cu pagina de detalii
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StandardPageLayout from '../../components/layout/StandardPageLayout';
import StandardCard from '../../components/common/StandardCard';
import EditableTextSection from '../../components/common/EditableTextSection';
import SafeImage from '../../components/common/SafeImage';
import SocialShareButtons from '../../components/common/SocialShareButtons';
import StandardAlert from '../../components/common/StandardAlert';
import { useAuth } from '../../context/AuthContext';
import externalImageService from '../../services/externalImageService';
import apiClient from '../../services/apiClient';
import { cleanText } from '../../utils/htmlUtils';

const InlineEditWorkPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { canManageContent } = useAuth();
  
  // States
  const [work, setWork] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  
  // State for tracking current data updates
  const [editData, setEditData] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');

  // Handle content updates from EditableTextSection
  const handleContentUpdate = (fieldName, newContent) => {
    setEditData(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
    
    // Also update work state for immediate UI updates
    setWork(prev => ({
      ...prev,
      [fieldName]: newContent
    }));
  };

  // Data fetching
  useEffect(() => {
    const fetchWork = async () => {
      try {
        const res = await apiClient.get(`/works/${id}`);
        const workData = res?.data?.data || res?.data;
        
        if (workData) {
          setWork(workData);
          setEditData({ ...workData }); // Initialize edit data with work data
        }

      } catch (err) {
        setMessage({ type: 'error', text: 'Eroare la încărcarea detaliilor lucrării.' });
      }
      setLoading(false);
    };

    fetchWork();
  }, [id]);

  // Update editData when work changes
  useEffect(() => {
    if (work && Object.keys(editData).length === 0) {
      setEditData({ ...work });
    }
  }, [work, editData]);

  // Save changes
  const handleSave = async () => {
    if (!canManageContent()) return;
    
    setSaving(true);
    setError(null);
    try {
      await apiClient.put(`/works/${work.id}`, editData);
      setSuccess('Lucrarea a fost actualizată cu succes.');
      
      // Update work state with edited data
      setWork({ ...work, ...editData });
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess('');
      }, 5000);
    } catch (error) {
      console.error('Error updating work:', error);
      setError(error.response?.data?.message || error.message || 'Eroare la salvare.');
      
      setTimeout(() => {
        setError(null);
      }, 3000);
    }
    setSaving(false);
  };

  // Cancel changes
  const handleCancel = () => {
    setEditData({ ...work }); // Reset to original data
    navigate(`/lucrari/${id}`); // Navigate back to detail page
  };

  if (loading) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Lucrări', to: '/lucrari' },
      { label: 'Editează', to: null },
    ];
    
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Editează Lucrare" 
        subtitle="Încărcăm informațiile lucrării..."
        icon="fas fa-book"
        breadcrumbs={breadcrumbs}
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

  if (!work && !loading && message?.type === 'error') {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Lucrări', to: '/lucrari' },
      { label: 'Editează', to: null }
    ];
    
    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Editează Lucrare" 
        subtitle="Eroare"
        icon="fas fa-book"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <div className="text-center py-12">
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

  if (!work) {
    return null;
  }

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Lucrări', to: '/lucrari' },
    { label: cleanText(editData.title_ro || editData.title || editData.name_ro || 'Lucrare'), to: `/lucrari/${id}` },
    { label: 'Editează', to: null },
  ];

  return (
    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title={work ? `Editează lucrarea: ${cleanText(editData.title_ro || editData.title || editData.name_ro || 'Necunoscut')}` : 'Editează lucrare'}
      subtitle="Modificați informațiile lucrării"
      icon="fas fa-book"
      breadcrumbs={breadcrumbs}
      showBackButton={true}
    >
      <div className="space-y-6 sm:space-y-8">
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
        )}        {/* Success/Error Messages */}
        {success && (
          <StandardAlert type="success" className="mb-6">
            {success}
          </StandardAlert>
        )}
        {error && (
          <StandardAlert type="error" className="mb-6">
            {error}
          </StandardAlert>
        )}

        {/* Edit Mode Indicator */}
        <div className="mb-6">
          <StandardAlert type="info">
            <i className="fas fa-edit mr-2"></i>
            Mod editare activ - câmpurile sunt editabile. Faceți clic pe un câmp pentru a-l modifica.
          </StandardAlert>
        </div>

        {/* Profile Header Card - EDITABLE */}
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
              
              {/* Work Image */}
              <div className="absolute -bottom-16 sm:-bottom-20 left-4 sm:left-6 w-32 sm:w-40 h-40 sm:h-52 rounded-lg overflow-hidden border-4 border-white shadow-lg bg-white">
                <SafeImage 
                  src={editData.image_url || editData.image} 
                  alt={`Copertă pentru ${editData.title_ro || editData.title || editData.name_ro}`}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                  fallbackSrc={externalImageService.getFallbackImage('work')}
                  fallbackIcon={externalImageService.getFallbackIcon('work')}
                />
              </div>
              
              {/* Title and Author */}
              <div className="absolute bottom-2 sm:bottom-3 left-36 sm:left-48 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">
                  {cleanText(editData.title_ro || editData.title || editData.name_ro || 'Lucrare')}
                </h1>
                {editData.author && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">
                    de {editData.author}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="mt-20 sm:mt-24"></div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Quick Information - EDITABLE */}
          <div className="xl:col-span-1 space-y-4 sm:space-y-6">
            
            {/* Basic Information - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Informații de bază
              </h3>
              
              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-gray-500 font-medium mb-1">Titlu în română:</div>
                  <EditableTextSection
                    content={editData.title_ro || editData.title || editData.name_ro}
                    type="work"
                    entityId={editData.id}
                    fieldName="title_ro"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Titlul lucrării în română..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Titlu original:</div>
                  <EditableTextSection
                    content={editData.title_original || editData.name_original}
                    type="work"
                    entityId={editData.id}
                    fieldName="title_original"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Titlul original al lucrării..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Titlu în engleză:</div>
                  <EditableTextSection
                    content={editData.title_en || editData.name_en || editData.english_title}
                    type="work"
                    entityId={editData.id}
                    fieldName="title_en"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Titlul lucrării în engleză..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Autor:</div>
                  <EditableTextSection
                    content={editData.author}
                    type="work"
                    entityId={editData.id}
                    fieldName="author"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Autorul lucrării..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Gen:</div>
                  <EditableTextSection
                    content={editData.genre}
                    type="work"
                    entityId={editData.id}
                    fieldName="genre"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Genul lucrării..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Tip lucrare:</div>
                  <EditableTextSection
                    content={editData.type}
                    type="work"
                    entityId={editData.id}
                    fieldName="type"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Tipul lucrării..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Limbă:</div>
                  <EditableTextSection
                    content={editData.language}
                    type="work"
                    entityId={editData.id}
                    fieldName="language"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Limba lucrării..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">An publicare:</div>
                  <input
                    type="number"
                    value={editData.publication_year || editData.publicationYear || ''}
                    onChange={(e) => handleContentUpdate('publication_year', e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                    max="2100"
                  />
                </div>
              </div>
            </StandardCard>
            
            {/* Publication Details - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-book-open text-indigo-500 mr-2"></i>
                Detalii publicare
              </h3>
              
              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-gray-500 font-medium mb-1">Editura:</div>
                  <EditableTextSection
                    content={editData.publisher}
                    type="work"
                    entityId={editData.id}
                    fieldName="publisher"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Editura care a publicat lucrarea..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Loc publicare:</div>
                  <EditableTextSection
                    content={editData.publication_place || editData.publicationPlace}
                    type="work"
                    entityId={editData.id}
                    fieldName="publication_place"
                    onContentUpdate={handleContentUpdate}
                    placeholder="Locul publicării..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Număr pagini:</div>
                  <input
                    type="number"
                    value={editData.pages || ''}
                    onChange={(e) => handleContentUpdate('pages', e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">ISBN:</div>
                  <EditableTextSection
                    content={editData.isbn}
                    type="work"
                    entityId={editData.id}
                    fieldName="isbn"
                    onContentUpdate={handleContentUpdate}
                    placeholder="ISBN-ul lucrării..."
                  />
                </div>
              </div>
            </StandardCard>
            
            {/* External Links - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-link text-indigo-500 mr-2"></i>
                Link-uri externe
              </h3>
              
              <div className="space-y-3 text-sm">
                <div>
                  <div className="text-gray-500 font-medium mb-1">Wikipedia:</div>
                  <EditableTextSection
                    content={editData.wikipedia_url}
                    type="work"
                    entityId={editData.id}
                    fieldName="wikipedia_url"
                    onContentUpdate={handleContentUpdate}
                    placeholder="https://ro.wikipedia.org/..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">IMDb:</div>
                  <EditableTextSection
                    content={editData.imdb_url}
                    type="work"
                    entityId={editData.id}
                    fieldName="imdb_url"
                    onContentUpdate={handleContentUpdate}
                    placeholder="https://imdb.com/..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Goodreads:</div>
                  <EditableTextSection
                    content={editData.goodreads_url}
                    type="work"
                    entityId={editData.id}
                    fieldName="goodreads_url"
                    onContentUpdate={handleContentUpdate}
                    placeholder="https://goodreads.com/..."
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Google Books:</div>
                  <EditableTextSection
                    content={editData.google_books_url}
                    type="work"
                    entityId={editData.id}
                    fieldName="google_books_url"
                    onContentUpdate={handleContentUpdate}
                    placeholder="https://books.google.com/..."
                  />
                </div>
              </div>
            </StandardCard>

            {/* Social Share Section - NOT EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                Distribuie
              </h3>
              <SocialShareButtons 
                title={cleanText(editData.title_ro || editData.title || editData.name_ro || 'Lucrare')}
                subtitle={editData.author ? `de ${editData.author}` : editData.genre}
              />
            </StandardCard>
          </div>
          
          {/* Right Column - Detailed Information - EDITABLE */}
          <div className="xl:col-span-2 space-y-4 sm:space-y-6">

            {/* Description Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-file-alt text-indigo-500 mr-2"></i>
                Descriere
              </h3>
              <EditableTextSection
                content={editData.description}
                type="work"
                entityId={editData.id}
                fieldName="description"
                onContentUpdate={handleContentUpdate}
                placeholder="Descrierea lucrării..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Synopsis Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-scroll text-indigo-500 mr-2"></i>
                Sinopsis
              </h3>
              <EditableTextSection
                content={editData.synopsis}
                type="work"
                entityId={editData.id}
                fieldName="synopsis"
                onContentUpdate={handleContentUpdate}
                placeholder="Sinopsisul lucrării..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Characters Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-users text-indigo-500 mr-2"></i>
                Personaje
              </h3>
              <EditableTextSection
                content={editData.characters}
                type="work"
                entityId={editData.id}
                fieldName="characters"
                onContentUpdate={handleContentUpdate}
                placeholder="Descrierea personajelor din lucrare..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Themes Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-lightbulb text-indigo-500 mr-2"></i>
                Teme și motive
              </h3>
              <EditableTextSection
                content={editData.themes}
                type="work"
                entityId={editData.id}
                fieldName="themes"
                onContentUpdate={handleContentUpdate}
                placeholder="Temele și motivele din lucrare..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Analysis Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-microscope text-indigo-500 mr-2"></i>
                Analiză literară
              </h3>
              <EditableTextSection
                content={editData.literary_analysis || editData.literaryAnalysis || editData.analysis}
                type="work"
                entityId={editData.id}
                fieldName="literary_analysis"
                onContentUpdate={handleContentUpdate}
                placeholder="Analiza literară a lucrării..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Historical Context Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-history text-indigo-500 mr-2"></i>
                Context istoric
              </h3>
              <EditableTextSection
                content={editData.historical_context || editData.historicalContext}
                type="work"
                entityId={editData.id}
                fieldName="historical_context"
                onContentUpdate={handleContentUpdate}
                placeholder="Contextul istoric al lucrării..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Cultural Impact Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-globe text-indigo-500 mr-2"></i>
                Impact cultural
              </h3>
              <EditableTextSection
                content={editData.cultural_impact}
                type="work"
                entityId={editData.id}
                fieldName="cultural_impact"
                onContentUpdate={handleContentUpdate}
                placeholder="Impactul cultural al lucrării..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Awards Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-trophy text-indigo-500 mr-2"></i>
                Premii și recunoașteri
              </h3>
              <EditableTextSection
                content={editData.awards}
                type="work"
                entityId={editData.id}
                fieldName="awards"
                onContentUpdate={handleContentUpdate}
                placeholder="Premii și recunoașteri primite..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Performance Details Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
                Detalii de reprezentare
              </h3>
              
              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-gray-500 font-medium mb-1">An premieră:</div>
                  <input
                    type="number"
                    value={editData.premiere_year || editData.first_performance_year || ''}
                    onChange={(e) => handleContentUpdate('premiere_year', e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                    max="2100"
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Numărul de acte:</div>
                  <input
                    type="number"
                    value={editData.acts_count || editData.actsCount || editData.acts || editData.number_of_acts || ''}
                    onChange={(e) => handleContentUpdate('acts_count', e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Numărul de scene:</div>
                  <input
                    type="number"
                    value={editData.scenes_count || editData.scenesCount || editData.scenes || editData.number_of_scenes || ''}
                    onChange={(e) => handleContentUpdate('scenes_count', e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Numărul de personaje:</div>
                  <input
                    type="number"
                    value={editData.characters_count || editData.charactersCount || editData.number_of_characters || ''}
                    onChange={(e) => handleContentUpdate('characters_count', e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                  />
                </div>
                
                <div>
                  <div className="text-gray-500 font-medium mb-1">Durata (minute):</div>
                  <input
                    type="number"
                    value={editData.duration_minutes || editData.durationMinutes || editData.duration || ''}
                    onChange={(e) => handleContentUpdate('duration_minutes', e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    min="0"
                  />
                </div>
              </div>
            </StandardCard>

            {/* Bibliography Section - EDITABLE */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-book text-indigo-500 mr-2"></i>
                Bibliografie
              </h3>
              <EditableTextSection
                content={editData.bibliography}
                type="work"
                entityId={editData.id}
                fieldName="bibliography"
                onContentUpdate={handleContentUpdate}
                placeholder="Resurse bibliografice și referințe..."
                isRichText={true}
                compact={false}
              />
            </StandardCard>

            {/* Administrative Information - EDITABLE but only for admins */}
            {canManageContent() && (
              <StandardCard>
                <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-cog text-indigo-500 mr-2"></i>
                  Informații administrative
                </h3>
                
                <div className="space-y-4 text-sm">
                  <div>
                    <div className="text-gray-500 font-medium mb-1">Note interne:</div>
                    <EditableTextSection
                      content={editData.notes}
                      type="work"
                      entityId={editData.id}
                      fieldName="notes"
                      onContentUpdate={handleContentUpdate}
                      placeholder="Note interne (vizibile doar pentru administratori)..."
                      isRichText={true}
                      compact={false}
                    />
                  </div>
                  
                  <div>
                    <div className="text-gray-500 font-medium mb-1">Stare activă:</div>
                    <select
                      value={editData.isActive ? 'true' : 'false'}
                      onChange={(e) => handleContentUpdate('isActive', e.target.value === 'true')}
                      className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="true">Activ</option>
                      <option value="false">Inactiv</option>
                    </select>
                  </div>
                </div>
              </StandardCard>
            )}
          </div>
        </div>
      </div>

      {/* Fixed bottom save bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 shadow-lg z-50">        <div className="max-w-7xl mx-auto flex justify-end items-center">
          <div className="flex gap-2">
            <button
              onClick={handleCancel}
              disabled={saving}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium rounded-md text-sm border border-gray-300 hover:border-gray-400 transition-colors disabled:opacity-50"
            >
              <i className="fas fa-times mr-1"></i>
              Anulează
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="shadow-md hover:shadow-lg transition-all duration-300 border border-green-700 bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-md text-sm disabled:opacity-50"
            >
              {saving ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-1"></i>
                  Salvând...
                </>
              ) : (
                <>
                  <i className="fas fa-save mr-1"></i>
                  Salvează modificările
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Add bottom padding to account for fixed save bar */}
      <div className="h-20"></div>
    </StandardPageLayout>
  );
};

export default InlineEditWorkPage;
