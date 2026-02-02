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
      <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-white">
        <h3 className="text-base font-semibold text-gray-800 flex items-center">
          {icon && <i className={`${icon} text-indigo-500 mr-2`}></i>}
          {title}
        </h3>
      </div>
    )}
    <div className="p-5">
      {children}
    </div>
  </div>
);

// InfoItem Component
const InfoItem = ({ label, value, icon }) => {
  if (!value || (typeof value === 'string' && !value.trim())) return null;
  
  return (
    <div className="flex items-start gap-3 py-2">
      {icon && <i className={`${icon} text-indigo-400 mt-1 w-5 text-center`}></i>}
      <div className="flex-1">
        <span className="text-gray-500 text-sm">{label}:</span>
        <span className="ml-2 text-gray-800">{cleanText(value)}</span>
      </div>
    </div>
  );
};

// RichTextSection
const RichTextSection = ({ title, content }) => {
  if (!content || (typeof content === 'string' && !stripHtml(content).trim())) return null;
  
  return (
    <div className="mb-6">
      <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
        <i className="fas fa-paragraph text-indigo-400 mr-2"></i>
        {title}
      </h4>
      <div 
        className="prose prose-sm max-w-none text-gray-600"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    </div>
  );
};

const PersonDetailPage = () => {
  const { id } = useParams();
  const { canManageContent } = useAuth();
  
  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    const fetchPerson = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get(`/persons/${id}`);
        const personData = response.data?.data || response.data;
        console.log('👤 Person data loaded:', personData);
        setPerson(personData);

        // Load gallery
        try {
          const galleryResponse = await apiClient.get(`/images/gallery/person/${id}`);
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
          const prodResponse = await apiClient.get(`/persons/${id}/productions`);
          const prods = prodResponse.data?.data || prodResponse.data || [];
          setRelatedProductions(Array.isArray(prods) ? prods : []);
        } catch (err) {
          console.warn('Could not load related productions:', err);
        }

        // Load related works
        try {
          const worksResponse = await apiClient.get(`/persons/${id}/works`);
          const works = worksResponse.data?.data || worksResponse.data || [];
          setRelatedWorks(Array.isArray(works) ? works : []);
        } catch (err) {
          console.warn('Could not load related works:', err);
        }

      } catch (err) {
        console.error('Error loading person:', err);
        setError('Nu s-a putut încărca persoana.');
      }
      setLoading(false);
    };

    if (id) fetchPerson();
  }, [id]);

  const currentMainImage = useMemo(() => {
    if (person?.image_url) return { url: person.image_url };
    if (gallery.length > 0) {
      const first = gallery[0];
      return { url: first.url || `/api/files/${first.image_id}` };
    }
    return null;
  }, [person, gallery]);

  const fullName = useMemo(() => {
    if (!person) return 'Persoană';
    if (person.full_name) return person.full_name;
    if (person.name) return person.name;
    if (person.name_ro) return person.name_ro;
    const parts = [person.first_name, person.last_name].filter(Boolean);
    return parts.join(' ') || 'Persoană';
  }, [person]);

  const lifeDates = useMemo(() => {
    if (!person) return null;
    if (person.dates) return person.dates;
    const birth = person.birth_year || (person.birth_date ? new Date(person.birth_date).getFullYear() : null);
    const death = person.death_year || (person.death_date ? new Date(person.death_date).getFullYear() : null);
    if (birth && death) return `${birth} - ${death}`;
    if (birth) return `n. ${birth}`;
    return null;
  }, [person]);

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
    { label: 'Persoane', to: '/persoane' },
    { label: cleanText(fullName), to: null }
  ];

  if (loading) {
    return (
      <StandardPageLayout backgroundColor="bg-[#f7f8fa]" title="Persoană" icon="fas fa-user" breadcrumbs={breadcrumbs} showBackButton={true}>
        <div className="text-center py-12">
          <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Se încarcă...</p>
        </div>
      </StandardPageLayout>
    );
  }

  if (error || !person) {
    return (
      <StandardPageLayout backgroundColor="bg-[#f7f8fa]" title="Eroare" icon="fas fa-user" breadcrumbs={breadcrumbs} showBackButton={true}>
        <div className="text-center py-12">
          <i className="fas fa-exclamation-triangle text-3xl text-red-400 mb-4"></i>
          <p className="text-red-600">{error || 'Persoana nu a fost găsită.'}</p>
        </div>
      </StandardPageLayout>
    );
  }
  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title={cleanText(fullName)}
      hideTitle={true}
      breadcrumbs={breadcrumbs}
      headerActions={
        <div className="flex gap-2">
          {canManageContent() && (
            <Link
              to={`/admin/persoane/${id}/edit`}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <i className="fas fa-edit mr-2"></i>
              Editează
            </Link>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Header Card with Image - Clickable */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="relative">
            <div className="relative h-20 sm:h-24 rounded-t-lg" style={{ background: 'rgb(44, 82, 130)' }}>
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'url(/assets/images/pattern.png)', backgroundRepeat: 'repeat', backgroundSize: '120px' }}></div>
              <div 
                className="absolute -bottom-12 sm:-bottom-14 left-4 sm:left-6 w-28 sm:w-32 h-28 sm:h-32 rounded-full overflow-hidden border-4 border-white shadow-xl bg-white flex items-center justify-center cursor-pointer hover:ring-4 hover:ring-indigo-200 transition-all"
                onClick={() => currentMainImage && openLightbox(0)}
              >
                <img 
                  src={currentMainImage?.url || externalImageService.getFallbackImage('person')} 
                  alt={fullName}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('person'); }}
                />
              </div>
              <div className="absolute bottom-2 left-36 sm:left-44 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold break-words leading-tight">{cleanText(fullName)}</h1>
                {lifeDates && <p className="text-indigo-100 font-medium text-xs sm:text-sm mt-1">{lifeDates}</p>}
              </div>
            </div>
          </div>
          <div className="mt-14 sm:mt-16 px-4 sm:px-6 pb-4">
            {/* Quick info tags */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600 mb-3">
              {person.profession && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-briefcase text-indigo-500 text-xs"></i>
                  <span>{cleanText(person.profession)}</span>
                </span>
              )}
              {person.nationality && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-flag text-indigo-500 text-xs"></i>
                  <span>{cleanText(person.nationality)}</span>
                </span>
              )}
              {person.birth_place && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-map-marker-alt text-indigo-500 text-xs"></i>
                  <span>{cleanText(person.birth_place)}</span>
                </span>
              )}
            </div>
            
            {/* Name variants quick display */}
            {(person.stage_name || person.birth_name || person.other_names) && (
              <div className="pt-3 border-t border-gray-100">
                <p className="text-xs text-gray-500 mb-2">
                  <i className="fas fa-signature mr-1"></i>
                  Variante de nume:
                </p>
                <div className="flex flex-wrap gap-2">
                  {person.stage_name && (
                    <span className="inline-flex items-center px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs">
                      <i className="fas fa-star mr-1 text-purple-400"></i>
                      {cleanText(person.stage_name)}
                    </span>
                  )}
                  {person.birth_name && person.birth_name !== fullName && (
                    <span className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs">
                      <i className="fas fa-baby mr-1 text-blue-400"></i>
                      {cleanText(person.birth_name)}
                    </span>
                  )}
                  {person.other_names && (
                    <span className="inline-flex items-center px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs">
                      <i className="fas fa-list mr-1 text-indigo-400"></i>
                      {cleanText(person.other_names)}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>{/* Basic Information */}
        <DetailCard title="Informații de bază" icon="fas fa-info-circle">
          <div className="space-y-1">
            <InfoItem label="Nume complet" value={person.full_name} icon="fas fa-user" />
            <InfoItem label="Prenume" value={person.first_name} icon="fas fa-id-card" />
            <InfoItem label="Nume de familie" value={person.last_name} icon="fas fa-id-card" />
            <InfoItem label="Nume de naștere" value={person.birth_name} icon="fas fa-baby" />
            <InfoItem label="Nume de scenă" value={person.stage_name} icon="fas fa-star" />
            <InfoItem label="Alte nume / Variante" value={person.other_names} icon="fas fa-list" />
            <InfoItem label="Pseudonime" value={person.pseudonyms || person.aliases} icon="fas fa-mask" />
            <InfoItem label="Nume în alte limbi" value={person.name_en || person.name_ro} icon="fas fa-language" />
            <InfoItem label="Calificator" value={person.qualifier} icon="fas fa-tag" />
            <InfoItem label="Sex" value={person.sex || person.gender} icon="fas fa-venus-mars" />
            <InfoItem label="Naționalitate" value={person.nationality} icon="fas fa-flag" />
            <InfoItem label="Profesie" value={person.profession} icon="fas fa-briefcase" />
            <InfoItem label="Specializare" value={person.specialization} icon="fas fa-certificate" />
            <InfoItem label="Calificare" value={person.qualification} icon="fas fa-graduation-cap" />
          </div>
        </DetailCard>        {/* Name Variants Section - Highlighted */}
        {(person.other_names || person.birth_name || person.stage_name || person.name_en || person.pseudonyms || person.aliases || person.name_variants) && (
          <DetailCard title="Variante de nume" icon="fas fa-signature">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {person.name_variants && (
                <div className="p-3 bg-green-50 rounded-lg sm:col-span-2">
                  <p className="text-xs text-green-600 font-medium mb-1">
                    <i className="fas fa-users mr-1"></i>Variante de nume din baza de date
                  </p>
                  <p className="text-gray-800">{cleanText(person.name_variants)}</p>
                </div>
              )}
              {person.birth_name && (
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-xs text-blue-600 font-medium mb-1">
                    <i className="fas fa-baby mr-1"></i>Nume de naștere
                  </p>
                  <p className="text-gray-800 font-medium">{cleanText(person.birth_name)}</p>
                </div>
              )}
              {person.stage_name && (
                <div className="p-3 bg-purple-50 rounded-lg">
                  <p className="text-xs text-purple-600 font-medium mb-1">
                    <i className="fas fa-star mr-1"></i>Nume de scenă
                  </p>
                  <p className="text-gray-800 font-medium">{cleanText(person.stage_name)}</p>
                </div>
              )}
              {person.other_names && (
                <div className="p-3 bg-indigo-50 rounded-lg sm:col-span-2">
                  <p className="text-xs text-indigo-600 font-medium mb-1">
                    <i className="fas fa-list mr-1"></i>Alte variante de nume
                  </p>
                  <p className="text-gray-800">{cleanText(person.other_names)}</p>
                </div>
              )}
              {(person.pseudonyms || person.aliases) && (
                <div className="p-3 bg-pink-50 rounded-lg">
                  <p className="text-xs text-pink-600 font-medium mb-1">
                    <i className="fas fa-mask mr-1"></i>Pseudonime
                  </p>
                  <p className="text-gray-800">{cleanText(person.pseudonyms || person.aliases)}</p>
                </div>
              )}
              {person.name_en && person.name_en !== person.full_name && (
                <div className="p-3 bg-teal-50 rounded-lg">
                  <p className="text-xs text-teal-600 font-medium mb-1">
                    <i className="fas fa-globe mr-1"></i>Nume în engleză
                  </p>
                  <p className="text-gray-800">{cleanText(person.name_en)}</p>
                </div>
              )}
            </div>
          </DetailCard>
        )}        {/* Biographical dates - only show if has data */}
        {(person.dates || person.birth_date || person.birth_year || person.birth_place || person.death_date || person.death_year || person.death_place || person.countries_of_activity) && (
        <DetailCard title="Date biografice" icon="fas fa-calendar">
          <div className="space-y-1">
            <InfoItem label="Date (perioada)" value={person.dates} icon="fas fa-calendar-alt" />
            <InfoItem label="Data nașterii" value={person.birth_date} icon="fas fa-birthday-cake" />
            <InfoItem label="Anul nașterii" value={person.birth_year} icon="fas fa-calendar-alt" />
            <InfoItem label="Locul nașterii" value={person.birth_place} icon="fas fa-map-marker-alt" />
            <InfoItem label="Data decesului" value={person.death_date} icon="fas fa-cross" />
            <InfoItem label="Anul decesului" value={person.death_year} icon="fas fa-calendar-alt" />
            <InfoItem label="Locul decesului" value={person.death_place} icon="fas fa-map-marker-alt" />
            <InfoItem label="Țări de activitate" value={person.countries_of_activity} icon="fas fa-globe" />
          </div>
        </DetailCard>
        )}{/* Biography - only show if has data */}
        {(person.biography || person.short_biography || person.description || person.description_ro || person.biography_ro) && (
        <DetailCard title="Biografie" icon="fas fa-book">
          <RichTextSection title="Biografie scurtă" content={person.short_biography} />
          <RichTextSection title="Biografie" content={person.biography || person.biography_ro} />
          <RichTextSection title="Descriere" content={person.description || person.description_ro} />
        </DetailCard>
        )}        {/* Career - only show if has data */}
        {(person.education || person.career_highlights || person.achievements || person.awards || person.bibliography || person.notes || person.notes_ro) && (
        <DetailCard title="Carieră și realizări" icon="fas fa-award">
          <RichTextSection title="Educație" content={person.education} />
          <RichTextSection title="Realizări importante" content={person.career_highlights} />
          <RichTextSection title="Realizări" content={person.achievements} />
          <RichTextSection title="Premii și distincții" content={person.awards} />
          <RichTextSection title="Bibliografie" content={person.bibliography} />
          <RichTextSection title="Note" content={person.notes || person.notes_ro} />
        </DetailCard>
        )}

        {/* External Links */}
        {(person.wikipedia_url || person.imdb_url || person.cinemagia_url || person.website) && (
          <DetailCard title="Referințe externe" icon="fas fa-link">
            <div className="flex flex-wrap gap-3">
              {person.wikipedia_url && (
                <a href={person.wikipedia_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm text-gray-700 transition-colors">
                  <i className="fab fa-wikipedia-w mr-2"></i>Wikipedia
                </a>
              )}
              {person.imdb_url && (
                <a href={person.imdb_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-yellow-100 hover:bg-yellow-200 rounded-lg text-sm text-yellow-800 transition-colors">
                  <i className="fab fa-imdb mr-2"></i>IMDb
                </a>
              )}
              {person.cinemagia_url && (
                <a href={person.cinemagia_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-red-100 hover:bg-red-200 rounded-lg text-sm text-red-800 transition-colors">
                  <i className="fas fa-film mr-2"></i>Cinemagia
                </a>
              )}
              {person.digital_library_url && (
                <a href={person.digital_library_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-teal-100 hover:bg-teal-200 rounded-lg text-sm text-teal-800 transition-colors">
                  <i className="fas fa-book mr-2"></i>Bibliotecă digitală
                </a>
              )}
              {person.website && (
                <a href={person.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-indigo-100 hover:bg-indigo-200 rounded-lg text-sm text-indigo-800 transition-colors">
                  <i className="fas fa-globe mr-2"></i>Site oficial
                </a>
              )}
            </div>
          </DetailCard>
        )}

        {/* Gallery with Lightbox */}
        {gallery.length > 0 && (
          <DetailCard title={`Galerie foto (${gallery.length} imagini)`} icon="fas fa-images">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {gallery.map((image, index) => {
                const imageUrl = image.url || image.image_url || `/api/files/${image.image_id}`;
                return (
                  <div 
                    key={image.id || index}
                    className="aspect-square rounded-lg overflow-hidden bg-gray-100 cursor-pointer hover:ring-2 hover:ring-indigo-400 transition-all group"
                    onClick={() => openLightbox(index)}
                  >
                    <img 
                      src={imageUrl}
                      alt={image.caption || image.title || `Imagine ${index + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('person'); }}
                    />
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-gray-500 mt-3 text-center">
              <i className="fas fa-hand-pointer mr-1"></i>
              Click pe imagine pentru a mări
            </p>
          </DetailCard>        )}

        {/* Related Productions - Enhanced - only show if has data */}
        {relatedProductions.length > 0 && (
        <DetailCard title="Spectacole și roluri" icon="fas fa-theater-masks">
            <>
              <div className="text-sm text-gray-500 mb-4">
                Total: {relatedProductions.length} spectacol(e) asociate
              </div>
              <div className="space-y-3">
                {relatedProductions.map((prod, index) => (
                  <Link 
                    key={prod.id || prod.production_id || index}
                    to={`/spectacole/${prod.production_id || prod.id}`}
                    className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg hover:bg-indigo-50 transition-colors border border-gray-100 hover:border-indigo-200"
                  >
                    <div className="w-16 h-20 rounded bg-indigo-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {prod.image_url ? (
                        <img src={prod.image_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <i className="fas fa-theater-masks text-indigo-400 text-xl"></i>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800">
                        {prod.production_title || prod.title || prod.title_ro || prod.name_ro || 'Spectacol'}
                      </p>
                      
                      {/* Role/Function - IMPORTANT */}
                      {(prod.role || prod.character_name || prod.role_name || prod.function || prod.role_type) && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {(prod.role || prod.role_name || prod.role_type) && (
                            <span className="inline-flex items-center px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-xs font-medium">
                              <i className="fas fa-user-tag mr-1"></i>
                              {prod.role || prod.role_name || prod.role_type}
                            </span>
                          )}
                          {prod.character_name && (
                            <span className="inline-flex items-center px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                              <i className="fas fa-mask mr-1"></i>
                              Personaj: {prod.character_name}
                            </span>
                          )}
                          {prod.function && prod.function !== prod.role && (
                            <span className="inline-flex items-center px-2 py-1 bg-teal-100 text-teal-700 rounded text-xs font-medium">
                              <i className="fas fa-briefcase mr-1"></i>
                              {prod.function}
                            </span>
                          )}
                        </div>
                      )}
                      
                      {/* Institution */}
                      {prod.institution_name && (
                        <p className="text-gray-500 text-sm mt-2">
                          <i className="fas fa-building mr-1 text-gray-400"></i>
                          {prod.institution_name}
                        </p>
                      )}
                      
                      {/* Year */}
                      {(prod.premiere_year || prod.year) && (
                        <p className="text-xs text-gray-400 mt-1">
                          <i className="fas fa-calendar mr-1"></i>
                          {prod.premiere_year || prod.year}
                        </p>
                      )}
                      
                      {/* Notes about role */}
                      {prod.notes && (
                        <p className="text-xs text-gray-500 mt-1 italic">
                          {prod.notes}
                        </p>
                      )}
                    </div>                    <i className="fas fa-chevron-right text-gray-300 mt-2"></i>
                  </Link>
                ))}
              </div>
            </>
        </DetailCard>
        )}

        {/* Related Works */}
        {relatedWorks.length > 0 && (
          <DetailCard title="Lucrări" icon="fas fa-book">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedWorks.map((work, index) => (
                <Link 
                  key={work.id || work.work_id || index} 
                  to={`/lucrari/${work.work_id || work.id}`}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-purple-50 transition-colors"
                >
                  <div className="w-12 h-16 rounded bg-purple-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                    <i className="fas fa-book text-purple-400"></i>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 truncate">{work.title || work.name_ro || work.name_original}</p>
                    {work.role && <p className="text-sm text-purple-600">{work.role}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </DetailCard>
        )}        {/* Data Source Info */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-500">
          <p className="flex items-center flex-wrap gap-2">
            <i className="fas fa-info-circle text-gray-400"></i>
            <span>ID înregistrare: {person.id}</span>
          </p>
        </div>

        {/* Lightbox */}
        {lightboxOpen && lightboxImages.length > 0 && (
          <ImageLightbox
            images={lightboxImages}
            currentIndex={lightboxIndex}
            onClose={() => setLightboxOpen(false)}
            onNavigate={setLightboxIndex}
          />
        )}
      </div>
    </StandardPageLayout>
  );
};

export default PersonDetailPage;
