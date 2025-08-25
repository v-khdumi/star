import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import { StandardCard, StandardButton } from '../components/common';
import apiAdapter from '../services/apiAdapter';
import '../styles/homepage-modern.css';

const SpectacolePage = () => {
  const [recentProductions, setRecentProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [stats, setStats] = useState({
    productions: 0,
    works: 0,
    persons: 0,
    institutions: 0
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Get stats using API adapter
        const statsData = await apiAdapter.getStatistics();
        if (statsData) {
          setStats(statsData);
        }
        
        // Get recent productions
        const productionsResponse = await apiAdapter.getProductions({ limit: 8 });
        if (productionsResponse?.data) {
          setRecentProductions(productionsResponse.data);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  // Define features
  const features = [
    {
      icon: 'fas fa-theater-masks',
      title: 'Spectacole Teatrale',
      description: 'Explorează baza de date cu spectacole teatrale din România.',
      link: '/spectacole',
      color: 'bg-purple-500'
    },
    {
      icon: 'fas fa-book-open',
      title: 'Lucrări Literare',
      description: 'Descoperă colecția de lucrări și texte teatrale.',
      link: '/lucrari',
      color: 'bg-blue-500'
    },
    {
      icon: 'fas fa-users',
      title: 'Personalități',
      description: 'Informații despre actori, regizori și dramaturgi.',
      link: '/persoane',
      color: 'bg-green-500'
    },
    {
      icon: 'fas fa-building',
      title: 'Instituții',
      description: 'Teatre și instituții culturale din România.',
      link: '/institutii',
      color: 'bg-orange-500'    }
  ];

  return (
    <StandardPageLayout 
      title="STAR - Spectacole Teatrale și Artistice Românești"
      description="Platforma digitală pentru patrimoniul teatral și muzical românesc"
      canonical="/spectacole"
    >
      {/* Hero Section */}
      <section className="mb-16 hero-section">
        <div className="text-center space-y-6">
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-primary-100 text-primary-800 text-sm font-medium">
            <span className="w-2 h-2 rounded-full bg-primary-600 mr-2"></span>
            Platforma digitală STAR
          </div>
          
          <div className="space-y-4">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 leading-tight">
              <span className="block">
                Repertoriul spectacolelor teatrale și muzicale
              </span>
            </h1>
            
            <p className="text-lg text-gray-700 max-w-xl mx-auto">
              Explorează colecția digitală completă a artelor spectacolului din România — într-o experiență modernă și accesibilă.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3 pt-4 justify-center">
              <StandardButton
                as={Link}
                to="/spectacole"
                size="lg"
                variant="primary"
                className="justify-center"
              >
                <span>Explorează colecția</span>
                <i className="fas fa-arrow-right ml-2"></i>
              </StandardButton>
              <StandardButton
                as={Link}
                to="/about"
                size="lg"
                variant="outline"
                className="justify-center"
              >
                <span>Despre proiect</span>
              </StandardButton>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="mt-16">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {[
              { value: stats.productions, label: "Spectacole", icon: "fa-theater-masks" },
              { value: stats.works, label: "Lucrări", icon: "fa-book-open" },
              { value: stats.persons, label: "Persoane", icon: "fa-users" },
              { value: stats.institutions, label: "Instituții", icon: "fa-building" }
            ].map((stat, i) => (
              <div key={i} className="px-3 py-3 rounded-lg bg-gradient-to-b from-white to-gray-50 hover:shadow-modern-md transition-all duration-200 border border-gray-100 text-center group stats-card-hover">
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
      </section>

      {/* Features section */}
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
              className="block group feature-card-hover"
            >
              <StandardCard
                className="h-full hover:shadow-modern-xl transition-all duration-300 transform group-hover:-translate-y-2 overflow-hidden border-t-4 shadow-modern-md"
                style={{ borderTopColor: feature.color.replace('bg-', '').replace('500', '') }}
              >
                <div className={`${feature.color} w-14 h-14 rounded-full mb-4 flex items-center justify-center text-white text-xl shadow-modern-md group-hover:scale-110 transition-transform duration-300`}>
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

      {/* Recent Productions */}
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
          {loading ? (
            Array(4).fill().map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-4 animate-pulse shadow-modern-sm">
                <div className="h-3 bg-gray-200 rounded w-full mb-3"></div>
                <div className="h-3 bg-gray-200 rounded w-4/5 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-3/5"></div>
              </div>
            ))
          ) : recentProductions.length > 0 ? (
            recentProductions.map((production, index) => (
              <Link
                key={production.id || index}
                to={`/spectacole/${production.id}`}
                className="block bg-white rounded-xl p-4 hover:shadow-modern-md transition-all duration-200 border border-gray-100 group"
              >
                <h4 className="font-semibold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors line-clamp-2">
                  {production.title || production.name}
                </h4>
                <p className="text-sm text-gray-600 mb-2">
                  {production.institution_name || production.institution}
                </p>
                <p className="text-xs text-gray-500">
                  {production.premiere_date ? new Date(production.premiere_date).getFullYear() : 'N/A'}
                </p>
              </Link>
            ))
          ) : (
            <div className="col-span-full text-center py-8 text-gray-500">
              Nu există spectacole disponibile momentan.
            </div>
          )}
        </div>
      </StandardCard>

      {/* Call to action */}
      <StandardCard className="text-center bg-gradient-to-r from-gray-800 to-gray-900 border-0 text-white shadow-modern-2xl rounded-xl mb-16">
        <h2 className="text-2xl font-bold mb-4">Doriți să contribuiți la baza de date?</h2>
        <p className="mb-6 text-gray-300">
          Ajutați-ne să extindem colecția cu informații despre spectacole, lucrări și personalități din teatrul românesc.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <StandardButton
            as={Link}
            to="/contact"
            variant="primary"
            className="bg-white text-gray-900 hover:bg-gray-100"
          >
            <i className="fas fa-envelope mr-2"></i>
            Contactează-ne
          </StandardButton>
          <StandardButton
            as={Link}
            to="/about"
            variant="outline"
            className="border-white text-white hover:bg-white hover:text-gray-900"
          >
            <i className="fas fa-info-circle mr-2"></i>
            Află mai multe
          </StandardButton>
        </div>
      </StandardCard>
    </StandardPageLayout>
  );
};

export default SpectacolePage;
