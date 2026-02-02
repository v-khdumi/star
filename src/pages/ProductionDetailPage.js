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
const InfoItem = ({ label, value, icon, link }) => {
  if (!value || (typeof value === 'string' && !value.trim())) return null;
  
  const content = (
    <div className="flex items-start gap-3 py-2">
      {icon && <i className={`${icon} text-indigo-400 mt-1 w-5 text-center`}></i>}
      <div className="flex-1">
        <span className="text-gray-500 text-sm">{label}:</span>
        <span className={`ml-2 ${link ? 'text-indigo-600 hover:text-indigo-800' : 'text-gray-800'}`}>
          {cleanText(value)}
        </span>
      </div>
    </div>
  );

  if (link) {
    return <Link to={link} className="block hover:bg-indigo-50 rounded -mx-2 px-2">{content}</Link>;
  }
  return content;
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

// Cast/Performance Item Component
const CastItem = ({ person, role, character }) => (
  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-indigo-50 transition-colors">
    <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden flex-shrink-0">
      {person?.image_url ? (
        <img src={person.image_url} alt="" className="w-full h-full object-cover" />
      ) : (
        <i className="fas fa-user text-indigo-400 text-sm"></i>
      )}
    </div>
    <div className="flex-1 min-w-0">
      <p className="font-medium text-gray-800 text-sm truncate">
        {person?.name || person?.full_name || `${person?.first_name || ''} ${person?.last_name || ''}`.trim() || 'Necunoscut'}
      </p>
      {(role || character) && (
        <p className="text-xs text-indigo-600 truncate">
          {character && <span className="font-medium">{character}</span>}
          {character && role && ' • '}
          {role && <span className="text-gray-500">{role}</span>}
        </p>
      )}
    </div>
    {person?.id && (
      <Link 
        to={`/persoane/${person.id}`} 
        className="text-indigo-500 hover:text-indigo-700 text-xs"
        title="Vezi profil"
      >
        <i className="fas fa-external-link-alt"></i>
      </Link>
    )}
  </div>
);

const ProductionDetailPage = () => {
  const { id } = useParams();
  const { canManageContent } = useAuth();
  
  const [production, setProduction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedWork, setRelatedWork] = useState(null);
  const [relatedInstitution, setRelatedInstitution] = useState(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    const fetchProduction = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get(`/productions/${id}`);
        const prodData = response.data?.data || response.data;
        console.log('🎭 Production data loaded:', prodData);
        setProduction(prodData);

        // Load gallery
        try {
          const galleryResponse = await apiClient.get(`/images/gallery/production/${id}`);
          const g = galleryResponse?.data;
          let images = [];
          if (g?.success && Array.isArray(g.images)) images = g.images;
          else if (Array.isArray(g)) images = g;
          else if (Array.isArray(g?.data)) images = g.data;
          console.log('🎭 Gallery loaded:', images);
          setGallery(images);
        } catch (err) {
          console.warn('Could not load gallery:', err);
        }

        // Load related persons (cast, crew)
        try {
          const personsResponse = await apiClient.get(`/productions/${id}/persons`);
          // Backend returns { success: true, persons: [...] }
          const persons = personsResponse.data?.persons || personsResponse.data?.data || personsResponse.data || [];
          console.log('🎭 Related persons raw:', personsResponse.data);
          console.log('🎭 Related persons parsed:', persons);
          console.log('🎭 Is array?', Array.isArray(persons));
          console.log('🎭 Length:', persons.length);
          if (persons.length > 0) {
            console.log('🎭 First person sample:', persons[0]);
            console.log('🎭 Source types:', persons.map(p => p.source_type));
          }
          setRelatedPersons(Array.isArray(persons) ? persons : []);
        } catch (err) {
          console.warn('Could not load related persons:', err);
          console.error('Full error details:', err.response?.data || err);
        }

        // Load related work if work_id exists
        if (prodData?.work_id) {
          try {
            const workResponse = await apiClient.get(`/works/${prodData.work_id}`);
            const workData = workResponse.data?.data || workResponse.data;
            console.log('🎭 Related work:', workData);
            setRelatedWork(workData);
          } catch (err) {
            console.warn('Could not load related work:', err);
          }
        }

        // Load related institution if institution_id exists
        if (prodData?.institution_id) {
          try {
            const instResponse = await apiClient.get(`/institutions/${prodData.institution_id}`);
            const instData = instResponse.data?.data || instResponse.data;
            console.log('🎭 Related institution:', instData);
            setRelatedInstitution(instData);
          } catch (err) {
            console.warn('Could not load related institution:', err);
          }
        }

      } catch (err) {
        console.error('Error loading production:', err);
        setError('Nu s-a putut încărca spectacolul.');
      }
      setLoading(false);
    };

    if (id) fetchProduction();
  }, [id]);

  const currentMainImage = useMemo(() => {
    if (production?.image_url) return { url: production.image_url };
    if (production?.poster_url) return { url: production.poster_url };
    if (production?.image) return { url: production.image };
    if (gallery.length > 0) {
      const first = gallery[0];
      return { url: first.url || first.image_url || `/api/files/${first.image_id}` };
    }
    return null;
  }, [production, gallery]);
  // Separate cast (actors) from crew (creative team)
  // Backend returns: source_type='cast' for actors, source_type='performance' for crew
  // cast_role contains the character name for actors
  const { cast, crew } = useMemo(() => {
    console.log('🎭 Separating cast/crew from relatedPersons:', relatedPersons.length);
    const castMembers = [];
    const crewMembers = [];
    
    relatedPersons.forEach(person => {
      console.log('👤 Processing person:', person.first_name, person.last_name, '- source_type:', person.source_type, '- role:', person.role);
      
      // Use source_type from backend to distinguish cast from crew
      if (person.source_type === 'cast') {
        console.log('  ✅ Added to CAST');
        castMembers.push(person);
      } else {
        // Also check role for 'actor' patterns as fallback
        const role = (person.role || person.role_type || person.function || '').toLowerCase();
        if (role.includes('actor') || role.includes('actri') || role.includes('interpret') || 
            person.cast_role || person.character_name || person.character) {
          console.log('  ✅ Added to CAST (fallback)');
          castMembers.push(person);
        } else {
          console.log('  ✅ Added to CREW');
          crewMembers.push(person);
        }
      }
    });
    
    console.log('🎭 Final separation: CAST =', castMembers.length, ', CREW =', crewMembers.length);
    return { cast: castMembers, crew: crewMembers };
  }, [relatedPersons]);

  // Parse cast from text field if exists
  const parsedCastFromText = useMemo(() => {
    const castText = production?.cast || production?.production_cast;
    if (!castText) return [];
    
    // Try to parse cast text (usually formatted as "Actor Name - Role" or similar)
    const lines = castText.split(/[\n;,]/).map(l => l.trim()).filter(Boolean);
    return lines.map(line => {
      const parts = line.split(/[-–:]/).map(p => p.trim());
      return {
        name: parts[0] || line,
        character: parts[1] || null
      };
    });
  }, [production]);

  // Get duration display
  const durationDisplay = useMemo(() => {
    if (production?.duration) return `${production.duration} minute`;
    if (production?.hours || production?.minutes) {
      const h = production.hours || 0;
      const m = production.minutes || 0;
      if (h && m) return `${h}h ${m}min`;
      if (h) return `${h} ore`;
      if (m) return `${m} minute`;
    }
    return null;
  }, [production]);

  // Check if creative team has any data
  const hasCreativeTeamData = useMemo(() => {
    if (!production) return false;
    return !!(
      production.director || 
      production.assistant_director || 
      production.scenographer || 
      production.costume_designer || 
      production.music_composer || 
      production.choreographer || 
      production.sound_designer || 
      production.lighting_designer || 
      production.video_designer || 
      production.dramaturg || 
      production.producer || 
      production.executive_producer ||
      crew.length > 0
    );
  }, [production, crew]);

  // Check if cast/distribution has any data
  const hasCastData = useMemo(() => {
    return cast.length > 0 || parsedCastFromText.length > 0 || production?.cast || production?.production_cast;
  }, [cast, parsedCastFromText, production]);

  // Check if technical details have any data
  const hasTechnicalData = useMemo(() => {
    if (!production) return false;
    return !!(
      production.acts || 
      durationDisplay || 
      production.language || 
      production.age_restriction || 
      production.total_performances || 
      production.performances_count || 
      production.season || 
      production.premiere_hall || 
      production.venue || 
      production.city || 
      production.country
    );
  }, [production, durationDisplay]);

  // Gallery images for lightbox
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
    { label: 'Spectacole', to: '/spectacole' },
    { label: cleanText(production?.title_ro || production?.title || 'Spectacol'), to: null }
  ];

  if (loading) {
    return (
      <StandardPageLayout backgroundColor="bg-[#f7f8fa]" title="Spectacol" icon="fas fa-theater-masks" breadcrumbs={breadcrumbs} showBackButton={true}>
        <div className="text-center py-12">
          <i className="fas fa-spinner fa-spin text-3xl text-gray-400 mb-4"></i>
          <p className="text-gray-600">Se încarcă...</p>
        </div>
      </StandardPageLayout>
    );
  }

  if (error || !production) {
    return (
      <StandardPageLayout backgroundColor="bg-[#f7f8fa]" title="Eroare" icon="fas fa-theater-masks" breadcrumbs={breadcrumbs} showBackButton={true}>
        <div className="text-center py-12">
          <i className="fas fa-exclamation-triangle text-3xl text-red-400 mb-4"></i>
          <p className="text-red-600">{error || 'Spectacolul nu a fost găsit.'}</p>
        </div>
      </StandardPageLayout>
    );
  }

  const title = production.title_ro || production.title || production.name_ro || production.name_original || 'Spectacol';
  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title={cleanText(title)}
      subtitle={production.premiere_year ? `Premiera: ${production.premiere_year}` : undefined}
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      hideTitle={true}
      headerActions={
        <div className="flex gap-2">
          {canManageContent() && (
            <Link
              to={`/admin/spectacole/${id}/edit`}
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
        {/* Header Card with Gradient Banner */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="relative">
            {/* Gradient Banner */}
            <div className="relative h-24 sm:h-32 rounded-t-lg" style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' }}>
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'url(/assets/images/pattern.png)', backgroundRepeat: 'repeat', backgroundSize: '120px' }}></div>
              
              {/* Poster thumbnail */}
              <div 
                className="absolute -bottom-10 sm:-bottom-12 left-4 sm:left-6 w-24 sm:w-28 h-24 sm:h-28 rounded-xl overflow-hidden border-4 border-white shadow-xl bg-white flex items-center justify-center cursor-pointer hover:ring-4 hover:ring-indigo-200 transition-all"
                onClick={() => currentMainImage && openLightbox(0)}
              >
                {currentMainImage ? (
                  <img 
                    src={currentMainImage.url} 
                    alt={title}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('production'); }}
                  />
                ) : (
                  <i className="fas fa-theater-masks text-4xl text-indigo-300"></i>
                )}
              </div>
              
              {/* Title overlay */}
              <div className="absolute bottom-2 left-32 sm:left-40 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold break-words leading-tight">{cleanText(title)}</h1>
                {production.name_original && production.name_original !== title && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm mt-1 italic">
                    {cleanText(production.name_original)}
                  </p>
                )}
              </div>
            </div>
          </div>
            {/* Quick info tags */}
          <div className="mt-12 sm:mt-14 px-4 sm:px-6 pb-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
              {/* Institution */}
              {(relatedInstitution || production.institution_name) && (
                <Link to={`/institutii/${production.institution_id}`} className="flex items-center gap-1 hover:text-indigo-700">
                  <i className="fas fa-building text-indigo-500 text-xs"></i>
                  <span>{relatedInstitution?.name || production.institution_name}</span>
                </Link>
              )}
              {/* Premiere */}
              {(production.premiere_date || production.premiere_year) && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-calendar-star text-indigo-500 text-xs"></i>
                  <span>Premiera: {production.premiere_date || production.premiere_year}</span>
                </span>
              )}
              {/* Director */}
              {production.director && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-user-tie text-indigo-500 text-xs"></i>
                  <span>Regia: {cleanText(production.director)}</span>
                </span>
              )}
              {/* Duration */}
              {durationDisplay && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-clock text-indigo-500 text-xs"></i>
                  <span>{durationDisplay}</span>
                </span>
              )}
              {/* Genre */}
              {production.genre && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-tag text-indigo-500 text-xs"></i>
                  <span>{cleanText(production.genre)}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Additional Info Card */}
        <DetailCard title="Detalii spectacol" icon="fas fa-info-circle">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {/* Work/Piesa */}
            {(relatedWork || production.work_id) && (
              <div className="flex items-center gap-2">
                <i className="fas fa-book text-purple-500 w-5"></i>
                <span className="text-gray-600">Lucrarea:</span>
                <Link to={`/lucrari/${production.work_id}`} className="text-purple-600 hover:underline font-medium">
                  {relatedWork?.name_ro || relatedWork?.title || `Lucrare #${production.work_id}`}
                </Link>
              </div>
            )}

            {/* Acts */}
            {production.acts && (
              <div className="flex items-center gap-2">
                <i className="fas fa-layer-group text-amber-500 w-5"></i>
                <span className="text-gray-600">Acte:</span>
                <span className="font-medium">{production.acts}</span>
              </div>
            )}

            {/* Venue */}
            {(production.venue || production.premiere_venue) && (
              <div className="flex items-center gap-2">
                <i className="fas fa-map-marker-alt text-red-500 w-5"></i>
                <span className="text-gray-600">Loc:</span>
                <span className="font-medium">{cleanText(production.venue || production.premiere_venue)}</span>
              </div>
            )}

            {/* Production Type */}
            {production.production_type && (
              <div className="flex items-center gap-2">
                <i className="fas fa-theater-masks text-indigo-500 w-5"></i>
                <span className="text-gray-600">Tip:</span>
                <span className="font-medium">{production.production_type}</span>
              </div>
            )}

            {/* Season */}
            {production.season && (
              <div className="flex items-center gap-2">
                <i className="fas fa-calendar-alt text-purple-500 w-5"></i>
                <span className="text-gray-600">Sezon:</span>
                <span className="font-medium">{production.season}</span>
              </div>
            )}

            {/* Country */}
            {production.country && (
              <div className="flex items-center gap-2">
                <i className="fas fa-globe text-teal-500 w-5"></i>
                <span className="text-gray-600">Țara:</span>
                <span className="font-medium">{production.country}</span>
              </div>
            )}
          </div>
        </DetailCard>

        {/* Related Work Card - Show more details about the literary work */}
        {relatedWork && (
          <DetailCard title="Lucrarea" icon="fas fa-book">
            <div className="flex items-start gap-4">
              <div className="w-20 h-28 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                {relatedWork.image_url ? (
                  <img src={relatedWork.image_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <i className="fas fa-book text-purple-400 text-2xl"></i>
                )}
              </div>
              <div className="flex-1">
                <Link to={`/lucrari/${relatedWork.id}`} className="text-lg font-semibold text-purple-700 hover:text-purple-900 hover:underline">
                  {cleanText(relatedWork.name_ro || relatedWork.title || relatedWork.name_original)}
                </Link>
                {relatedWork.author && (
                  <p className="text-gray-600 mt-1">
                    <i className="fas fa-user-edit mr-2 text-purple-400"></i>
                    de {cleanText(relatedWork.author)}
                  </p>
                )}
                {relatedWork.genre && (
                  <p className="text-gray-500 text-sm mt-1">
                    <i className="fas fa-tag mr-2 text-purple-400"></i>
                    {cleanText(relatedWork.genre)}
                  </p>
                )}
                {relatedWork.publication_year && (
                  <p className="text-gray-500 text-sm">
                    <i className="fas fa-calendar mr-2 text-purple-400"></i>
                    Publicat: {relatedWork.publication_year}
                  </p>
                )}
              </div>
            </div>
          </DetailCard>
        )}

        {/* Creative Team - only show if has data */}
        {hasCreativeTeamData && (
          <DetailCard title="Echipa de creație" icon="fas fa-users-cog">
            {/* Static fields from production table */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InfoItem label="Regia" value={production.director} icon="fas fa-user-tie" />
              <InfoItem label="Regia asistent" value={production.assistant_director} icon="fas fa-user" />
              <InfoItem label="Scenografia" value={production.scenographer} icon="fas fa-palette" />
              <InfoItem label="Costume" value={production.costume_designer} icon="fas fa-tshirt" />
              <InfoItem label="Muzica" value={production.music_composer} icon="fas fa-music" />
              <InfoItem label="Coregrafie" value={production.choreographer} icon="fas fa-shoe-prints" />
              <InfoItem label="Sunet" value={production.sound_designer} icon="fas fa-volume-up" />
              <InfoItem label="Lumini" value={production.lighting_designer} icon="fas fa-lightbulb" />
              <InfoItem label="Video" value={production.video_designer} icon="fas fa-video" />
              <InfoItem label="Dramaturg" value={production.dramaturg} icon="fas fa-pen-fancy" />
              <InfoItem label="Producător" value={production.producer} icon="fas fa-film" />
              <InfoItem label="Producător executiv" value={production.executive_producer} icon="fas fa-briefcase" />
            </div>
            
            {/* Crew from related persons (performance table) */}
            {crew.length > 0 && (
              <div className={`${(production.director || production.scenographer || production.costume_designer) ? 'mt-4 pt-4 border-t border-gray-100' : ''}`}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {crew.map((person, index) => (
                    <CastItem 
                      key={person.id || index} 
                      person={person} 
                      role={person.role || person.role_type || person.function}
                    />
                  ))}
                </div>
              </div>
            )}
          </DetailCard>
        )}{/* Cast/Distribution - only show if has data */}
        {hasCastData && (
          <DetailCard title="Distribuția" icon="fas fa-users">
            {/* Cast from related persons (database) */}
            {cast.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {cast.map((person, index) => (
                  <CastItem 
                    key={person.id || index} 
                    person={person} 
                    role={person.role || person.role_type}
                    character={person.cast_role || person.character_name || person.character}
                  />
                ))}
              </div>
            )}

            {/* Cast from text field */}
            {parsedCastFromText.length > 0 && (
              <div className={cast.length > 0 ? 'mt-4 pt-4 border-t border-gray-100' : ''}>
                <h4 className="text-sm font-semibold text-gray-700 mb-3">
                  {cast.length > 0 ? 'Distribuție (din text):' : 'Distribuția:'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {parsedCastFromText.map((item, index) => (
                    <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded text-sm">
                      <i className="fas fa-user text-indigo-400"></i>
                      <span className="font-medium">{item.name}</span>
                      {item.character && (
                        <span className="text-gray-500">- {item.character}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Raw cast/production_cast text if nothing parsed */}
            {cast.length === 0 && parsedCastFromText.length === 0 && (production.cast || production.production_cast) && (
              <div className="prose prose-sm max-w-none text-gray-600">
                <pre className="whitespace-pre-wrap font-sans text-sm">
                  {production.cast || production.production_cast}
                </pre>
              </div>
            )}
          </DetailCard>
        )}

        {/* Description & Synopsis */}
        {(production.description || production.description_ro || production.synopsis || production.synopsis_ro) && (
          <DetailCard title="Descriere și sinopsis" icon="fas fa-file-alt">
            <RichTextSection title="Descriere" content={production.description || production.description_ro} />
            <RichTextSection title="Sinopsis" content={production.synopsis || production.synopsis_ro} />
          </DetailCard>
        )}

        {/* Program Notes & Critical Analysis */}
        {(production.program_notes || production.program_notes_ro || production.critical_analysis || production.historical_context) && (
          <DetailCard title="Note de program și analiză" icon="fas fa-clipboard">
            <RichTextSection title="Note de program" content={production.program_notes || production.program_notes_ro} />
            <RichTextSection title="Context istoric" content={production.historical_context} />
            <RichTextSection title="Analiză critică" content={production.critical_analysis} />
          </DetailCard>
        )}

        {/* Bibliography */}
        {production.bibliography && (
          <DetailCard title="Bibliografie / Referințe critice" icon="fas fa-book-reader">
            <RichTextSection title="Bibliografie" content={production.bibliography} />
          </DetailCard>
        )}

        {/* Awards */}
        {production.awards && (
          <DetailCard title="Premii și distincții" icon="fas fa-award">
            <RichTextSection title="Premii" content={production.awards} />
          </DetailCard>
        )}

        {/* Technical Details - only show if has data */}
        {hasTechnicalData && (
          <DetailCard title="Detalii tehnice" icon="fas fa-cog">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InfoItem label="Număr de acte" value={production.acts} icon="fas fa-layer-group" />
              <InfoItem label="Durată" value={durationDisplay} icon="fas fa-clock" />
              <InfoItem label="Limba" value={production.language} icon="fas fa-language" />
              <InfoItem label="Restricție de vârstă" value={production.age_restriction} icon="fas fa-user-clock" />
              <InfoItem label="Total reprezentații" value={production.total_performances || production.performances_count} icon="fas fa-ticket-alt" />
              <InfoItem label="Sezon" value={production.season} icon="fas fa-calendar-alt" />
              <InfoItem label="Sala" value={production.premiere_hall || production.venue} icon="fas fa-door-open" />
              <InfoItem label="Oraș" value={production.city} icon="fas fa-city" />
              <InfoItem label="Țară" value={production.country} icon="fas fa-flag" />
            </div>
          </DetailCard>
        )}

        {/* Notes */}
        {(production.notes || production.notes_ro) && (
          <DetailCard title="Note" icon="fas fa-sticky-note">
            <RichTextSection title="Note" content={production.notes || production.notes_ro} />
          </DetailCard>
        )}

        {/* External Links */}
        {(production.wikipedia_url || production.imdb_url || production.trailer_url || production.official_site || production.website_url) && (
          <DetailCard title="Referințe externe" icon="fas fa-link">
            <div className="flex flex-wrap gap-3">
              {production.wikipedia_url && (
                <a href={production.wikipedia_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm text-gray-700 transition-colors">
                  <i className="fab fa-wikipedia-w mr-2"></i>Wikipedia
                </a>
              )}
              {production.imdb_url && (
                <a href={production.imdb_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-yellow-100 hover:bg-yellow-200 rounded-lg text-sm text-yellow-800 transition-colors">
                  <i className="fab fa-imdb mr-2"></i>IMDb
                </a>
              )}
              {production.trailer_url && (
                <a href={production.trailer_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-red-100 hover:bg-red-200 rounded-lg text-sm text-red-800 transition-colors">
                  <i className="fab fa-youtube mr-2"></i>Trailer
                </a>
              )}
              {(production.official_site || production.website_url || production.website) && (
                <a href={production.official_site || production.website_url || production.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-indigo-100 hover:bg-indigo-200 rounded-lg text-sm text-indigo-800 transition-colors">
                  <i className="fas fa-globe mr-2"></i>Site oficial
                </a>
              )}
              {production.facebook && (
                <a href={production.facebook} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-blue-100 hover:bg-blue-200 rounded-lg text-sm text-blue-800 transition-colors">
                  <i className="fab fa-facebook mr-2"></i>Facebook
                </a>
              )}
              {(production.instagram || production.instagram_url) && (
                <a href={production.instagram || production.instagram_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-pink-100 hover:bg-pink-200 rounded-lg text-sm text-pink-800 transition-colors">
                  <i className="fab fa-instagram mr-2"></i>Instagram
                </a>
              )}
            </div>
          </DetailCard>
        )}

        {/* Gallery - Improved display */}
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
                      onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('production'); }}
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
        )}        {/* Data Source Info */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-500">
          <p className="flex items-center flex-wrap gap-2">
            <i className="fas fa-info-circle text-gray-400"></i>
            <span>ID înregistrare: {production.id}</span>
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

export default ProductionDetailPage;



