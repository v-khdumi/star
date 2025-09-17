import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardButton } from '../components/common';
import apiAdapter from '../services/apiAdapter';
import homepageService from '../services/homepageService';
import '../styles/homepage-modern.css';

const HomePage = () => {
  const [latestItems, setLatestItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('all');
  const [homepageSettings, setHomepageSettings] = useState(null);
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    productions: 0,
    works: 0,
    persons: 0,
    institutions: 0
  });
  console.log('HomePage component loaded successfully');
  
  // Flag pentru a preveni execuții duble în StrictMode
  const [hasInitialized, setHasInitialized] = useState(false);
  
  useEffect(() => {
    if (hasInitialized) return;
    
    const fetchData = async () => {
      try {
        // Get homepage settings for background image
        const settings = await homepageService.getSettings();
        setHomepageSettings(settings);
        
        // Get latest items
        const items = await homepageService.getLatestItems(6);
        setLatestItems(items);
        
        // Get stats using API adapter
        const statsData = await apiAdapter.getStatistics();
        if (statsData) {
          setStats(statsData);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
        setHasInitialized(true);
      }
    };
    
    fetchData();
  }, [hasInitialized]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const query = formData.get('query');
    const category = formData.get('category') || 'all';
    
    if (query && query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}&category=${category}`);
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
    >      {/* HERO SECTION - MODERN 2025 DESIGN */}
      <section className="hero-modern relative mt-6 md:mt-10 mb-16 rounded-2xl overflow-hidden">
        {/* Background Decorative Elements */}
        <div className="absolute inset-0 w-full h-full">
          <div className="absolute top-20 left-20 w-40 h-40 bg-primary-200 rounded-full mix-blend-multiply opacity-40 animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-32 h-32 bg-secondary-200 rounded-full mix-blend-multiply opacity-40 animation-delay-2s animate-pulse"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-radial from-primary-100 to-transparent opacity-30"></div>
        </div>

        <div className="container mx-auto relative z-20 px-4 py-20 md:py-24">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20 items-center">
            {/* Left column - Text */}
            <div className="text-left space-y-8 fade-in">
              <div className="inline-flex items-center px-4 py-2 rounded-full glass-effect text-primary-800 text-sm font-semibold mb-4 hover-lift">
                <div className="w-2 h-2 rounded-full bg-primary-500 mr-3 animate-pulse"></div>
                Platformă digitală de patrimoniu
              </div>
              
              <h1 className="text-modern-display">
                <span className="block slide-up">STAR</span>
                <span className="text-2xl md:text-3xl font-medium text-primary-600 mt-4 block slide-up" style={{ animationDelay: '0.2s' }}>
                  Repertoriul premierelor teatrale
                </span>
              </h1>
              
              <p className="text-modern-body text-xl max-w-xl slide-up" style={{ animationDelay: '0.4s' }}>
                Explorează colecția digitală completă a artelor spectacolului din România — într-o experiență modernă și accesibilă pentru 2025.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4 slide-up" style={{ animationDelay: '0.6s' }}>
                <button className="btn-modern-primary">
                  <i className="fas fa-search mr-2"></i>
                  Explorează acum
                </button>
                <button className="btn-modern-secondary">
                  <i className="fas fa-info-circle mr-2"></i>
                  Despre proiect
                </button>
              </div>
            </div>
            
            {/* Right column - Enhanced Search & Stats */}
            <div className="relative mt-8 md:mt-0 scale-in" style={{ animationDelay: '0.3s' }}>
                {/* Modern Search Card */}              <div className="card-modern-feature hover-lift">
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2 flex items-center">
                    <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center mr-3">
                      <i className="fas fa-search text-white text-sm"></i>
                    </div>
                    Caută în arhivă
                  </h3>
                  <p className="text-gray-600 text-sm">Descoperă spectacole, lucrări și personalități</p>
                </div>
                
                <form onSubmit={handleSearchSubmit} className="space-y-4">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <i className="fas fa-search text-gray-400 text-sm"></i>
                    </div>
                    <input 
                      type="text"
                      name="query"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="input-modern pl-12 text-base"
                      placeholder="Nume, titlu, instituție..."
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      name="category"
                      value={searchCategory}
                      onChange={(e) => setSearchCategory(e.target.value)}
                      className="input-modern text-sm"
                    >
                      <option value="all">🔍 Toate categoriile</option>
                      <option value="productions">🎭 Spectacole</option>
                      <option value="works">📚 Lucrări</option>
                      <option value="persons">👥 Persoane</option>
                      <option value="institutions">🏛️ Instituții</option>
                    </select>
                      
                    <button 
                      type="submit"
                      className="btn-modern-primary text-sm"
                    >
                      <i className="fas fa-search mr-2"></i>
                      Caută
                    </button>
                  </div>
                </form>                
                {/* Modern Quick Stats */}
                <div className="mt-8 pt-6 border-t border-gray-100">
                  <h4 className="text-sm font-semibold text-gray-600 mb-4 text-center">Statistici în timp real</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: stats.productions, label: "Spectacole", icon: "fa-theater-masks", gradient: "from-purple-500 to-pink-500" },
                      { value: stats.works, label: "Lucrări", icon: "fa-book-open", gradient: "from-blue-500 to-cyan-500" },
                      { value: stats.persons, label: "Persoane", icon: "fa-users", gradient: "from-green-500 to-emerald-500" },
                      { value: stats.institutions, label: "Instituții", icon: "fa-building", gradient: "from-orange-500 to-red-500" }
                    ].map((stat, i) => (
                      <div 
                        key={i} 
                        className="relative p-3 rounded-xl bg-white border border-gray-200 hover:border-gray-300 transition-all duration-300 group cursor-pointer hover-lift"
                      >
                        <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-0 group-hover:opacity-5 transition-opacity rounded-xl`}></div>
                        <div className="relative text-center">
                          <div className={`w-8 h-8 mx-auto mb-2 rounded-lg bg-gradient-to-br ${stat.gradient} flex items-center justify-center text-white shadow-md`}>
                            <i className={`fas ${stat.icon} text-sm`}></i>
                          </div>
                          <div className="text-xl font-bold text-gray-900 mb-1">
                            {loading ? (
                              <div className="skeleton w-8 h-6 mx-auto"></div>
                            ) : (
                              (stat.value || 0).toLocaleString()
                            )}
                          </div>
                          <div className="text-xs text-gray-600 font-medium">
                            {stat.label}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features section - Modern 2025 Design */}
      <section className="mb-16 fade-in">
        <div className="text-center mb-12">
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-gradient-to-r from-primary-100 to-secondary-100 text-primary-800 text-sm font-semibold mb-6">
            <i className="fas fa-compass mr-2"></i>
            Explorează categoriile
          </div>
          <h2 className="text-modern-heading mb-4">Descoperiți patrimoniul teatral</h2>
          <p className="text-modern-body max-w-3xl mx-auto">
            Platforma STAR oferă acces la informații detaliate despre activitatea teatrală și muzicală din România, într-o experiență digitală modernă pentru 2025.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Link 
              to={feature.link} 
              key={index} 
              className="block group scale-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="card-modern-feature group-hover:scale-105">
                <div className={`w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br ${feature.color.replace('bg-', 'from-').replace('-500', '-400 to-').replace('bg-', '').replace('-500', '-600')} flex items-center justify-center text-white text-xl shadow-lg group-hover:shadow-xl transition-all duration-300`}>
                  <i className={feature.icon}></i>
                </div>
                <h3 className="text-xl font-bold mb-3 text-gray-900 group-hover:text-primary-700 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed mb-6">
                  {feature.description}
                </p>
                <div className="flex items-center justify-center text-primary-600 font-semibold group-hover:text-primary-700 transition-colors">
                  Explorează 
                  <i className="fas fa-arrow-right ml-2 transition-transform duration-300 group-hover:translate-x-1"></i>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Production Showcase Section - Featuring production.png */}
      <section className="mb-12 production-showcase rounded-xl p-8 shadow-modern-lg">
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
            <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-sky-100 rounded-full opacity-30 blur-2xl"></div>
          </div>
        </div>
      </section>          {/* Recent Productions - modernized */}      {/* Latest items section - Date noi introduse */}

      {/* Call to action - modernized */}
      <StandardCard className="text-center bg-gradient-to-r from-gray-800 to-gray-900 border-0 text-white shadow-modern-2xl rounded-xl mb-16 cta-enhanced-shadow">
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