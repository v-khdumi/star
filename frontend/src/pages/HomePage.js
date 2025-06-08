import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard } from '../components/common';

const HomePage = () => {
  const [recentProductions, setRecentProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('all');
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    productions: 0,
    works: 0,
    persons: 0,
    institutions: 0
  });
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Get recent productions - if this API endpoint exists
        const productionsRes = await axios.get('/api/productions', { 
          params: { limit: 4, sort: 'premiereDate' } 
        });
        setRecentProductions(productionsRes.data.productions || []);
        
        // Get stats - these would need to be created as endpoints
        const statsRes = await axios.get('/api/statistics');
        if (statsRes.data) {
          setStats(statsRes.data);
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
    
    // Map the category to the correct route
    const routeMap = {
      'all': '/search',
      'productions': '/spectacole',
      'works': '/lucrari',
      'persons': '/persoane',
      'institutions': '/institutii'
    };
    
    navigate(`${routeMap[searchCategory]}?q=${encodeURIComponent(searchQuery)}`);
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
      <section className="relative mt-6 md:mt-10 mb-16 rounded-xl overflow-hidden bg-gradient-to-br from-blue-50 via-blue-100 to-sky-200">
        <div className="absolute inset-0 w-full h-full opacity-20">
          <div className="absolute inset-0 bg-gradient-to-br from-primary-100 to-primary-300"></div>
          <div
            className="absolute inset-0 z-10" 
            style={{
              backgroundImage: 'url("https://star.cimec.ro/assets/images/image-6.jpg")', 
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
                  Sistemul Teatral și de Artă Românesc
                </span>
              </h1>
              
              <p className="text-lg text-gray-700 max-w-xl">
                Explorează colecția digitală completă a artelor spectacolului din România — într-o experiență modernă și accesibilă.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Link to="/spectacole" className="px-6 py-3 bg-primary-600 text-white font-medium rounded-md hover:bg-primary-700 transition-colors flex items-center justify-center">
                  <span>Explorează colecția</span>
                  <i className="fas fa-arrow-right ml-2"></i>
                </Link>
                <Link to="/about" className="px-6 py-3 bg-white bg-opacity-50 text-primary-700 font-medium rounded-md border border-primary-200 hover:bg-white transition-colors">
                  Despre proiect
                </Link>
              </div>
            </div>
            
            {/* Right column - Search & Stats */}
            <div className="relative mt-8 md:mt-0">
              <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full bg-primary-200 opacity-50 blur-3xl"></div>
              
              {/* Search card */}
              <div className="relative bg-white rounded-xl p-5 shadow-lg border border-gray-100">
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
                      className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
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
                    { value: stats.institutions, label: "Instituții", icon: "fa-building" }
                  ].map((stat, i) => (
                    <div key={i} className="px-3 py-3 rounded-lg bg-gradient-to-b from-white to-gray-50 hover:shadow-md transition-all duration-200 border border-gray-100 text-center group">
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
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Link 
              to={feature.link} 
              key={index} 
              className="block group"
            >
              <StandardCard
                className="h-full hover:shadow-lg transition-all duration-300 transform group-hover:-translate-y-1 overflow-hidden border-t-4"
                style={{ borderTopColor: feature.color.replace('bg-', 'rgb(var(--color-') + '-rgb))' }}
              >
                <div className={`${feature.color} w-14 h-14 rounded-full mb-4 flex items-center justify-center text-white text-xl shadow-md group-hover:scale-110 transition-transform duration-300`}>
                  <i className={feature.icon}></i>
                </div>
                <h3 className="text-xl font-semibold mb-3 text-gray-800">{feature.title}</h3>
                <p className="text-gray-600 text-sm line-clamp-3">{feature.description}</p>
                <div className="mt-4 flex items-center text-primary-600 font-medium group-hover:text-primary-700">
                  Explorează <i className="fas fa-arrow-right ml-2 transition-transform duration-300 group-hover:translate-x-1"></i>
                </div>
              </StandardCard>
            </Link>
          ))}
        </div>
      </section>      
      
      {/* Recent Productions - modernized */}
      <StandardCard 
        className="mb-12 border-0 shadow-sm bg-gradient-to-b from-gray-50 to-white"
        title={<span className="flex items-center"><i className="fas fa-star-of-life text-primary-500 mr-2"></i>Premiere recente</span>}
        headerAction={
          <Link to="/spectacole" className="text-primary-600 font-medium hover:text-primary-700 flex items-center text-sm bg-white px-3 py-1 rounded-full shadow-sm hover:shadow transition-all">
            Vezi toate <i className="fas fa-arrow-right ml-2"></i>
          </Link>
        }
      >
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading ? (
            Array(4).fill().map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-4 animate-pulse shadow-sm">
                <div className="w-full h-40 bg-gray-200 rounded-lg mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-5/6"></div>
              </div>
            ))
          ) : recentProductions.length > 0 ? (
            recentProductions.map((production, index) => (
              <Link 
                to={`/spectacole/${production.id}`} 
                key={production.id} 
                className="bg-white rounded-xl p-4 hover:shadow-md transition-all duration-300 group block shadow-sm"
              >
                <div className="w-full h-40 bg-gray-200 rounded-lg mb-4 overflow-hidden">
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
      </StandardCard>
        {/* Call to action - modernized */}
      <StandardCard className="text-center bg-gradient-to-r from-gray-800 to-gray-900 border-0 text-white shadow-xl rounded-xl mb-16">
        <h2 className="text-2xl font-bold mb-4">Doriți să contribuiți la baza de date?</h2>
        <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
          Sprijiniți documentarea artelor spectacolului din România prin contribuții la repertoriul STAR.
          Deveniți parte din comunitatea care păstrează și promovează patrimoniul cultural românesc.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/contact" className="px-6 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors shadow-md hover:shadow-lg">
            <i className="fas fa-paper-plane mr-2"></i>
            Contactați-ne
          </Link>
          <Link to="/register" className="px-6 py-3 bg-white text-gray-800 rounded-lg font-medium hover:bg-gray-100 transition-colors shadow-md hover:shadow-lg">
            <i className="fas fa-user-plus mr-2"></i>
            Creați un cont
          </Link>
        </div>
      </StandardCard>
    </StandardPageLayout>
  );
};

export default HomePage;