import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import Pagination from '../components/common/Pagination';
import { useAuth } from '../context/AuthContext';
import apiClient from '../services/apiClient';
import externalImageService from '../services/externalImageService';
import { cleanText } from '../utils/htmlUtils';

// Work Card Component with extended info
const WorkCard = ({ work }) => {
  const imageUrl = work.image_url;
  const title = work.name_ro || work.title || work.name_original || 'Lucrare';
  // Get author from multiple sources
  const author = work.author || work.author_name || work.author_from_junction || work.work_author || '';
  const publicationPlace = work.publication_place || work.place_of_publication || '';

  return (
    <Link 
      to={`/lucrari/${work.id}`}
      className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all duration-200 flex flex-col h-full group"
    >
      {/* Image */}
      <div className="relative h-48 bg-gradient-to-br from-purple-100 to-pink-50 overflow-hidden">
        {imageUrl ? (
          <img 
            src={imageUrl} 
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('work'); }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <i className="fas fa-book text-4xl text-purple-300"></i>
          </div>
        )}
        {work.genre && (
          <div className="absolute top-2 right-2 bg-purple-600 text-white text-xs px-2 py-1 rounded-full">
            {work.genre}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-semibold text-gray-800 text-base mb-1 line-clamp-2 group-hover:text-purple-600 transition-colors">
          {cleanText(title)}
        </h3>
        
        {/* Author */}
        {author && (
          <p className="text-sm text-gray-500 mb-2">
            <i className="fas fa-user-edit text-purple-400 mr-1 text-xs"></i>
            de {cleanText(author)}
          </p>
        )}

        {/* Extended Info */}
        <div className="mt-auto pt-2 border-t border-gray-100 space-y-1 text-xs">
          {work.original_language && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-indigo-600">
                <i className="fas fa-language mr-1"></i>Limbă:
              </span>{' '}
              {cleanText(work.original_language)}
            </p>
          )}

          {publicationPlace && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-purple-600">
                <i className="fas fa-map-marker-alt mr-1"></i>Loc publicare:
              </span>{' '}
              {cleanText(publicationPlace)}
            </p>
          )}

          {work.publication_year && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-teal-600">
                <i className="fas fa-calendar mr-1"></i>An publicare:
              </span>{' '}
              {work.publication_year}
            </p>
          )}

          {work.productions_count > 0 && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-pink-600">
                <i className="fas fa-theater-masks mr-1"></i>Spectacole:
              </span>{' '}
              {work.productions_count}
            </p>
          )}
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1 mt-2">
          {work.type && (
            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
              {work.type}
            </span>
          )}
          {work.category && (
            <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
              {work.category}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

// Work Row Component for table view
const WorkRow = ({ work, index }) => {
  const title = work.name_ro || work.title || work.name_original || 'Lucrare';
  // Get author from multiple sources
  const author = work.author || work.author_name || work.author_from_junction || work.work_author || '-';
  const publicationPlace = work.publication_place || work.place_of_publication || '-';

  return (
    <tr className={`hover:bg-purple-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
      <td className="px-4 py-3 text-sm">
        <Link 
          to={`/lucrari/${work.id}`}
          className="font-medium text-purple-600 hover:text-purple-800 hover:underline"
        >
          {cleanText(title)}
        </Link>
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">{cleanText(author)}</td>
      <td className="px-4 py-3 text-sm text-indigo-700">{work.genre || '-'}</td>
      <td className="px-4 py-3 text-sm text-gray-600">{work.original_language || '-'}</td>
      <td className="px-4 py-3 text-sm text-purple-700">{cleanText(publicationPlace)}</td>
      <td className="px-4 py-3 text-sm text-teal-700">{work.publication_year || '-'}</td>
      <td className="px-4 py-3 text-sm text-pink-700">{work.productions_count || '-'}</td>
    </tr>
  );
};

const WorksListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { canManageContent } = useAuth();
  
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [viewMode, setViewMode] = useState('grid');
  
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '24', 10);
  const searchTerm = searchParams.get('search') || '';
  const genreFilter = searchParams.get('genre') || '';

  const fetchWorks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('limit', limit.toString());
      if (searchTerm) params.set('search', searchTerm);
      if (genreFilter) params.set('genre', genreFilter);

      const response = await apiClient.get(`/works?${params.toString()}`);
      const data = response.data;
      
      if (data.success !== false) {
        const workList = data.data || data.works || data || [];
        setWorks(Array.isArray(workList) ? workList : []);
        setTotalCount(data.total || data.totalCount || data.count || workList.length);
      } else {
        setError(data.message || 'Eroare la încărcarea lucrărilor.');
      }
    } catch (err) {
      console.error('Error fetching works:', err);
      setError('Nu s-au putut încărca lucrările.');
    }
    setLoading(false);
  }, [page, limit, searchTerm, genreFilter]);

  useEffect(() => {
    fetchWorks();
  }, [fetchWorks]);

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
    { label: 'Lucrări', to: null }
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Lucrări"
      subtitle={`${totalCount.toLocaleString('ro-RO')} înregistrări`}
      icon="fas fa-book"
      breadcrumbs={breadcrumbs}
      showBackButton={false}
      headerActions={
        canManageContent() && (
          <Link
            to="/admin/lucrari/nou"
            className="inline-flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            <i className="fas fa-plus mr-2"></i>
            Adaugă lucrare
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
                placeholder="Caută lucrări după titlu, autor, gen..."
                className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
            </div>
            <button
              type="submit"
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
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
                className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                title="Vizualizare grilă"
              >
                <i className="fas fa-th-large"></i>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'table' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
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
            <i className="fas fa-spinner fa-spin text-3xl text-purple-400 mb-4"></i>
            <p className="text-gray-600">Se încarcă lucrările...</p>
          </div>
        )}

        {/* Content */}
        {!loading && !error && (
          <>
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {works.map((work) => (
                  <WorkCard key={work.id} work={work} />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gradient-to-r from-purple-50 to-pink-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Titlu</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                          <i className="fas fa-user-edit mr-1"></i>Autor
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-indigo-700">
                          <i className="fas fa-tag mr-1"></i>Gen
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Limbă</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-purple-700">
                          <i className="fas fa-map-marker-alt mr-1"></i>Loc publicare
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-teal-700">
                          <i className="fas fa-calendar mr-1"></i>An
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-pink-700">
                          <i className="fas fa-theater-masks mr-1"></i>Spectacole
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {works.map((work, index) => (
                        <WorkRow key={work.id} work={work} index={index} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Empty State */}
            {works.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-100">
                <i className="fas fa-book text-gray-300 text-5xl mb-4"></i>
                <p className="text-gray-500 text-lg">Nu s-au găsit lucrări.</p>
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

export default WorksListPage;
