import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import Pagination from '../components/common/Pagination';
import { useAuth } from '../context/AuthContext';
import apiClient from '../services/apiClient';
import externalImageService from '../services/externalImageService';
import { cleanText } from '../utils/htmlUtils';

// Person Card Component with extended info
const PersonCard = ({ person }) => {
  const imageUrl = person.image_url;
  const fullName = person.full_name || person.name || `${person.first_name || ''} ${person.last_name || ''}`.trim() || 'Persoană';
  
  // Get life dates
  const lifeDates = person.dates || (person.birth_year 
    ? `${person.birth_year}${person.death_year ? ` - ${person.death_year}` : ''}` 
    : '');
  
  // Check for name variants
  const hasNameVariants = person.stage_name || person.birth_name || person.other_names;

  return (
    <Link 
      to={`/persoane/${person.id}`}
      className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all duration-200 flex flex-col h-full group"
    >
      {/* Image */}
      <div className="relative h-48 bg-gradient-to-br from-indigo-100 to-blue-50 overflow-hidden">
        {imageUrl ? (
          <img 
            src={imageUrl} 
            alt={fullName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('person'); }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <i className="fas fa-user text-4xl text-indigo-300"></i>
          </div>
        )}
        {person.profession && (
          <div className="absolute top-2 right-2 bg-indigo-600 text-white text-xs px-2 py-1 rounded-full">
            {person.profession}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-semibold text-gray-800 text-base mb-1 line-clamp-2 group-hover:text-indigo-600 transition-colors">
          {cleanText(fullName)}
        </h3>
        
        {/* Life dates */}
        {lifeDates && (
          <p className="text-sm text-gray-500 mb-2">
            <i className="fas fa-calendar-alt text-indigo-400 mr-1 text-xs"></i>
            {lifeDates}
          </p>
        )}

        {/* Name variants highlight */}
        {hasNameVariants && (
          <div className="mb-2">
            {person.stage_name && (
              <p className="text-xs text-purple-600">
                <i className="fas fa-star mr-1"></i>
                Scenă: {cleanText(person.stage_name)}
              </p>
            )}
            {person.other_names && (
              <p className="text-xs text-indigo-600 truncate">
                <i className="fas fa-signature mr-1"></i>
                {cleanText(person.other_names)}
              </p>
            )}
          </div>
        )}

        {/* Extended Info */}
        <div className="mt-auto pt-2 border-t border-gray-100 space-y-1 text-xs">
          {person.nationality && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-indigo-600">
                <i className="fas fa-flag mr-1"></i>Naționalitate:
              </span>{' '}
              {cleanText(person.nationality)}
            </p>
          )}

          {person.birth_place && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-purple-600">
                <i className="fas fa-map-marker-alt mr-1"></i>Loc naștere:
              </span>{' '}
              {cleanText(person.birth_place)}
            </p>
          )}

          {person.specialization && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-teal-600">
                <i className="fas fa-certificate mr-1"></i>Specializare:
              </span>{' '}
              {cleanText(person.specialization)}
            </p>
          )}

          {person.productions_count > 0 && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-pink-600">
                <i className="fas fa-theater-masks mr-1"></i>Spectacole:
              </span>{' '}
              {person.productions_count}
            </p>
          )}
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1 mt-2">
          {person.actor && (
            <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
              Actor
            </span>
          )}
          {person.qualification && (
            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
              {person.qualification}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

// Person Row Component for table view
const PersonRow = ({ person, index }) => {
  const fullName = person.full_name || person.name || `${person.first_name || ''} ${person.last_name || ''}`.trim() || 'Persoană';
  const lifeDates = person.dates || (person.birth_year 
    ? `${person.birth_year}${person.death_year ? ` - ${person.death_year}` : ''}` 
    : '-');
  
  // Name variants for display
  const nameVariants = [person.stage_name, person.birth_name, person.other_names].filter(Boolean).join(', ');

  return (
    <tr className={`hover:bg-indigo-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
      <td className="px-4 py-3 text-sm">
        <Link 
          to={`/persoane/${person.id}`}
          className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-2"
        >
          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden flex-shrink-0">
            {person.image_url ? (
              <img src={person.image_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <i className="fas fa-user text-indigo-400 text-xs"></i>
            )}
          </div>
          {cleanText(fullName)}
        </Link>
      </td>
      <td className="px-4 py-3 text-sm text-purple-700">
        {nameVariants || '-'}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">{lifeDates}</td>
      <td className="px-4 py-3 text-sm text-gray-600">{person.nationality || '-'}</td>
      <td className="px-4 py-3 text-sm text-indigo-700">{person.profession || '-'}</td>
      <td className="px-4 py-3 text-sm text-teal-700">{person.specialization || person.qualification || '-'}</td>
      <td className="px-4 py-3 text-sm text-pink-700">{person.productions_count || '-'}</td>
    </tr>
  );
};

const PersonsListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { canManageContent } = useAuth();
  
  const [persons, setPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [viewMode, setViewMode] = useState('grid');
  
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '24', 10);
  const searchTerm = searchParams.get('search') || '';
  const professionFilter = searchParams.get('profession') || '';

  const fetchPersons = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('limit', limit.toString());
      if (searchTerm) params.set('search', searchTerm);
      if (professionFilter) params.set('profession', professionFilter);

      const response = await apiClient.get(`/persons?${params.toString()}`);
      const data = response.data;
      
      if (data.success !== false) {
        const personList = data.data || data.persons || data || [];
        setPersons(Array.isArray(personList) ? personList : []);
        setTotalCount(data.total || data.totalCount || data.count || personList.length);
      } else {
        setError(data.message || 'Eroare la încărcarea persoanelor.');
      }
    } catch (err) {
      console.error('Error fetching persons:', err);
      setError('Nu s-au putut încărca persoanele.');
    }
    setLoading(false);
  }, [page, limit, searchTerm, professionFilter]);

  useEffect(() => {
    fetchPersons();
  }, [fetchPersons]);

  const handlePageChange = (newPage) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', newPage.toString());
    setSearchParams(params);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const search = formData.get('search');
    const params = new URLSearchParams(searchParams);
    if (search) {
      params.set('search', search);
    } else {
      params.delete('search');
    }
    params.set('page', '1');
    setSearchParams(params);
  };

  const totalPages = Math.ceil(totalCount / limit);

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Persoane', to: null }
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Persoane"
      subtitle={`${totalCount.toLocaleString('ro-RO')} înregistrări`}
      icon="fas fa-users"
      breadcrumbs={breadcrumbs}
      showBackButton={false}
      headerActions={
        canManageContent() && (
          <Link
            to="/admin/persoane/nou"
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <i className="fas fa-plus mr-2"></i>
            Adaugă persoană
          </Link>
        )
      }
    >
      <div className="space-y-6">
        {/* Search and Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <input
                type="text"
                name="search"
                defaultValue={searchTerm}
                placeholder="Caută persoane după nume, profesie, naționalitate..."
                className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
            </div>
            <button
              type="submit"
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Caută
            </button>
          </form>

          {/* View Toggle */}
          <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              Afișare {((page - 1) * limit) + 1} - {Math.min(page * limit, totalCount)} din {totalCount.toLocaleString('ro-RO')} rezultate
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                title="Vizualizare grilă"
              >
                <i className="fas fa-th-large"></i>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'table' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                title="Vizualizare tabel"
              >
                <i className="fas fa-list"></i>
              </button>
            </div>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            <i className="fas fa-exclamation-circle mr-2"></i>
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <i className="fas fa-spinner fa-spin text-3xl text-indigo-400 mb-4"></i>
            <p className="text-gray-600">Se încarcă persoanele...</p>
          </div>
        )}

        {/* Content */}
        {!loading && !error && (
          <>
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {persons.map((person) => (
                  <PersonCard key={person.id} person={person} />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">                    <thead className="bg-gradient-to-r from-indigo-50 to-blue-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Nume</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-purple-700">
                          <i className="fas fa-signature mr-1"></i>Variante nume
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Perioada</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Naționalitate</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-indigo-700">
                          <i className="fas fa-briefcase mr-1"></i>Profesie
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-teal-700">
                          <i className="fas fa-certificate mr-1"></i>Specializare
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-pink-700">
                          <i className="fas fa-theater-masks mr-1"></i>Spectacole
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {persons.map((person, index) => (
                        <PersonRow key={person.id} person={person} index={index} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Empty State */}
            {persons.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-100">
                <i className="fas fa-users text-gray-300 text-5xl mb-4"></i>
                <p className="text-gray-500 text-lg">Nu s-au găsit persoane.</p>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            )}
          </>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default PersonsListPage;
