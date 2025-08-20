import React, { useState, useEffect } from 'react';
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard } from '../components/common';
import apiAdapter from '../services/apiAdapter';
import '../styles/homepage-modern.css';

const HomePage = () => {
  const [recentProductions, setRecentProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('all');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Check for general search parameters
  const generalSearchQuery = searchParams.get('search');
  const isSearchAll = searchParams.get('searchAll') === 'true';
  
  // Existing search parameter (for category-specific search)
  const titleSearchQuery = searchParams.get('title');
    // Use the appropriate search query
  const effectiveSearchQuery = isSearchAll ? generalSearchQuery : (titleSearchQuery || generalSearchQuery);
  
  const [stats, setStats] = useState({
    productions: 0,
    works: 0,
    persons: 0,
    institutions: 0
  });
    useEffect(() => {
    const fetchData = async () => {
      try {
        // Get recent productions using Directus adapter
        const productionsData = await apiAdapter.getProductions({ 
          limit: 4, 
          sort: 'premiere_date' 
        });        setRecentProductions(productionsData.data || []);
        
        // Get stats using API adapter
        const statsData = await apiAdapter.getStatistics();
        if (statsData) {
          setStats(statsData);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);
    const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    // If searching in all categories, redirect to spectacole with special param
    if (searchCategory === 'all') {
      navigate(`/spectacole?search=${encodeURIComponent(searchQuery)}&searchAll=true`);
      return;
    }
    
    // Map the category to the correct route and parameter name
    const routeMap = {
      'productions': '/spectacole',
      'works': '/lucrari',
      'persons': '/persoane',
      'institutions': '/institutii'
    };
    
    // Map the search parameter name based on category
    const paramMap = {
      'productions': 'title',
      'works': 'title',
      'persons': 'name',
      'institutions': 'name'
    };
    
    const route = routeMap[searchCategory];
    const paramName = paramMap[searchCategory];
    
    navigate(`${route}?${paramName}=${encodeURIComponent(searchQuery)}`);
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
      color: "bg-blue-500",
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
              backgroundImage: 'url("/assets/images/production.png")', 
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              mixBlendMode: 'soft-light'
            }}
          ></div>
        </div>

        <div className="container mx-auto relative z-20 px-4 py-16 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 items-center">
            {/* Left column - Text */}
            <div className="text-left space-y-6 md:pr-12">p, </div>
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary-100 text-primary-800 text-sm font-medium mb-2">
                <span className="w-2 h-2 rounded-full bg-primary-600 mr-2"></span>
                Platformă digitală de patrimoniu
              </div>
              
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-primary-900 leading-none">
                <span className="block">STAR</span>
                <span className="text-xl md:text-2xl font-normal text-primary-700 mt-2 block">
                  Repertoriul spectacolelor teatrale și muzicale
                </span>
              </h1>
              
              <p className="text-lg text-gray-700 max-w-xl"></p>
                Explorează colecția digitală completă a artelor spectacolului din România — într-o experiență modernă și accesibilă.
              </p>
                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Link to="/spectacole" className="px-6 py-3 bg-primary-600 text-white font-medium rounded-md hover:bg-primary-700 transition-all duration-200 flex items-center justify-center btn-primary-shadow">
                  <span>Explorează colecția</span>
                  <i className="fas fa-arrow-right ml-2"></i>
                </Link>
                <Link to="/about" className="px-6 py-3 bg-white bg-opacity-50 text-primary-700 font-medium rounded-md border border-primary-200 hover:bg-white transition-all duration-200 shadow-modern-sm hover:shadow-modern-md">
                  Despre proiect
                </Link>
              </div>
            </div>
            
            {/* Right column - Search & Stats */}
            <div className="relative mt-8 md:mt-0"> nu </div>
              <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full bg-primary-200 opacity-50 blur-3xl"></div>
                {/* Search card */}
              <div className="relative bg-white rounded-xl p-5 shadow-modern-lg border border-gray-100 search-card-elevated">
                <h3 className="text-lg font-medium text-primary-800 mb-4">Caută în arhivă</h3>
                
                <form onSubmit={handleSearch} className="space-y-3">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <i className="fas fa-search text-gray-400"></i>
                    </div>
                    <input 
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="block w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-300"
                      placeholder="Nume, titlu, instituție..."
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={searchCategory}
                      onChange={(e) => setSearchCategory(e.target.value)}
                      className="w-full py-2 px-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-700"
                    >
                      <option value="all">Toate categoriile</option>
                      <option value="productions">Spectacole</option>
                      <option value="works">Lucrări</option>
                      <option value="persons">Persoane</option>
                      <option value="institutions">Instituții</option>
                    </select>
                      <button 
                      type="submit"
                      className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-lg transition-all duration-200 btn-primary-shadow"
                    >
                      Caută
                    </button>
                  </div>
                </form>
                  {/* Quick stats */}                <div className="mt-6 grid grid-cols-2 gap-3">
                  {[
                    { value: stats.productions, label: "Spectacole", icon: "fa-theater-masks" },
                    { value: stats.works, label: "Lucrări", icon: "fa-book-open" },
                    { value: stats.persons, label: "Persoane", icon: "fa-users" },
                    { value: stats.institutions, label: "Instituții", icon: "fa-building" }                  ].map((stat, i) => (
                    <div key={i} className="px-3 py-3 rounded-lg bg-gradient-to-b from-white to-gray-50 hover:shadow-modern-md transition-all duration-200 border border-gray-100 text-center group stats-card-hover"</div>
                      <div className="text-xs text-primary-600 mb-1 opacity-75 group-hover:opacity-100">{stat.label}</div>
                      <div className="flex items-center justify-center space-x-2">
                        <i className={`fas ${stat.icon} text-primary-400 group-hover:text-primary-500 transition-colors`}></i>
                        <div className="text-xl font-bold text-gray-800 group-hover:text-primary-700 transition-colors">
                          {loading ? '-' : (stat.value || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>      </section>

      {/* Features section - modernized */}
      <section className="mb-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">Explorați baza noastră de date</h2>
          <p className="max-w-2xl mx-auto text-gray-600">
            Platforma STAR oferă acces la informații detaliate despre activitatea teatrală și muzicală din România.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"</div>
          {features.map((feature, index) => (            <Link 
              to={feature.link} 
              key={index} 
              className="block group feature-card-hover"
            >
              <StandardCard
                className="h-full hover:shadow-modern-xl transition-all duration-300 transform group-hover:-translate-y-2 overflow-hidden border-t-4 shadow-modern-md"
                style={{ borderTopColor: feature.color.replace('bg-', 'rgb(var(--color-') + '-rgb))' }}
              >                <div className={`${feature.color} w-14 h-14 rounded-full mb-4 flex items-center justify-center text-white text-xl shadow-modern-md group-hover:scale-110 transition-transform duration-300 floating-action`}>
                  <i className={feature.icon}></i>
                </div>
                <h3 className="text-xl font-semibold mb-3 text-gray-800">{feature.title}</h3>
                <p className="text-gray-600 text-sm line-clamp-3">{feature.description}</p>
                <div className="mt-4 flex items-center text-primary-600 font-medium group-hover:text-primary-700">
                  Explorează <i className="fas fa-arrow-right ml-2 transition-transform duration-300 group-hover:translate-x-1"></i>
                </div>
              </StandardCard>
            </Link>          ))}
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
            
            <p className="text-lg text-gray-600 leading-relaxed"></p>
              Platforma STAR prezintă o colecție unică de spectacole, lucrări și personalități 
              din domeniul teatrului și artelor interpretative din România. Explorează secole 
              de tradiție artistică într-o experiență digitală modernă.
            </p>
            
            <div className="flex gap-4">
              <Link 
                to="/spectacole" 
                className="px-6 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-all duration-200 btn-primary-shadow"
              >
                <i className="fas fa-theater-masks mr-2"></i>
                Vezi spectacole
              </Link>
              <Link 
                to="/lucrari" 
                className="px-6 py-3 bg-white text-primary-600 border border-primary-200 rounded-lg font-medium hover:bg-primary-50 transition-all duration-200 shadow-modern-sm hover:shadow-modern-md"
              >
                <i className="fas fa-book mr-2"></i>
                Explorează lucrări
              </Link>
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
      </section>          {/* Recent Productions - modernized */}
      <StandardCard 
        className="mb-12 border-0 shadow-modern-md bg-gradient-to-b from-gray-50 to-white"
        title="Premiere recente"
        headerActions={
          <Link to="/spectacole" className="text-primary-600 font-medium hover:text-primary-700 flex items-center text-sm bg-white px-3 py-1 rounded-full shadow-modern-sm hover:shadow-modern-md transition-all duration-200">
            <i className="fas fa-theater-masks text-primary-500 mr-2"></i>
            Vezi toate <i className="fas fa-arrow-right ml-2"></i>
          </Link>
        }
      >
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading ? (            Array(4).fill().map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-4 animate-pulse shadow-modern-sm"></div>
                <div className="w-full h-40 bg-gray-200 rounded-lg mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-5/6"></div>
              </div>
            ))
          ) : recentProductions.length > 0 ? (
            recentProductions.map((production, index) => (              <Link 
                to={`/spectacole/${production.id}`} 
                key={production.id} 
                className="bg-white rounded-xl p-4 hover:shadow-modern-lg transition-all duration-300 group block shadow-modern-sm production-card-hover"
              >
                <div className="w-full h-40 bg-gray-200 rounded-lg mb-4 overflow-hidden production-image-container">
                  {production.image ? (
                    <img 
                      src={production.image} 
                      alt={production.title} 
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary-50 text-primary-300">
                      <i className="fas fa-theater-masks text-2xl"></i>
                    </div>
                  )}
                </div>
                <h3 className="font-semibold mb-2 group-hover:text-primary-600 transition-colors">{production.title}</h3>
                <div className="flex items-center text-gray-500 text-xs mb-1">
                  <i className="fas fa-building mr-1 text-gray-400"></i>
                  {production.institution?.name || "Instituție necunoscută"}
                </div>
                <div className="flex items-center text-xs text-gray-400">
                  <i className="fas fa-calendar-alt mr-1"></i>
                  Premiera: {production.premiereDate ? new Date(production.premiereDate).toLocaleDateString('ro-RO') : 'Necunoscută'}
                </div>
              </Link>
            ))
          ) : (
            <div className="col-span-full text-center py-8 text-gray-500">
              Nu există spectacole recente disponibile.
            </div>
          )}
        </div>
      </StandardCard>        {/* Call to action - modernized */}
      <StandardCard className="text-center bg-gradient-to-r from-gray-800 to-gray-900 border-0 text-white shadow-modern-2xl rounded-xl mb-16 cta-enhanced-shadow">
        <h2 className="text-2xl font-bold mb-4">Doriți să contribuiți la baza de date?</h2>
        <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
          Sprijiniți documentarea artelor spectacolului din România prin contribuții la repertoriul STAR.
          Deveniți parte din comunitatea care păstrează și promovează patrimoniul cultural românesc.
        </p>        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/contact" className="px-6 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-all duration-200 shadow-primary-lg hover:shadow-primary btn-primary-shadow">
            <i className="fas fa-paper-plane mr-2"></i>
            Contactați-ne
          </Link>
          <Link to="/register" className="px-6 py-3 bg-white text-gray-800 rounded-lg font-medium hover:bg-gray-100 transition-all duration-200 shadow-modern-md hover:shadow-modern-lg btn-shadow-hover">
            <i className="fas fa-user-plus mr-2"></i>
            Creați un cont
          </Link>
        </div>
      </StandardCard>
    </StandardPageLayout>
  );
};

export default HomePage;