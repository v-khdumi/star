import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import apiClient from '../services/apiClient';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardAlert } from '../components/common';
import { cleanText } from '../utils/htmlUtils';
import SocialShareButtons from '../components/common/SocialShareButtons';

const ProductionDetailPage = () => {
  const { id } = useParams();
  const [production, setProduction] = useState(null);
  const [relatedPersons, setRelatedPersons] = useState([]);
  const [relatedWorks, setRelatedWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  useEffect(() => {
    const fetchProduction = async () => {
      try {        const res = await apiClient.get(`/productions/${id}`);
        setProduction(res.data);// Fetch related persons
        try {
          console.log('🔍 ProductionDetailPage: Fetching related persons for production ID:', id);
          const personsResponse = await apiClient.get(`/productions/${id}/persons`);
          console.log('👥 ProductionDetailPage: Related persons response:', personsResponse.data);          if (personsResponse.data.success) {
            setRelatedPersons(personsResponse.data.persons || []);
            console.log('✅ ProductionDetailPage: Set related persons:', personsResponse.data.persons?.length || 0, 'items');
          }
        } catch (personsError) {
          console.warn('❌ ProductionDetailPage: Could not load related persons:', personsError);
        }

        // Fetch related works
        try {
          console.log('🔍 ProductionDetailPage: Fetching related works for production ID:', id);
          const worksResponse = await apiClient.get(`/productions/${id}/works`);
          console.log('📚 ProductionDetailPage: Related works response:', worksResponse.data);          if (worksResponse.data.success) {
            setRelatedWorks(worksResponse.data.works || []);
            console.log('✅ ProductionDetailPage: Set related works:', worksResponse.data.works?.length || 0, 'items');
          }
        } catch (worksError) {
          console.warn('❌ ProductionDetailPage: Could not load related works:', worksError);
        }
      } catch (err) {
        setError('Eroare la încărcarea detaliilor spectacolului.');
      }
      setLoading(false);
    };
    fetchProduction();
  }, [id]);  if (loading) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Spectacole', to: '/spectacole' },
      { label: 'Detalii', to: null },
    ];

    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Spectacol" 
        subtitle="Vizualizează informațiile complete despre acest spectacol"
        icon="fas fa-theater-masks"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <StandardCard>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-500">Încărcăm detaliile spectacolului...</p>
          </div>
        </StandardCard>
      </StandardPageLayout>
    );
  }
  if (error) {
    const breadcrumbs = [
      { label: 'Acasă', to: '/' },
      { label: 'Spectacole', to: '/spectacole' },
      { label: 'Detalii' },
    ];

    return (
      <StandardPageLayout 
        backgroundColor="bg-[#f7f8fa]"
        title="Detalii Spectacol" 
        subtitle="Vizualizează informațiile complete despre acest spectacol"
        icon="fas fa-theater-masks"
        breadcrumbs={breadcrumbs}
        showBackButton={true}
      >
        <StandardAlert variant="error" dismissible onDismiss={() => setError(null)}>
          {error}
        </StandardAlert>
      </StandardPageLayout>
    );
  }

  if (!production) {
    return null;
  }  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Spectacole', to: '/spectacole' },
    { label: cleanText(production.title), to: null },
  ];

  return (    <StandardPageLayout 
      backgroundColor="bg-[#f7f8fa]"
      title={cleanText(production.title)} 
      subtitle="Detalii complete despre spectacol"
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      showBackButton={true}    >
      <div className="space-y-6 sm:space-y-8 pb-8 sm:pb-12 lg:pb-16">
        {/* Profile Header Card */}
        <StandardCard>
          <div className="relative">
            {/* Header Background */}            <div className="relative h-24 sm:h-32 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 rounded-t-lg" style={{ 
              background: 'rgb(44, 82, 130)'
            }}>
              <div className="absolute inset-0 opacity-20" style={{ 
                backgroundImage: 'url(/assets/images/pattern.png)',
                backgroundRepeat: 'repeat',
                backgroundSize: '120px',
              }}></div>
              
              {/* Production Icon */}
              <div className="absolute -bottom-8 sm:-bottom-12 left-4 sm:left-6 w-16 sm:w-24 h-16 sm:h-24 rounded-full overflow-hidden border-4 border-white shadow-lg bg-white">
                {production.images && production.images.length > 0 ? (
                  <img 
                    src={production.images[0].url} 
                    alt={`Afiș pentru ${production.title}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.style.display = 'none';
                      e.target.parentNode.classList.add('flex', 'justify-center', 'items-center');
                      const fallbackIcon = document.createElement('i');
                      fallbackIcon.className = 'fas fa-theater-masks text-xl sm:text-3xl text-indigo-600';
                      e.target.parentNode.appendChild(fallbackIcon);
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex justify-center items-center">
                    <i className="fas fa-theater-masks text-xl sm:text-3xl text-indigo-600"></i>
                  </div>
                )}
              </div>
                {/* Title and Institution */}
              <div className="absolute bottom-2 sm:bottom-3 left-20 sm:left-32 right-4 sm:right-6 text-white">
                <h1 className="text-lg sm:text-xl font-bold truncate">{cleanText(production.title)}</h1>
                {production.institution?.name && (
                  <p className="text-indigo-100 font-medium text-xs sm:text-sm truncate">{production.institution.name}</p>
                )}
              </div>
            </div>
              {/* Space for production icon */}
            <div className="h-8 sm:h-12"></div>
          </div>
        </StandardCard>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Quick Information */}
          <div className="xl:col-span-1 space-y-4 sm:space-y-6">
            {/* Basic Information */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-info-circle text-indigo-500 mr-2"></i>
                Informații de bază
              </h3>
              
              <div className="space-y-3 text-sm">
                {production.originalTitle && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Titlu original:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.originalTitle}</div>
                  </div>
                )}

                {(production.subtitle || production.subtitle_ro) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Subtitlu:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.subtitle || production.subtitle_ro}</div>
                  </div>
                )}

                {production.type && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Tip spectacol:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.type}</div>
                  </div>
                )}

                {production.genre && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Gen:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.genre}</div>
                  </div>
                )}

                {(production.duration_minutes || production.duration) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Durată:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {production.duration_minutes || production.duration} minute
                    </div>
                  </div>
                )}

                {(production.acts_count || production.number_of_acts) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Nr. acte:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.acts_count || production.number_of_acts}</div>
                  </div>
                )}

                {(production.intermissions_count || production.number_of_intermissions) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Nr. pauze:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.intermissions_count || production.number_of_intermissions}</div>
                  </div>
                )}

                {production.language && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Limba:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.language}</div>
                  </div>
                )}

                {(production.age_restriction || production.recommended_age) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Vârsta rec.:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {production.age_restriction || production.recommended_age}+
                    </div>
                  </div>
                )}
              </div>
            </StandardCard>

            {/* Premiere Details */}
            <StandardCard>
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                <i className="fas fa-calendar-star text-indigo-500 mr-2"></i>
                Detalii premieră
              </h3>
              
              <div className="space-y-3 text-sm">
                {production.premiereDate && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Data premierei:</div>
                    <div className="text-gray-900 font-medium flex-1">
                      {new Date(production.premiereDate).toLocaleDateString('ro-RO', { 
                        day: 'numeric', 
                        month: 'long', 
                        year: 'numeric' 
                      })}
                    </div>
                  </div>
                )}

                {(production.premiere_year || production.year) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">An premieră:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.premiere_year || production.year}</div>
                  </div>
                )}

                {(production.salaPremierei || production.premiere_venue) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Sala premierei:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.salaPremierei || production.premiere_venue}</div>
                  </div>
                )}

                {production.season && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Stagiune:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.season}</div>
                  </div>
                )}

                {(production.performances_count || production.total_performances) && (
                  <div className="flex items-start">
                    <div className="text-gray-500 w-28 flex-shrink-0">Nr. reprezentații:</div>
                    <div className="text-gray-900 font-medium flex-1">{production.performances_count || production.total_performances}</div>
                  </div>
                )}
              </div>
            </StandardCard>

            {/* Production Team */}
            {(production.director || production.author || production.composer || production.choreographer) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-users-cog text-indigo-500 mr-2"></i>
                  Echipa artistică
                </h3>
                
                <div className="space-y-3 text-sm">
                  {production.director && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Regizor:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.director}</div>
                    </div>
                  )}

                  {production.author && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Autor:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.author}</div>
                    </div>
                  )}

                  {production.composer && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Compozitor:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.composer}</div>
                    </div>
                  )}

                  {production.choreographer && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Coregraf:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.choreographer}</div>
                    </div>
                  )}

                  {production.conductor && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Dirijor:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.conductor}</div>
                    </div>
                  )}

                  {production.scenographer && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Scenograf:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.scenographer}</div>
                    </div>
                  )}

                  {production.costume_designer && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Designer costume:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.costume_designer}</div>
                    </div>
                  )}

                  {production.lighting_designer && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Designer lumini:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.lighting_designer}</div>
                    </div>
                  )}

                  {production.sound_designer && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Designer sunet:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.sound_designer}</div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* External References */}
            {(production.imdb_url || production.wikipedia_url || production.official_website) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-link text-indigo-500 mr-2"></i>
                  Referințe externe
                </h3>
                
                <div className="space-y-2">
                  {production.imdb_url && (
                    <a 
                      href={production.imdb_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                    >
                      <i className="fab fa-imdb text-lg w-6 text-yellow-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">IMDb</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {production.wikipedia_url && (
                    <a 
                      href={production.wikipedia_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                    >
                      <i className="fab fa-wikipedia-w text-lg w-6 text-gray-700"></i>
                      <span className="text-sm text-indigo-600 ml-2">Wikipedia</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}                  {production.official_website && (
                    <a 
                      href={production.official_website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                    >
                      <i className="fas fa-globe text-lg w-6 text-blue-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Site oficial</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {(production.ticket_url || production.ticketUrl) && (
                    <a 
                      href={production.ticket_url || production.ticketUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                    >
                      <i className="fas fa-ticket-alt text-lg w-6 text-green-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Bilete</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                </div>
              </StandardCard>
            )}
          </div>

          {/* Right Column - Detailed Information */}
          <div className="xl:col-span-2 space-y-4 sm:space-y-6">            {/* Synopsis */}
            {production.synopsis && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-file-alt text-indigo-500 mr-2"></i>
                  Sinopsis
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.synopsis)}
                </div>
              </StandardCard>
            )}            {/* English Synopsis */}
            {production.synopsis_en && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Sinopsis în engleză
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.synopsis_en)}
                </div>
              </StandardCard>
            )}            {/* Cast Members */}
            {production.cast_members && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Distribuție
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.cast_members)}
                </div>
              </StandardCard>
            )}            {/* Production Notes */}
            {production.production_notes && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-sticky-note text-indigo-500 mr-2"></i>
                  Note de producție
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.production_notes)}
                </div>
              </StandardCard>
            )}            {/* Artistic Concept */}
            {production.artistic_concept && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-lightbulb text-indigo-500 mr-2"></i>
                  Concept artistic
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.artistic_concept)}
                </div>
              </StandardCard>
            )}

            {/* Awards */}
            {production.awards && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-award text-indigo-500 mr-2"></i>
                  Premii și distincții
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.awards)}
                </div>
              </StandardCard>
            )}

            {/* Critical Reception */}
            {production.critical_reception && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-star text-indigo-500 mr-2"></i>
                  Recepție critică
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.critical_reception)}
                </div>
              </StandardCard>
            )}

            {/* Press Coverage */}
            {production.press_coverage && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-newspaper text-indigo-500 mr-2"></i>
                  Acoperire în presă
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.press_coverage)}
                </div>
              </StandardCard>
            )}

            {/* Audience Reception */}
            {production.audience_reception && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-heart text-indigo-500 mr-2"></i>
                  Recepția publicului
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.audience_reception)}
                </div>
              </StandardCard>
            )}

            {/* Technical Requirements */}
            {production.technical_requirements && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-cogs text-indigo-500 mr-2"></i>
                  Cerințe tehnice
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.technical_requirements)}
                </div>
              </StandardCard>
            )}

            {/* Tour History */}
            {production.tour_history && (
              <StandardCard>
                <h3 className="text-sm font-semibold mb-4 flex items-center">
                  <i className="fas fa-route text-indigo-500 mr-2"></i>
                  Istoric turnee
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.tour_history)}
                </div>
              </StandardCard>            )}            {/* Description */}
            {production.description && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-align-left text-indigo-500 mr-2"></i>
                  Descriere
                </h3>                <div 
                  className="text-gray-700 text-sm leading-relaxed whitespace-pre-line"
                >
                  {cleanText(production.description)}
                </div>
              </StandardCard>
            )}

            {/* English Description */}
            {production.description_en && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Descriere în engleză
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.description_en)}
                </div>
              </StandardCard>
            )}

            {/* Program Notes */}
            {production.program_notes && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-file-text text-indigo-500 mr-2"></i>
                  Note de program
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.program_notes)}
                </div>
              </StandardCard>
            )}

            {/* English Notes */}
            {production.notes_en && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-language text-indigo-500 mr-2"></i>
                  Note în engleză
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.notes_en)}
                </div>
              </StandardCard>
            )}

            {/* Internal Notes */}
            {production.internal_notes && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-sticky-note text-indigo-500 mr-2"></i>
                  Note interne
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.internal_notes)}
                </div>
              </StandardCard>
            )}

            {/* Team Members */}
            {production.team_members && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-users text-indigo-500 mr-2"></i>
                  Membri echipă
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.team_members)}
                </div>
              </StandardCard>
            )}

            {/* Writer */}
            {production.writer && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-pen text-indigo-500 mr-2"></i>
                  Dramaturg/Scriitor
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.writer)}
                </div>
              </StandardCard>
            )}

            {/* Crew */}
            {production.crew && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-tools text-indigo-500 mr-2"></i>
                  Echipă tehnică
                </h3>                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanText(production.crew)}
                </div>
              </StandardCard>
            )}

            {/* Budget and Box Office */}
            {(production.budget || production.box_office) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-dollar-sign text-indigo-500 mr-2"></i>
                  Informații financiare
                </h3>
                <div className="space-y-3 text-sm">
                  {production.budget && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Buget:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.budget}</div>
                    </div>
                  )}

                  {production.box_office && (
                    <div className="flex items-start">
                      <div className="text-gray-500 w-28 flex-shrink-0">Box Office:</div>
                      <div className="text-gray-900 font-medium flex-1">{production.box_office}</div>
                    </div>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Multimedia Links */}
            {(production.trailer_url || production.official_site) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-play-circle text-indigo-500 mr-2"></i>
                  Multimedia
                </h3>
                <div className="space-y-2">
                  {production.trailer_url && (
                    <a 
                      href={production.trailer_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                    >
                      <i className="fas fa-video text-lg w-6 text-red-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Trailer</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {production.official_site && (
                    <a 
                      href={production.official_site}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                    >
                      <i className="fas fa-globe text-lg w-6 text-blue-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Site oficial</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Social Media Links */}
            {(production.facebook || production.instagram || production.youtube || production.twitter) && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-share-alt text-indigo-500 mr-2"></i>
                  Rețele sociale
                </h3>
                <div className="space-y-2">
                  {production.facebook && (
                    <a 
                      href={production.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                    >
                      <i className="fab fa-facebook text-lg w-6 text-blue-600"></i>
                      <span className="text-sm text-indigo-600 ml-2">Facebook</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {production.instagram && (
                    <a 
                      href={production.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                    >
                      <i className="fab fa-instagram text-lg w-6 text-pink-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">Instagram</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {production.youtube && (
                    <a 
                      href={production.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                    >
                      <i className="fab fa-youtube text-lg w-6 text-red-500"></i>
                      <span className="text-sm text-indigo-600 ml-2">YouTube</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}

                  {production.twitter && (
                    <a 
                      href={production.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                    >
                      <i className="fab fa-twitter text-lg w-6 text-blue-400"></i>
                      <span className="text-sm text-indigo-600 ml-2">Twitter</span>
                      <i className="fas fa-external-link-alt text-xs ml-auto text-gray-400"></i>
                    </a>
                  )}
                </div>
              </StandardCard>
            )}

            {/* Bibliography */}
            {production.bibliography && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-list text-indigo-500 mr-2"></i>
                  Bibliografie
                </h3>
                <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {production.bibliography}
                </div>
              </StandardCard>
            )}

            {/* External References - Digital Library */}
            {production.digital_library_url && (
              <StandardCard>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <i className="fas fa-link text-indigo-500 mr-2"></i>
                  Bibliotecă digitală
                </h3>
                <div className="space-y-2">
                  <a 
                    href={production.digital_library_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center p-2 rounded-md hover:bg-purple-50 transition-colors"
                  >
                    <i className="fas fa-external-link-alt text-indigo-500 mr-2"></i>
                    <span className="text-sm text-purple-700 hover:text-purple-900">
                      Accesează în biblioteca digitală
                    </span>
                  </a>
                </div>
              </StandardCard>
            )}
          </div>
        </div>
        
        {/* Additional images section (if there are more than one) */}
        {production.images && production.images.length > 1 && (
          <StandardCard>
            <h3 className="text-xl font-semibold mb-4 text-gray-800">Galerie imagini</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {production.images.slice(1).map(img => (
                <div key={img.id || img.url} className="border rounded-lg overflow-hidden bg-gray-50">
                  <div className="h-48 overflow-hidden">
                    <img 
                      src={img.url} 
                      alt={img.caption || ''}
                      className="w-full h-full object-cover" 
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/profile-placeholder.jpg';
                        e.target.className = "w-full h-full object-contain opacity-50";
                      }}
                    />
                  </div>
                  <div className="p-3">
                    {img.caption && (
                      <p className="text-sm text-gray-700 mb-1">{img.caption}</p>
                    )}
                    {img.source && (
                      <p className="text-xs text-gray-500 italic">Sursă: {img.source}</p>
                    )}
                  </div>
                </div>
              ))}          </div>
          </StandardCard>        )}
        
        {/* Creative Team (Echipa de creație) - from relatedPersons with source_type === 'performance' */}
        {relatedPersons && relatedPersons.filter(p => p.source_type === 'performance').length > 0 && (
          <StandardCard>
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
              <i className="fas fa-users-cog text-indigo-500 mr-2"></i>
              Echipa de creație
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {relatedPersons
                .filter(p => p.source_type === 'performance')
                .map((person, index) => (
                <Link
                  key={`crew-${person.id}-${index}`}
                  to={`/persoane/${person.id}`}
                  className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all"
                >
                  <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-3 flex-shrink-0">
                    <i className="fas fa-user text-indigo-500 text-sm"></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-900 text-sm truncate">
                      {person.first_name} {person.last_name}
                    </h4>
                    {person.role && (
                      <p className="text-xs text-indigo-600 truncate">
                        {person.role}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </StandardCard>
        )}

        {/* Cast (Distribuție) - from relatedPersons with source_type === 'cast' */}
        {relatedPersons && relatedPersons.filter(p => p.source_type === 'cast').length > 0 && (
          <StandardCard>
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
              <i className="fas fa-theater-masks text-indigo-500 mr-2"></i>
              Distribuție
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {relatedPersons
                .filter(p => p.source_type === 'cast')
                .map((person, index) => (
                <Link
                  key={`cast-${person.id}-${index}`}
                  to={`/persoane/${person.id}`}
                  className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-purple-300 hover:bg-purple-50 transition-all"
                >
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center mr-3 flex-shrink-0">
                    <i className="fas fa-user text-purple-500 text-sm"></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-900 text-sm truncate">
                      {person.first_name} {person.last_name}
                    </h4>
                    {person.cast_role && (
                      <p className="text-xs text-purple-600 truncate">
                        Rol: {person.cast_role}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </StandardCard>
        )}

        {/* Related Works */}
        {relatedWorks && relatedWorks.length > 0 && (
          <StandardCard>
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
              <i className="fas fa-book text-indigo-500 mr-2"></i>
              Opere asociate ({relatedWorks.length})
            </h3>
            <div className="grid gap-3">
              {relatedWorks.slice(0, 5).map((work) => (
                <Link
                  key={work.id}
                  to={`/lucrari/${work.id}`}
                  className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all"
                >                  <div className="flex-1">                    <h4 className="font-medium text-gray-900 text-sm">
                      {work.name_ro || work.title || work.name}
                    </h4>
                    {work.author && (
                      <p className="text-xs text-gray-500 mt-1">
                        de {work.author}
                      </p>
                    )}
                    {work.description && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                        {work.description}
                      </p>
                    )}
                    {work.year && (
                      <p className="text-xs text-indigo-600 mt-1">
                        {work.year}
                      </p>
                    )}
                  </div>
                  <i className="fas fa-arrow-right text-gray-400"></i>
                </Link>
              ))}
              {relatedWorks.length > 5 && (
                <div className="text-center mt-2">
                  <span className="text-xs text-gray-500">
                    și încă {relatedWorks.length - 5} opere...
                  </span>
                </div>
              )}
            </div>
          </StandardCard>
        )}

        {/* Actions */}
        <StandardCard>          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
            <i className="fas fa-tools text-indigo-500 mr-2"></i>
            Acțiuni
          </h3>
          <div className="space-y-2">
            <Link
              to="/spectacole"
              className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <i className="fas fa-arrow-left mr-2"></i>
              Înapoi la spectacole
            </Link>
          </div>
          
          {/* Social Share Buttons */}
          <SocialShareButtons 
            type="production"
            id={production.id}
            title={cleanText(production.title)}
            description={cleanText(production.synopsis || production.description || '')}
          />
        </StandardCard>
      </div>
    </StandardPageLayout>
  );
};

export default ProductionDetailPage;
