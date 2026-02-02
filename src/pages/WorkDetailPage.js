import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import ImageLightbox from '../components/common/ImageLightbox';
import { useAuth } from '../context/AuthContext';
import apiClient from '../services/apiClient';
import externalImageService from '../services/externalImageService';
import { cleanText, stripHtml } from '../utils/htmlUtils';

// DetailCard Component
const DetailCard = ({ title, icon, children, className = '' }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${className}`}>
    {title && (
      <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-purple-50 to-white">
        <h3 className="text-base font-semibold text-gray-800 flex items-center">
          {icon && <i className={`${icon} text-purple-500 mr-2`}></i>}
          {title}
        </h3>
      </div>
    )}
    <div className="p-5">
      {children}
    </div>
  </div>
);

// InfoItem Component for displaying key-value pairs
const InfoItem = ({ label, value, icon }) => {
  if (!value || (typeof value === 'string' && !value.trim())) return null;
  
  return (
    <div className="flex items-start gap-3 py-2">
      {icon && <i className={`${icon} text-purple-400 mt-1 w-5 text-center`}></i>}
      <div className="flex-1">
        <span className="text-gray-500 text-sm">{label}:</span>
        <span className="ml-2 text-gray-800">{cleanText(value)}</span>
      </div>
    </div>
  );
};

// RichTextSection for displaying HTML content
const RichTextSection = ({ title, content }) => {
  if (!content || (typeof content === 'string' && !stripHtml(content).trim())) return null;
  
  return (
    <div className="mb-6">
      <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
        <i className="fas fa-paragraph text-purple-400 mr-2"></i>
        {title}
      </h4>
      <div 
        className="prose prose-sm max-w-none text-gray-600"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    </div>
  );
};

const WorkDetailPage = () => {
  const { id } = useParams();
  const { canManageContent } = useAuth();
  
  const [work, setWork] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    const fetchWork = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get(`/works/${id}`);
        const workData = response.data?.data || response.data;
        console.log('📚 Work data loaded:', workData);
        setWork(workData);

        // Load gallery
        try {
          const galleryResponse = await apiClient.get(`/images/gallery/work/${id}`);
          const g = galleryResponse?.data;
          let images = [];
          if (g?.success && Array.isArray(g.images)) images = g.images;
          else if (Array.isArray(g)) images = g;
          else if (Array.isArray(g?.data)) images = g.data;
          setGallery(images);
        } catch (err) {
          console.warn('Could not load gallery:', err);
        }

        // Load related productions
        try {
          const prodResponse = await apiClient.get(`/works/${id}/productions`);
          const prods = prodResponse.data?.data || prodResponse.data || [];
          console.log('📚 Related productions:', prods);
          setRelatedProductions(Array.isArray(prods) ? prods : []);
        } catch (err) {
          console.warn('Could not load related productions:', err);
        }

        // Load related persons (authors, etc.)
        try {
          const personsResponse = await apiClient.get(`/works/${id}/persons`);
          const persons = personsResponse.data?.data || personsResponse.data || [];
          console.log('📚 Related persons:', persons);
          setRelatedPersons(Array.isArray(persons) ? persons : []);
        } catch (err) {
          console.warn('Could not load related persons:', err);
        }

      } catch (err) {
        console.error('Error loading work:', err);
        setError('Nu s-a putut încărca lucrarea.');
      }
      setLoading(false);
    };

    if (id) fetchWork();
  }, [id]);

  const currentMainImage = useMemo(() => {
    if (work?.image_url) return { url: work.image_url };
    if (gallery.length > 0) {
      const first = gallery[0];
      return { url: first.url || `/api/files/${first.image_id}` };
    }
    return null;
  }, [work, gallery]);

  const lightboxImages = useMemo(() => {
    return gallery.map(img => ({
      url: img.url || img.image_url || `/api/files/${img.image_id}`,
      caption: img.caption || img.title || img.description || ''
    }));
  }, [gallery]);

  const openLightbox = (index) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Lucrări', to: '/lucrari' },
    { label: cleanText(work?.name_ro || work?.title || 'Lucrare'), to: null }
  ];

  if (loading) {
    return (
      <StandardPageLayout
        backgroundColor="bg-[#f7f8fa]"
        title="Lucrare"
        icon="fas fa-book"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <div className="text-center py-12">
          <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Se încarcă...</p>
        </div>
      </StandardPageLayout>
    );
  }

  if (error || !work) {
    return (
      <StandardPageLayout
        backgroundColor="bg-[#f7f8fa]"
        title="Eroare"
        icon="fas fa-book"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <div className="text-center py-12">
          <i className="fas fa-exclamation-triangle text-3xl text-red-400 mb-4"></i>
          <p className="text-red-600">{error || 'Lucrarea nu a fost găsită.'}</p>
        </div>
      </StandardPageLayout>
    );
  }
  // Get author name - check multiple fields including computed_author from backend
  const authorName = work.computed_author || work.author || work.author_name || work.author_from_junction ||
    (relatedPersons.find(p => 
      p.role === 'author' || p.role === 'autor' || 
      p.role_type === 'author' || p.role_type === 'autor' ||
      (p.role && p.role.toLowerCase().includes('autor')) ||
      (p.role_type && p.role_type.toLowerCase().includes('autor'))
    )?.name) ||
    (relatedPersons.find(p => 
      p.role === 'author' || p.role === 'autor' || 
      p.role_type === 'author' || p.role_type === 'autor' ||
      (p.role && p.role.toLowerCase().includes('autor')) ||
      (p.role_type && p.role_type.toLowerCase().includes('autor'))
    )?.full_name) ||
    (relatedPersons.find(p => 
      p.role === 'author' || p.role === 'autor' || 
      p.role_type === 'author' || p.role_type === 'autor' ||
      (p.role && p.role.toLowerCase().includes('autor')) ||
      (p.role_type && p.role_type.toLowerCase().includes('autor'))
    ) ? `${relatedPersons.find(p => p.role === 'author' || p.role === 'autor' || p.role_type === 'author' || p.role_type === 'autor')?.first_name || ''} ${relatedPersons.find(p => p.role === 'author' || p.role === 'autor' || p.role_type === 'author' || p.role_type === 'autor')?.last_name || ''}`.trim() : '') ||
    // If no author role found but we have related persons, use the first one as author
    (relatedPersons.length > 0 ? (relatedPersons[0].full_name || relatedPersons[0].name || `${relatedPersons[0].first_name || ''} ${relatedPersons[0].last_name || ''}`.trim()) : '');
  
  // Get author person for linking
  const authorPerson = relatedPersons.find(p => 
    p.role === 'author' || p.role === 'autor' || 
    p.role_type === 'author' || p.role_type === 'autor' ||
    (p.role && p.role.toLowerCase().includes('autor')) ||
    (p.role_type && p.role_type.toLowerCase().includes('autor'))
  ) || (relatedPersons.length > 0 ? relatedPersons[0] : null);
  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title={cleanText(work.name_ro || work.title || work.name_original || 'Lucrare')}
      subtitle={authorName ? `de ${authorName}` : undefined}
      icon="fas fa-book"
      breadcrumbs={breadcrumbs}
      hideTitle={true}
      headerActions={
        <div className="flex gap-2">
          {canManageContent() && (
            <Link
              to={`/admin/lucrari/${id}/edit`}
              className="inline-flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <i className="fas fa-edit mr-2"></i>
              Editează
            </Link>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Header Card with Image */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="relative">
            <div className="relative h-20 sm:h-24 rounded-t-lg" style={{ background: 'rgb(88, 28, 135)' }}>
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'url(/assets/images/pattern.png)', backgroundRepeat: 'repeat', backgroundSize: '120px' }}></div>
              <div className="absolute -bottom-12 sm:-bottom-14 left-4 sm:left-6 w-28 sm:w-32 h-36 sm:h-44 rounded-lg overflow-hidden border-4 border-white shadow-xl bg-white flex items-center justify-center">
                <img 
                  src={currentMainImage?.url || externalImageService.getFallbackImage('work')} 
                  alt={work.name_ro || work.title}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('work'); }}
                />
              </div>
              <div className="absolute bottom-2 left-36 sm:left-44 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold break-words leading-tight">
                  {cleanText(work.name_original || work.name_ro || work.title)}
                </h1>
                {authorName && (
                  <p className="text-purple-100 font-medium text-xs sm:text-sm mt-1">de {authorName}</p>
                )}
              </div>
            </div>
          </div>
          <div className="mt-14 sm:mt-16 px-4 sm:px-6 pb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
            {work.genre && (
              <span className="flex items-center gap-1">
                <i className="fas fa-tag text-purple-500 text-xs"></i>
                <span>{cleanText(work.genre)}</span>
              </span>
            )}
            {work.original_language && (
              <span className="flex items-center gap-1">
                <i className="fas fa-language text-purple-500 text-xs"></i>
                <span>{cleanText(work.original_language)}</span>
              </span>
            )}
            {(work.publication_year || work.year_written) && (
              <span className="flex items-center gap-1">
                <i className="fas fa-calendar text-purple-500 text-xs"></i>
                <span>{work.publication_year || work.year_written}</span>
              </span>
            )}
          </div>
        </div>        {/* Basic Information */}
        <DetailCard title="Informații de bază" icon="fas fa-info-circle">
          <div className="space-y-1">
            <InfoItem label="Titlu în română" value={work.name_ro || work.title} icon="fas fa-heading" />
            <InfoItem label="Titlu original" value={work.name_original || work.original_title} icon="fas fa-globe" />
            <InfoItem label="Titlu în engleză" value={work.name_en || work.english_title} icon="fas fa-flag-usa" />
            <InfoItem label="Subtitlu" value={work.subtitle || work.subtitle_ro} icon="fas fa-text-height" />
            
            {/* Author with link if person exists */}
            {authorName && (
              <div className="flex items-start gap-3 py-2">
                <i className="fas fa-user-edit text-purple-400 mt-1 w-5 text-center"></i>
                <div className="flex-1">
                  <span className="text-gray-500 text-sm">Autor:</span>
                  {authorPerson?.id || authorPerson?.person_id ? (
                    <Link 
                      to={`/persoane/${authorPerson.person_id || authorPerson.id}`}
                      className="ml-2 text-purple-600 hover:text-purple-800 hover:underline font-medium"
                    >
                      {cleanText(authorName)}
                    </Link>
                  ) : (
                    <span className="ml-2 text-gray-800">{cleanText(authorName)}</span>
                  )}
                </div>
              </div>
            )}
            
            <InfoItem label="Compozitor" value={work.composer} icon="fas fa-music" />
            <InfoItem label="Libretist" value={work.librettist} icon="fas fa-pen-fancy" />
            <InfoItem label="Gen" value={work.genre} icon="fas fa-tag" />
            <InfoItem label="Subgen" value={work.subgenre || work.sub_genre} icon="fas fa-tags" />
            <InfoItem label="Tip" value={work.type || work.work_type} icon="fas fa-layer-group" />
            <InfoItem label="Limba originală" value={work.original_language || work.language} icon="fas fa-language" />
            <InfoItem label="Categorie" value={work.category} icon="fas fa-folder" />
          </div>
        </DetailCard>        {/* Publication Details - only show if has data */}
        {(work.publisher || work.publication_year || work.year_published || work.publication_place || work.place_of_publication || work.city || work.country || work.pages || work.number_of_pages || work.isbn || work.issn) && (
        <DetailCard title="Detalii publicare" icon="fas fa-book-open">
          <div className="space-y-1">
            <InfoItem label="Editura" value={work.publisher} icon="fas fa-building" />
            <InfoItem label="An publicare" value={work.publication_year || work.year_published} icon="fas fa-calendar-alt" />
            <InfoItem label="Loc publicare" value={work.publication_place || work.place_of_publication} icon="fas fa-map-marker-alt" />
            <InfoItem label="Oraș" value={work.city} icon="fas fa-city" />
            <InfoItem label="Țară" value={work.country} icon="fas fa-flag" />
            <InfoItem label="Număr pagini" value={work.pages || work.number_of_pages} icon="fas fa-file-alt" />
            <InfoItem label="ISBN" value={work.isbn} icon="fas fa-barcode" />
            <InfoItem label="ISSN" value={work.issn} icon="fas fa-barcode" />
          </div>
        </DetailCard>
        )}        {/* Creation and Performance Info - only show if has data */}
        {(work.year_written || work.creation_year || work.premiere_year || work.first_performance_year || work.premiere_location || work.first_performance_location || work.acts_count || work.acts || work.number_of_acts || work.scenes_count || work.scenes || work.number_of_scenes || work.characters_count || work.number_of_characters || work.duration_minutes || work.duration) && (
        <DetailCard title="Date creație și reprezentații" icon="fas fa-calendar">
          <div className="space-y-1">
            <InfoItem label="An creație" value={work.year_written || work.creation_year} icon="fas fa-pen" />
            <InfoItem label="An premieră" value={work.premiere_year || work.first_performance_year} icon="fas fa-star" />
            <InfoItem label="Loc premieră" value={work.premiere_location || work.first_performance_location} icon="fas fa-map-pin" />
            <InfoItem label="Număr acte" value={work.acts_count || work.acts || work.number_of_acts} icon="fas fa-layer-group" />
            <InfoItem label="Număr scene" value={work.scenes_count || work.scenes || work.number_of_scenes} icon="fas fa-th" />
            <InfoItem label="Număr personaje" value={work.characters_count || work.number_of_characters} icon="fas fa-users" />
            <InfoItem label="Durată (minute)" value={work.duration_minutes || work.duration} icon="fas fa-clock" />
          </div>
        </DetailCard>
        )}

        {/* Content Sections */}
        {(work.short_desc || work.description || work.synopsis || work.plot_summary) && (
          <DetailCard title="Conținut" icon="fas fa-file-alt">
            <RichTextSection title="Descriere scurtă" content={work.short_desc || work.short_description} />
            <RichTextSection title="Descriere" content={work.description || work.description_ro} />
            <RichTextSection title="Sinopsis" content={work.synopsis || work.synopsis_ro} />
            <RichTextSection title="Rezumat intrigă" content={work.plot_summary} />
            <RichTextSection title="Personaje" content={work.characters} />
            <RichTextSection title="Teme principale" content={work.themes} />
          </DetailCard>
        )}

        {/* Analysis and Context */}
        {(work.historical_context || work.literary_analysis || work.cultural_impact) && (
          <DetailCard title="Analiză și context" icon="fas fa-microscope">
            <RichTextSection title="Context istoric" content={work.historical_context} />
            <RichTextSection title="Analiză literară" content={work.literary_analysis || work.analysis} />
            <RichTextSection title="Impact cultural" content={work.cultural_impact} />
            <RichTextSection title="Recepție critică" content={work.critical_reception || work.reception_impact} />
          </DetailCard>
        )}

        {/* Awards, Reviews, etc. */}
        {(work.awards || work.reviews || work.notable_quotes) && (
          <DetailCard title="Premii și recenzii" icon="fas fa-award">
            <RichTextSection title="Premii și distincții" content={work.awards} />
            <RichTextSection title="Recenzii" content={work.reviews} />
            <RichTextSection title="Citate notabile" content={work.notable_quotes} />
          </DetailCard>
        )}

        {/* Bibliography and References */}
        {(work.bibliography || work.adaptations || work.translation_history) && (
          <DetailCard title="Bibliografie și referințe" icon="fas fa-book-reader">
            <RichTextSection title="Bibliografie" content={work.bibliography} />
            <RichTextSection title="Adaptări" content={work.adaptations} />
            <RichTextSection title="Istoric traduceri" content={work.translation_history} />
            <RichTextSection title="Istoric reprezentații" content={work.performance_history} />
          </DetailCard>
        )}

        {/* External Links */}
        {(work.wikipedia_url || work.imdb_url || work.goodreads_url || work.official_website) && (
          <DetailCard title="Referințe externe" icon="fas fa-link">
            <div className="flex flex-wrap gap-3">
              {work.wikipedia_url && (
                <a href={work.wikipedia_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm text-gray-700 transition-colors">
                  <i className="fab fa-wikipedia-w mr-2"></i>Wikipedia
                </a>
              )}
              {work.imdb_url && (
                <a href={work.imdb_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-yellow-100 hover:bg-yellow-200 rounded-lg text-sm text-yellow-800 transition-colors">
                  <i className="fab fa-imdb mr-2"></i>IMDb
                </a>
              )}
              {work.goodreads_url && (
                <a href={work.goodreads_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-amber-100 hover:bg-amber-200 rounded-lg text-sm text-amber-800 transition-colors">
                  <i className="fab fa-goodreads mr-2"></i>Goodreads
                </a>
              )}
              {work.google_books_url && (
                <a href={work.google_books_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-blue-100 hover:bg-blue-200 rounded-lg text-sm text-blue-800 transition-colors">
                  <i className="fab fa-google mr-2"></i>Google Books
                </a>
              )}
              {work.amazon_url && (
                <a href={work.amazon_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-orange-100 hover:bg-orange-200 rounded-lg text-sm text-orange-800 transition-colors">
                  <i className="fab fa-amazon mr-2"></i>Amazon
                </a>
              )}
              {(work.official_website || work.website) && (
                <a href={work.official_website || work.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-purple-100 hover:bg-purple-200 rounded-lg text-sm text-purple-800 transition-colors">
                  <i className="fas fa-globe mr-2"></i>Site oficial
                </a>
              )}
              {work.digital_library_url && (
                <a href={work.digital_library_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-teal-100 hover:bg-teal-200 rounded-lg text-sm text-teal-800 transition-colors">
                  <i className="fas fa-book mr-2"></i>Bibliotecă digitală
                </a>
              )}
              {work.cinemagia_url && (
                <a href={work.cinemagia_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-red-100 hover:bg-red-200 rounded-lg text-sm text-red-800 transition-colors">
                  <i className="fas fa-film mr-2"></i>Cinemagia
                </a>
              )}
            </div>
          </DetailCard>
        )}

        {/* Notes */}
        {(work.notes || work.notes_ro) && (
          <DetailCard title="Note" icon="fas fa-sticky-note">
            <RichTextSection title="Note" content={work.notes || work.notes_ro} />
          </DetailCard>
        )}        {/* Gallery with Lightbox */}
        {gallery.length > 0 && (
          <DetailCard title={`Galerie foto (${gallery.length} imagini)`} icon="fas fa-images">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {gallery.map((image, index) => {
                const imageUrl = image.url || image.image_url || `/api/files/${image.image_id}`;
                return (
                  <div 
                    key={image.id || index}
                    className="aspect-square rounded-lg overflow-hidden bg-gray-100 cursor-pointer hover:ring-2 hover:ring-purple-400 transition-all group"
                    onClick={() => openLightbox(index)}
                  >
                    <img 
                      src={imageUrl}
                      alt={image.caption || image.title || `Imagine ${index + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('work'); }}
                    />
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-gray-500 mt-3 text-center">
              <i className="fas fa-hand-pointer mr-1"></i>
              Click pe imagine pentru a mări
            </p>
          </DetailCard>
        )}

        {/* Related Persons (Authors, etc.) */}
        {relatedPersons.length > 0 && (
          <DetailCard title="Persoane asociate" icon="fas fa-users">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedPersons.map((person, index) => (
                <Link 
                  key={person.id || index} 
                  to={`/persoane/${person.person_id || person.id}`}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-purple-50 transition-colors"
                >
                  <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center overflow-hidden">
                    {person.image_url ? (
                      <img src={person.image_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <i className="fas fa-user text-purple-400"></i>
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-gray-800">
                      {person.name || person.full_name || `${person.first_name || ''} ${person.last_name || ''}`.trim()}
                    </p>
                    <p className="text-sm text-purple-600">{person.role || person.role_type || 'Autor'}</p>
                  </div>
                </Link>
              ))}
            </div>
          </DetailCard>
        )}

        {/* Related Productions */}
        {relatedProductions.length > 0 && (
          <DetailCard title="Spectacole bazate pe această lucrare" icon="fas fa-theater-masks">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedProductions.map((prod, index) => (
                <Link 
                  key={prod.id || index} 
                  to={`/spectacole/${prod.id}`}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-indigo-50 transition-colors"
                >
                  <div className="w-16 h-20 rounded bg-indigo-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {prod.image_url ? (
                      <img src={prod.image_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <i className="fas fa-theater-masks text-indigo-400"></i>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 truncate">
                      {prod.title || prod.title_ro || prod.name_ro}
                    </p>
                    {prod.institution_name && (
                      <p className="text-sm text-gray-500 truncate">{prod.institution_name}</p>
                    )}
                    {prod.premiere_year && (
                      <p className="text-xs text-indigo-600">{prod.premiere_year}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </DetailCard>
        )}      </div>

      {/* Lightbox */}
      {lightboxOpen && lightboxImages.length > 0 && (
        <ImageLightbox
          images={lightboxImages}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxOpen(false)}
          onNavigate={setLightboxIndex}
        />
      )}
    </StandardPageLayout>
  );
};

export default WorkDetailPage;
