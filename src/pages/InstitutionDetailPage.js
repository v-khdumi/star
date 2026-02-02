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
      <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-teal-50 to-white">
        <h3 className="text-base font-semibold text-gray-800 flex items-center">
          {icon && <i className={`${icon} text-teal-500 mr-2`}></i>}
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
      {icon && <i className={`${icon} text-teal-400 mt-1 w-5 text-center`}></i>}
      <div className="flex-1">
        <span className="text-gray-500 text-sm">{label}:</span>
        <span className={`ml-2 ${link ? 'text-teal-600 hover:text-teal-800' : 'text-gray-800'}`}>
          {cleanText(String(value))}
        </span>
      </div>
    </div>
  );

  if (link) {
    return (
      <a href={link} target="_blank" rel="noopener noreferrer" className="block hover:bg-teal-50 rounded -mx-2 px-2">
        {content}
      </a>
    );
  }
  return content;
};

// RichTextSection
const RichTextSection = ({ title, content }) => {
  if (!content || (typeof content === 'string' && !stripHtml(content).trim())) return null;
  
  return (
    <div className="mb-6">
      <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
        <i className="fas fa-paragraph text-teal-400 mr-2"></i>
        {title}
      </h4>
      <div 
        className="prose prose-sm max-w-none text-gray-600"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    </div>
  );
};

