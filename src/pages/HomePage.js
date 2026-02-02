import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardButton } from '../components/common';
import apiAdapter from '../services/apiAdapter';
import homepageService from '../services/homepageService';
import '../styles/homepage-modern.css';

// BUILD VERSION: 2025-12-08-1800 - Fixed PUT /productions/:id route, performanceType filter, apiAdapter.createProduction call
// Changes: Added missing PUT route for production updates, fixed create production API call
const BUILD_VERSION = '2025-12-08-1800';
const HomePage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [homepageSettings, setHomepageSettings] = useState(null);
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    productions: 0,
    works: 0,
    persons: 0,
    institutions: 0
  });
  console.log('HomePage component loaded successfully - Build:', BUILD_VERSION);
  
  // Flag pentru a preveni execuții duble în StrictMode
  const [hasInitialized, setHasInitialized] = useState(false);
  
  useEffect(() => {
    if (hasInitialized) return;
      const fetchData = async () => {
      try {
        // Get homepage settings for background image
        const settings = await homepageService.getSettings();
        setHomepageSettings(settings);
          // Get stats using API adapter
        const statsData = await apiAdapter.getStatistics();
        console.log('Stats data received:', statsData);
        if (statsData) {
          console.log('Setting stats:', statsData);
          setStats(statsData);
        } else {
          console.warn('No stats data received from API');
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setHasInitialized(true);
      }
    };
      fetchData();
  }, [hasInitialized]);
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const query = formData.get('query');
    
    if (query && query.trim()) {
      // Căutare în toate categoriile
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const features = [
    { 
      title: "Spectacole", 
      description: "Explorați repertoriul de spectacole teatrale și muzicale din România, cu informații complete despre premiere, distribuții și realizatori.",
      icon: "fas fa-theater-masks",
      color: "bg-red-500",
      link: "/spectacole"
    },
    { 
      title: "Lucrări", 
      description: "Descoperiți opere dramatice și muzicale românești și universale, cu detalii despre autori și montări scenice.",
      icon: "fas fa-book",
      color: "bg-sky-500",
      link: "/lucrari"
    },
    { 
      title: "Persoane", 
      description: "Informații despre artiști, regizori, compozitori, scenografi și alți creatori din domeniul artelor spectacolului.",
      icon: "fas fa-users",
      color: "bg-green-500",
      link: "/persoane"
    },
    { 
      title: "Instituții", 
      description: "Date despre teatre, opere, filarmonici și alte instituții culturale din România, cu istoricul și repertoriul acestora.",
      icon: "fas fa-building",
      color: "bg-purple-500",
      link: "/institutii"
    }
  ];  
    return (
    <StandardPageLayout
      backgroundColor="bg-gradient-to-b from-gray-50 to-white"
      title=""
      subtitle=""
      icon=""
      showBreadcrumbs={false}
      showHeader={false}
    >      {/* HERO SECTION - REDESIGN ADAPTAT STAR.CIMEC.RO */}
      <section className="relative mt-6 md:mt-10 mb-16 rounded-xl overflow-hidden bg-gradient-to-br from-sky-50 via-sky-100 to-cyan-200 shadow-modern-lg">
        <div className="absolute inset-0 w-full h-full opacity-25">
          <div className="absolute inset-0 bg-gradient-to-br from-primary-100 to-primary-300"></div>
          <div
            className="absolute inset-0 z-10" 
            style={{
              backgroundImage: `url("${homepageSettings?.hero_background_image || '/assets/images/production.png'}")`, 
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              mixBlendMode: 'soft-light'
            }}
          ></div>
        </div>

        <div className="container mx-auto relative z-20 px-4 py-16 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 items-center">
            {/* Left column - Text */}
            <div className="text-left space-y-6 md:pr-12">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary-100 text-primary-800 text-sm font-medium mb-2">
                <span className="w-2 h-2 rounded-full bg-primary-600 mr-2"></span>
                Platformă digitală de patrimoniu
              </div>
              
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-primary-900 leading-none">
                <span className="block">STAR</span>
                <span className="text-xl md:text-2xl font-normal text-primary-700 mt-2 block">
                  Repertoriul premierelor teatrale
                </span>
              </h1>
              
              <p className="text-lg text-gray-700 max-w-xl">
                Explorează colecția digitală completă a artelor spectacolului din România — într-o experiență modernă și accesibilă.
              </p>
            </div>            {/* Right column - Search & Stats */}
            <div className="relative mt-8 md:mt-0">              <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full bg-primary-200 opacity-50 blur-3xl"></div>              {/* Search card with prominent shadow */}              <div 
                className="relative bg-white rounded-xl p-3 sm:p-4 search-card-elevated"
                style={{
                  boxShadow: '0 20px 60px -10px rgba(0, 0, 0, 0.25), 0 10px 30px -8px rgba(0, 0, 0, 0.18), 0 0 0 1px rgba(0, 0, 0, 0.08)',
                  border: 'none'
                }}
              >                <h3 className="text-base sm:text-lg font-medium text-primary-800 mb-3 sm:mb-4 text-center sm:text-left">
                  <i className="fas fa-search mr-2 text-primary-600"></i>
                  Caută în arhivă
                </h3>
                
                <form onSubmit={handleSearchSubmit} className="space-y-3 sm:space-y-4"><div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <i className="fas fa-search text-gray-400 text-sm"></i>
                      </div>                      <input 
                        type="text"                      name="query"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="block w-full pl-10 pr-3 py-3 bg-gray-50 rounded-lg text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-transparent text-sm sm:text-base"
                        style={{ border: 'none', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)' }}
                        placeholder="Caută spectacole, lucrări, persoane..."
                      />
                    </div>
                    <StandardButton 
                      type="submit"
                      size="sm"
                      variant="primary"
                      className="px-6 py-3 justify-center whitespace-nowrap"
                    >
                      <i className="fas fa-search mr-2"></i>
                      Caută
                    </StandardButton>
                  </div>
                </form>                  {/* Quick access cards - Click to browse or search */}
                <div className="mt-6">
                  <p className="text-xs text-gray-500 text-center mb-3">
                    <i className="fas fa-hand-pointer mr-1"></i>
                    Click pentru a explora direct sau introdu un text și apoi selectează categoria
                  </p>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { value: stats.productions, label: "Spectacole", icon: "fa-theater-masks", color: "red", type: "productions", link: "/spectacole" },
                      { value: stats.works, label: "Lucrări", icon: "fa-book-open", color: "blue", type: "works", link: "/lucrari" },
                      { value: stats.persons, label: "Persoane", icon: "fa-users", color: "green", type: "persons", link: "/persoane" },
                      { value: stats.institutions, label: "Instituții", icon: "fa-building", color: "purple", type: "institutions", link: "/institutii" }
                    ].map((stat, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          // Dacă există text în căutare, caută în categoria selectată
                          if (searchQuery && searchQuery.trim()) {
                            navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}&type=${stat.type}`);
                          } else {
                            // Altfel, navighează direct la lista categoriei
                            navigate(stat.link);
                          }
                        }}
                        className={`
                          relative px-4 py-3 rounded-lg 
                          bg-gradient-to-b from-white to-gray-50 
                          hover:shadow-xl hover:scale-105 
                          transition-all duration-200 
                          text-center group cursor-pointer
                        `}
                        style={{
                          boxShadow: '0 8px 20px -2px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.06)',
                        }}
                        title={searchQuery?.trim() ? `Caută "${searchQuery}" în ${stat.label}` : `Vezi toate ${stat.label.toLowerCase()}`}
                      >
                        {/* Label */}
                        <div className={`
                          text-xs font-medium mb-2 
                          text-primary-600 opacity-75 group-hover:opacity-100
                        `}>
                          {stat.label}
                        </div>
                        
                        {/* Icon & Number */}
                        <div className="flex items-center justify-center gap-2">
                          <i className={`
                            fas ${stat.icon} text-lg
                            text-${stat.color}-400 group-hover:text-${stat.color}-500
                            transition-colors
                          `}></i>
                          
                          <div className={`
                            text-xl font-bold
                            text-gray-800 group-hover:text-primary-700
                            transition-colors
                          `}>
                            {(stat.value || 0).toLocaleString()}
                          </div>
                        </div>
                        
                        {/* Indiciu vizual pentru acțiune */}
                        <div className="mt-2 text-[10px] text-gray-400 group-hover:text-primary-500 transition-colors">
                          {searchQuery?.trim() ? (
                            <><i className="fas fa-search mr-1"></i>Caută</>
                          ) : (
                            <><i className="fas fa-arrow-right mr-1"></i>Explorează</>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features section - modernized */}
      <section className="mb-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">Explorați baza noastră de date</h2>
          <p className="max-w-2xl mx-auto text-gray-600">
            Platforma STAR oferă acces la informații detaliate despre activitatea teatrală și muzicală din România.
          </p>
        </div>          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (            <Link 
              to={feature.link} 
              key={index} 
              className="block group feature-card-hover"
            >              <div
                className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 transform group-hover:-translate-y-2 border-t-4"
                style={{ borderTopColor: feature.color.replace('bg-', 'rgb(var(--color-') + '-rgb))' }}
              ><div className="p-3 sm:p-4">
                  <div className={`${feature.color} w-12 h-12 rounded-full mb-3 flex items-center justify-center text-white text-lg !shadow-none group-hover:scale-110 transition-transform duration-300 floating-action`}>
                    <i className={feature.icon}></i>
                  </div>
                  <h3 className="text-xl font-semibold mb-3 text-gray-800">{feature.title}</h3>
                  <p className="text-gray-600 text-sm line-clamp-3">{feature.description}</p>
                  <div className="mt-4 flex items-center text-primary-600 font-medium group-hover:text-primary-700">
                    Explorează <i className="fas fa-arrow-right ml-2 transition-transform duration-300 group-hover:translate-x-1"></i>
                  </div>
                </div>
              </div>
            </Link>          ))}
        </div>
      </section>      {/* Production Showcase Section - Featuring production.png */}
      <section 
        className="mb-12 production-showcase rounded-xl p-8 bg-white"
        style={{ 
          boxShadow: '0 8px 24px -4px rgba(0, 0, 0, 0.12), 0 6px 16px -2px rgba(0, 0, 0, 0.08)',
          border: 'none'
        }}
      >
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary-100 text-primary-800 text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-primary-600 mr-2"></span>
              Patrimoniu teatral
            </div>
            
            <h2 className="text-3xl font-bold text-gray-900">
              Descoperă bogăția<br />
              <span className="text-primary-600">artelor spectacolului</span>
            </h2>
            
            <p className="text-lg text-gray-600 leading-relaxed">
              Platforma STAR prezintă o colecție unică de spectacole, lucrări și personalități 
              din domeniul teatrului și artelor interpretative din România. Explorează secole 
              de tradiție artistică într-o experiență digitală modernă.
            </p>
              <div className="flex gap-4">
              <StandardButton 
                as={Link}
                to="/spectacole" 
                size="sm"
                variant="primary"
              >
                <i className="fas fa-theater-masks mr-2"></i>
                Vezi spectacole
              </StandardButton>
              <StandardButton 
                as={Link}
                to="/lucrari" 
                size="sm"
                variant="secondary"
              >
                <i className="fas fa-book mr-2"></i>
                Explorează lucrări
              </StandardButton>
            </div>
          </div>
          
          <div className="relative">
            <div className="relative rounded-xl overflow-hidden shadow-modern-xl">
              <img 
                src="/assets/images/production.png" 
                alt="Spectacol teatral - Patrimoniu artistic românesc" 
                className="w-full h-64 md:h-80 object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
              <div className="absolute bottom-4 left-4 right-4">
                <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4">
                  <p className="text-sm font-medium text-gray-900">
                    Patrimoniu artistic românesc
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    Secole de tradiție teatrală și muzicală
                  </p>
                </div>
              </div>
            </div>
            
            {/* Decorative elements */}
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-primary-100 rounded-full opacity-50 blur-xl"></div>
            <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-sky-100 rounded-full opacity-30 blur-2xl"></div>          </div>
        </div>
      </section>      {/* Call to action - modernized with prominent shadow */}
      <StandardCard 
        className="text-center bg-gradient-to-r from-gray-800 to-gray-900 text-white rounded-xl mb-16"
        style={{
          boxShadow: '0 12px 32px -4px rgba(0, 0, 0, 0.25), 0 8px 20px -2px rgba(0, 0, 0, 0.15)',
          border: 'none'
        }}
      >
        <h2 className="text-2xl font-bold mb-4">Doriți să contribuiți la baza de date?</h2>
        <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
          Sprijiniți documentarea artelor spectacolului din România prin contribuții la repertoriul STAR.
          Deveniți parte din comunitatea care păstrează și promovează patrimoniul cultural românesc.
        </p>        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <StandardButton 
            as={Link}
            to="/contact"
            size="sm"
            variant="primary"
          >
            <i className="fas fa-paper-plane mr-2"></i>
            Contactați-ne
          </StandardButton>
          <StandardButton 
            as={Link}
            to="/register"
            size="sm"
            variant="secondary"
            className="bg-white text-gray-800 hover:bg-gray-100"
          >
            <i className="fas fa-user-plus mr-2"></i>
            Creați un cont
          </StandardButton>
        </div>
      </StandardCard>
    </StandardPageLayout>
  );
};

export default HomePage;