const InstitutionDetailPage = () => {
  const { id } = useParams();
  const { canManageContent } = useAuth();
  
  const [institution, setInstitution] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [relatedProductions, setRelatedProductions] = useState([]);
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [loadingProductions, setLoadingProductions] = useState(false);  useEffect(() => {
    const fetchInstitution = async () => {
      console.log(`🏛️ [Frontend] Fetching institution ID: "${id}"`);
      
      if (!id) {
        setError('ID instituție invalid sau lipsă.');
        setLoading(false);
        return;
      }

      const numericId = parseInt(id, 10);
      if (isNaN(numericId) || numericId <= 0) {
        setError(`ID instituție invalid: "${id}".`);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      
      try {
        // Load main institution data - with 15s timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);
        
        const response = await apiClient.get(`/institutions/${numericId}`, {
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        
        const instData = response.data?.data || response.data;
        
        if (!instData || !instData.id) {
          throw new Error('Datele instituției nu au fost găsite.');
        }
        
        console.log(`🏛️ [Frontend] Loaded: ${instData.name}`);
        setInstitution(instData);
        setLoading(false);

        // Load related data AFTER main data is loaded (non-blocking)
        loadProductions(numericId);
        loadGallery(numericId);
        loadPersons(numericId);

      } catch (err) {
        console.error('🏛️ [Frontend] Error:', err.message);
        
        if (err.name === 'AbortError' || err.code === 'ECONNABORTED') {
          setError('Timeout - serverul nu răspunde. Încercați din nou.');
        } else if (err.response?.status === 404) {
          setError(`Instituția cu ID ${numericId} nu există.`);
        } else if (err.response?.status === 500) {
          setError('Eroare de server.');
        } else {
          setError(err.message || 'Eroare la încărcare.');
        }
        setLoading(false);
      }
    };

    const loadGallery = async (instId) => {
      try {
        const response = await apiClient.get(`/images/gallery/institution/${instId}`);
        const g = response?.data;
        let images = [];
        if (g?.success && Array.isArray(g.images)) images = g.images;
        else if (Array.isArray(g)) images = g;
        else if (Array.isArray(g?.data)) images = g.data;
        setGallery(images);
      } catch (err) {
        // Silently fail for gallery
      }
    };

    const loadProductions = async (instId) => {
      setLoadingProductions(true);
      try {
        const response = await apiClient.get(`/institutions/${instId}/productions?limit=20`);
        const prods = response.data?.data || response.data || [];
        setRelatedProductions(Array.isArray(prods) ? prods : []);
      } catch (err) {
        // Silently fail
      }
      setLoadingProductions(false);
    };

    const loadPersons = async (instId) => {
      try {
        const response = await apiClient.get(`/institutions/${instId}/persons`);
        const persons = response.data?.data || response.data || [];
        setRelatedPersons(Array.isArray(persons) ? persons : []);
      } catch (err) {
        // Silently fail
      }
    };

    fetchInstitution();
  }, [id]);

  const currentMainImage = useMemo(() => {
    if (institution?.image_url) return { url: institution.image_url };
    if (institution?.logo_url) return { url: institution.logo_url };
    if (institution?.image) return { url: institution.image };
    if (gallery.length > 0) {
      const first = gallery[0];
      return { url: first.url || first.image_url || `/api/files/${first.image_id}` };
    }
    return null;
  }, [institution, gallery]);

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

  const institutionName = institution?.name || institution?.name_ro || institution?.full_name || 'Instituție';

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Instituții', to: '/institutii' },
    { label: cleanText(institutionName), to: null }
  ];

  // Loading state
  if (loading) {
    return (
      <StandardPageLayout
        backgroundColor="bg-[#f7f8fa]"
        title="Instituție"
        icon="fas fa-building"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <div className="text-center py-12">
          <i className="fas fa-spinner fa-spin text-3xl text-teal-400 mb-4"></i>
          <p className="text-gray-600">Se încarcă instituția...</p>
          <p className="text-gray-400 text-sm mt-2">ID: {id}</p>
        </div>
      </StandardPageLayout>
    );
  }
  // Error state
  if (error || !institution) {
    return (
      <StandardPageLayout
        backgroundColor="bg-[#f7f8fa]"
        title="Eroare"
        icon="fas fa-building"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <div className="text-center py-12">
          <i className="fas fa-exclamation-triangle text-5xl text-red-400 mb-4"></i>
          <p className="text-red-600 text-lg mb-4">{error || 'Instituția nu a fost găsită.'}</p>
          <div className="space-y-3">
            <p className="text-gray-500 text-sm">ID solicitat: <code className="bg-gray-200 px-2 py-1 rounded">{id}</code></p>
            
            {/* Debug info */}
            <div className="text-left max-w-md mx-auto bg-gray-100 rounded-lg p-4 text-xs">
              <p className="font-semibold text-gray-700 mb-2">Informații debug:</p>
              <ul className="space-y-1 text-gray-600">
                <li>• URL curent: <code>{window.location.href}</code></li>
                <li>• ID din URL: <code>{id}</code></li>
                <li>• ID numeric: <code>{parseInt(id, 10) || 'NaN'}</code></li>
              </ul>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-4">
              <button 
                onClick={() => window.location.reload()}
                className="inline-flex items-center px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition-colors text-sm"
              >
                <i className="fas fa-redo mr-2"></i>
                Încearcă din nou
              </button>
            </div>
          </div>
        </div>
      </StandardPageLayout>
    );
  }
  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title={cleanText(institutionName)}
      subtitle={institution.city ? `${institution.city}${institution.county ? `, ${institution.county}` : ''}` : undefined}
      icon="fas fa-building"
      breadcrumbs={breadcrumbs}
      hideTitle={true}
      headerActions={
        <div className="flex gap-2">
          {canManageContent() && (
            <Link
              to={`/admin/institutii/${id}/edit`}
              className="inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
            >
              <i className="fas fa-edit mr-2"></i>
              Editează
            </Link>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Header Card with Logo/Image */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="relative">
            <div className="relative h-24 sm:h-32 rounded-t-lg" style={{ background: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)' }}>
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'url(/assets/images/pattern.png)', backgroundRepeat: 'repeat', backgroundSize: '120px' }}></div>
              <div 
                className="absolute -bottom-10 sm:-bottom-12 left-4 sm:left-6 w-24 sm:w-28 h-24 sm:h-28 rounded-xl overflow-hidden border-4 border-white shadow-xl bg-white flex items-center justify-center cursor-pointer hover:ring-4 hover:ring-teal-200 transition-all"
                onClick={() => currentMainImage && openLightbox(0)}
              >
                {currentMainImage ? (
                  <img 
                    src={currentMainImage.url} 
                    alt={institutionName}
                    className="w-full h-full object-contain p-2"
                    onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('institution'); }}
                  />
                ) : (
                  <i className="fas fa-building text-4xl text-teal-300"></i>
                )}
              </div>
              <div className="absolute bottom-2 left-32 sm:left-40 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold break-words leading-tight">{cleanText(institutionName)}</h1>
                {(institution.short_name || institution.acronym) && institution.short_name !== institutionName && (
                  <p className="text-teal-100 font-medium text-xs sm:text-sm mt-1">
                    {institution.short_name || institution.acronym}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="mt-12 sm:mt-14 px-4 sm:px-6 pb-4">
            {/* Quick info tags */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
              {(institution.type || institution.institution_type) && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-tag text-teal-500 text-xs"></i>
                  <span>{cleanText(institution.type || institution.institution_type)}</span>
                </span>
              )}
              {institution.city && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-map-marker-alt text-teal-500 text-xs"></i>
                  <span>{cleanText(institution.city)}</span>
                </span>
              )}
              {(institution.founded_year || institution.founding_year) && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-calendar text-teal-500 text-xs"></i>
                  <span>Fondat: {institution.founded_year || institution.founding_year}</span>
                </span>
              )}
              {institution.productions_count > 0 && (
                <span className="flex items-center gap-1">
                  <i className="fas fa-theater-masks text-teal-500 text-xs"></i>
                  <span>{institution.productions_count} spectacole</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <DetailCard title="Informații de bază" icon="fas fa-info-circle">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
            <div className="space-y-1">
              <InfoItem label="Nume complet" value={institution.full_name || institution.name} icon="fas fa-building" />
              <InfoItem label="Nume scurt" value={institution.short_name} icon="fas fa-signature" />
              <InfoItem label="Acronim" value={institution.acronym} icon="fas fa-text-height" />
              <InfoItem label="Nume în engleză" value={institution.name_en} icon="fas fa-globe" />
              <InfoItem label="Tip" value={institution.type || institution.institution_type} icon="fas fa-tag" />
              <InfoItem label="Categorie" value={institution.category} icon="fas fa-folder" />
            </div>
            <div className="space-y-1">
              <InfoItem label="An fondare" value={institution.founded_year || institution.founding_year} icon="fas fa-calendar-alt" />
              <InfoItem label="Dată fondare" value={institution.founding_date} icon="fas fa-calendar-day" />
              <InfoItem label="An închidere" value={institution.closure_year} icon="fas fa-calendar-times" />
              <InfoItem label="Director" value={institution.director} icon="fas fa-user-tie" />
              <InfoItem label="Capacitate" value={institution.capacity || institution.number_of_seats} icon="fas fa-users" />
              <InfoItem label="Număr locuri" value={institution.number_of_seats} icon="fas fa-chair" />
            </div>
          </div>
        </DetailCard>

        {/* Contact Information */}
        <DetailCard title="Contact" icon="fas fa-address-book">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
            <div className="space-y-1">
              <InfoItem label="Adresă" value={institution.address} icon="fas fa-map-marker-alt" />
              <InfoItem label="Oraș" value={institution.city} icon="fas fa-city" />
              <InfoItem label="Județ" value={institution.county} icon="fas fa-map" />
              <InfoItem label="Regiune" value={institution.region} icon="fas fa-globe-europe" />
              <InfoItem label="Cod poștal" value={institution.postal_code} icon="fas fa-mail-bulk" />
              <InfoItem label="Țară" value={institution.country} icon="fas fa-flag" />
            </div>
            <div className="space-y-1">
              <InfoItem label="Telefon" value={institution.telephone || institution.phone} icon="fas fa-phone" link={institution.telephone ? `tel:${institution.telephone}` : undefined} />
              <InfoItem label="Fax" value={institution.fax} icon="fas fa-fax" />
              <InfoItem label="Email" value={institution.email} icon="fas fa-envelope" link={institution.email ? `mailto:${institution.email}` : undefined} />
              <InfoItem label="Website" value={institution.website} icon="fas fa-globe" link={institution.website} />
            </div>
          </div>
        </DetailCard>

        {/* Description and History */}
        {(institution.description || institution.description_ro || institution.history || institution.narrative) && (
          <DetailCard title="Descriere și istoric" icon="fas fa-book">
            <RichTextSection title="Descriere" content={institution.description || institution.description_ro} />
            <RichTextSection title="Istoric" content={institution.history} />
            <RichTextSection title="Narativ" content={institution.narrative || institution.narrative_en} />
          </DetailCard>
        )}

        {/* Mission and Vision */}
        {(institution.mission || institution.vision || institution.activities) && (
          <DetailCard title="Misiune și viziune" icon="fas fa-bullseye">
            <RichTextSection title="Misiune" content={institution.mission} />
            <RichTextSection title="Viziune" content={institution.vision} />
            <RichTextSection title="Activități" content={institution.activities} />
            <RichTextSection title="Programe speciale" content={institution.special_programs} />
          </DetailCard>
        )}

        {/* Achievements and Awards */}
        {(institution.achievements || institution.awards || institution.notable_productions) && (
          <DetailCard title="Realizări și premii" icon="fas fa-award">
            <RichTextSection title="Realizări" content={institution.achievements} />
            <RichTextSection title="Premii" content={institution.awards} />
            <RichTextSection title="Producții notabile" content={institution.notable_productions} />
          </DetailCard>
        )}

        {/* Facilities */}
        {(institution.facilities || institution.accreditation) && (
          <DetailCard title="Facilități" icon="fas fa-cogs">
            <RichTextSection title="Facilități" content={institution.facilities} />
            <RichTextSection title="Acreditare" content={institution.accreditation} />
          </DetailCard>
        )}

        {/* Social Media & External Links */}
        {(institution.website || institution.facebook || institution.facebook_url || institution.instagram || institution.instagram_url || 
          institution.youtube || institution.youtube_url || institution.twitter || institution.wikipedia_url || institution.digital_library_url) && (
          <DetailCard title="Link-uri și social media" icon="fas fa-link">
            <div className="flex flex-wrap gap-3">
              {institution.website && (
                <a href={institution.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-teal-100 hover:bg-teal-200 rounded-lg text-sm text-teal-800 transition-colors">
                  <i className="fas fa-globe mr-2"></i>Website
                </a>
              )}
              {(institution.facebook || institution.facebook_url) && (
                <a href={institution.facebook || institution.facebook_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-blue-100 hover:bg-blue-200 rounded-lg text-sm text-blue-800 transition-colors">
                  <i className="fab fa-facebook mr-2"></i>Facebook
                </a>
              )}
              {(institution.instagram || institution.instagram_url) && (
                <a href={institution.instagram || institution.instagram_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-pink-100 hover:bg-pink-200 rounded-lg text-sm text-pink-800 transition-colors">
                  <i className="fab fa-instagram mr-2"></i>Instagram
                </a>
              )}
              {(institution.youtube || institution.youtube_url) && (
                <a href={institution.youtube || institution.youtube_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-red-100 hover:bg-red-200 rounded-lg text-sm text-red-800 transition-colors">
                  <i className="fab fa-youtube mr-2"></i>YouTube
                </a>
              )}
              {institution.twitter && (
                <a href={institution.twitter} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-sky-100 hover:bg-sky-200 rounded-lg text-sm text-sky-800 transition-colors">
                  <i className="fab fa-twitter mr-2"></i>Twitter
                </a>
              )}
              {institution.wikipedia_url && (
                <a href={institution.wikipedia_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm text-gray-700 transition-colors">
                  <i className="fab fa-wikipedia-w mr-2"></i>Wikipedia
                </a>
              )}
              {institution.digital_library_url && (
                <a href={institution.digital_library_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-3 py-2 bg-amber-100 hover:bg-amber-200 rounded-lg text-sm text-amber-800 transition-colors">
                  <i className="fas fa-book mr-2"></i>Bibliotecă digitală
                </a>
              )}
            </div>
          </DetailCard>
        )}

        {/* Notes */}
        {(institution.notes || institution.notes_ro || institution.internal_notes) && (
          <DetailCard title="Note" icon="fas fa-sticky-note">
            <RichTextSection title="Note" content={institution.notes || institution.notes_ro} />
          </DetailCard>
        )}

        {/* Gallery */}
        {gallery.length > 0 && (
          <DetailCard title={`Galerie foto (${gallery.length} imagini)`} icon="fas fa-images">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {gallery.map((image, index) => {
                const imageUrl = image.url || image.image_url || `/api/files/${image.image_id}`;
                return (
                  <div 
                    key={image.id || index}
                    className="aspect-square rounded-lg overflow-hidden bg-gray-100 cursor-pointer hover:ring-2 hover:ring-teal-400 transition-all group"
                    onClick={() => openLightbox(index)}
                  >
                    <img 
                      src={imageUrl}
                      alt={image.caption || image.title || `Imagine ${index + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('institution'); }}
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
        )}        {/* Related Productions - only show if loading or has data */}
        {(loadingProductions || relatedProductions.length > 0) && (
        <DetailCard title="Spectacole" icon="fas fa-theater-masks">
          {loadingProductions ? (
            <div className="text-center py-8">
              <i className="fas fa-spinner fa-spin text-2xl text-teal-400 mb-2"></i>
              <p className="text-gray-500">Se încarcă spectacolele...</p>
            </div>
          ) : (
            <>
              <div className="text-sm text-gray-500 mb-4">
                Total: {institution.productions_count || relatedProductions.length} spectacol(e)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {relatedProductions.slice(0, 12).map((prod, index) => (
                  <Link 
                    key={prod.id || index} 
                    to={`/spectacole/${prod.id}`}
                    className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-teal-50 transition-colors border border-gray-100 hover:border-teal-200"
                  >
                    <div className="w-14 h-18 rounded bg-teal-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {prod.image_url || prod.poster_url ? (
                        <img src={prod.image_url || prod.poster_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <i className="fas fa-theater-masks text-teal-400"></i>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 text-sm line-clamp-2">
                        {prod.title || prod.title_ro || prod.name_ro || 'Spectacol'}
                      </p>
                      {prod.premiere_year && (
                        <p className="text-xs text-teal-600 mt-1">
                          <i className="fas fa-calendar mr-1"></i>{prod.premiere_year}
                        </p>
                      )}
                      {prod.director && (
                        <p className="text-xs text-gray-500 mt-1">
                          <i className="fas fa-user-tie mr-1"></i>{prod.director}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>              {relatedProductions.length > 12 && (
                <div className="text-center mt-4">
                  <Link 
                    to={`/spectacole?institution=${id}`}
                    className="inline-flex items-center px-4 py-2 bg-teal-100 text-teal-700 rounded-lg hover:bg-teal-200 transition-colors text-sm"
                  >
                    <i className="fas fa-list mr-2"></i>
                    Vezi toate cele {institution.productions_count || relatedProductions.length} spectacole
                  </Link>
                </div>
              )}
            </>
          )}
        </DetailCard>
        )}

        {/* Related Persons */}
        {relatedPersons.length > 0 && (
          <DetailCard title="Persoane asociate" icon="fas fa-users">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {relatedPersons.map((person, index) => (
                <Link 
                  key={person.id || index} 
                  to={`/persoane/${person.id}`}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-teal-50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center overflow-hidden">
                    {person.image_url ? (
                      <img src={person.image_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <i className="fas fa-user text-teal-400 text-sm"></i>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 text-sm truncate">
                      {person.name || person.full_name || `${person.first_name || ''} ${person.last_name || ''}`.trim()}
                    </p>
                    {person.profession && (
                      <p className="text-xs text-teal-600">{person.profession}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </DetailCard>
        )}

        {/* Data Source Info */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-500">
          <p className="flex items-center flex-wrap gap-2">
            <i className="fas fa-info-circle text-gray-400"></i>
            <span>ID înregistrare: {institution.id}</span>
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

export default InstitutionDetailPage;


