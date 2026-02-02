// filepath: c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\src\pages\ProductionsListPage.js
import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import Pagination from '../components/common/Pagination';
import { useAuth } from '../context/AuthContext';
import apiClient from '../services/apiClient';
import externalImageService from '../services/externalImageService';
import { cleanText } from '../utils/htmlUtils';

// Production Card Component with extended info
const ProductionCard = ({ production }) => {
  const imageUrl = production.image_url || production.poster_url || production.image;
  
  // Get work info - from multiple sources
  const workTitle = production.work_title || production.work_name || production.work_name_ro || production.work_name_original || '';
  // Get author from multiple sources including work_author and author_from_junction
  const workAuthor = production.work_author || production.author || production.author_name || production.author_from_junction || '';
  
  // Get creative team info
  const director = production.director || production.stage_director || '';
  const musicComposer = production.music_composer || production.composer || production.music || production.work_composer || '';
  const librettist = production.librettist || production.libret || production.work_librettist || '';

  return (
    <Link 
      to={`/spectacole/${production.id}`}
      className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all duration-200 flex flex-col h-full group"
    >
      {/* Image */}
      <div className="relative h-48 bg-gradient-to-br from-indigo-100 to-purple-50 overflow-hidden">
        {imageUrl ? (
          <img 
            src={imageUrl} 
            alt={production.title || production.title_ro}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => { e.target.onerror = null; e.target.src = externalImageService.getFallbackImage('production'); }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <i className="fas fa-theater-masks text-4xl text-indigo-300"></i>
          </div>
        )}
        {production.premiere_year && (
          <div className="absolute top-2 right-2 bg-indigo-600 text-white text-xs px-2 py-1 rounded-full">
            {production.premiere_year}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-semibold text-gray-800 text-base mb-1 line-clamp-2 group-hover:text-indigo-600 transition-colors">
          {cleanText(production.title_ro || production.title || production.name_ro || 'Spectacol')}
        </h3>
        
        {/* Institution */}
        {production.institution_name && (
          <p className="text-sm text-gray-500 mb-2 line-clamp-1">
            <i className="fas fa-building text-indigo-400 mr-1 text-xs"></i>
            {production.institution_name}
          </p>
        )}

        {/* Extended Info Section */}
        <div className="mt-auto pt-2 border-t border-gray-100 space-y-1 text-xs">
          {/* Work and Author */}
          {workTitle && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-purple-600">
                <i className="fas fa-book mr-1"></i>Lucrare:
              </span>{' '}
              {cleanText(workTitle)}
              {workAuthor && <span className="text-gray-500"> de {cleanText(workAuthor)}</span>}
            </p>
          )}

          {/* Director */}
          {director && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-indigo-600">
                <i className="fas fa-user-tie mr-1"></i>Regie:
              </span>{' '}
              {cleanText(director)}
            </p>
          )}

          {/* Music Composer */}
          {musicComposer && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-pink-600">
                <i className="fas fa-music mr-1"></i>Muzică:
              </span>{' '}
              {cleanText(musicComposer)}
            </p>
          )}

          {/* Librettist */}
          {librettist && (
            <p className="text-gray-600 line-clamp-1">
              <span className="font-medium text-teal-600">
                <i className="fas fa-pen-fancy mr-1"></i>Libret:
              </span>{' '}
              {cleanText(librettist)}
            </p>
          )}
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1 mt-2">
          {production.genre && (
            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
              {production.genre}
            </span>
          )}
          {production.production_type && (
            <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
              {production.production_type}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

// Production Row Component for table view
const ProductionRow = ({ production, index }) => {
  const workTitle = production.work_title || production.work_name || production.work_name_ro || production.work_name_original || '-';
  // Get author from multiple sources
  const workAuthor = production.work_author || production.author || production.author_name || production.author_from_junction || '-';
  const director = production.director || production.stage_director || '-';
  const musicComposer = production.music_composer || production.composer || production.music || production.work_composer || '-';
  const librettist = production.librettist || production.libret || production.work_librettist || '-';

  return (
    <tr className={`hover:bg-indigo-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
      <td className="px-4 py-3 text-sm">
        <Link 
          to={`/spectacole/${production.id}`}
          className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
        >
          {cleanText(production.title_ro || production.title || production.name_ro || 'Spectacol')}
        </Link>
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {production.institution_name || '-'}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {production.premiere_year || '-'}
      </td>
      <td className="px-4 py-3 text-sm text-purple-700">
        {cleanText(workTitle)}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {cleanText(workAuthor)}
      </td>
      <td className="px-4 py-3 text-sm text-indigo-700">
        {cleanText(director)}
      </td>
      <td className="px-4 py-3 text-sm text-pink-700">
        {cleanText(musicComposer)}
      </td>
      <td className="px-4 py-3 text-sm text-teal-700">
        {cleanText(librettist)}
      </td>
    </tr>
  );
};

const ProductionsListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { canManageContent } = useAuth();
  
  const [productions, setProductions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'table'
  
  // Pagination
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '24', 10);
  
  // Filters
  const searchTerm = searchParams.get('search') || '';
  const yearFilter = searchParams.get('year') || '';
  const genreFilter = searchParams.get('genre') || '';
  const institutionFilter = searchParams.get('institution') || '';

  const fetchProductions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('limit', limit.toString());
      if (searchTerm) params.set('search', searchTerm);
      if (yearFilter) params.set('year', yearFilter);
      if (genreFilter) params.set('genre', genreFilter);
      if (institutionFilter) params.set('institution', institutionFilter);
      
      // Request extended fields for list view
      params.set('include', 'work,director,music_composer,librettist');

      const response = await apiClient.get(`/productions?${params.toString()}`);
      const data = response.data;
      
      if (data.success !== false) {
        const productionList = data.data || data.productions || data || [];
        setProductions(Array.isArray(productionList) ? productionList : []);
        setTotalCount(data.total || data.totalCount || data.count || productionList.length);
      } else {
        setError(data.message || 'Eroare la încărcarea spectacolelor.');
      }
    } catch (err) {
      console.error('Error fetching productions:', err);
      setError('Nu s-au putut încărca spectacolele.');
    }
    setLoading(false);
  }, [page, limit, searchTerm, yearFilter, genreFilter, institutionFilter]);

  useEffect(() => {
    fetchProductions();
  }, [fetchProductions]);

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
    { label: 'Spectacole', to: null }
  ];

  return (
    <StandardPageLayout
      backgroundColor="bg-[#f7f8fa]"
      title="Spectacole"
      subtitle={`${totalCount.toLocaleString('ro-RO')} înregistrări`}
      icon="fas fa-theater-masks"
      breadcrumbs={breadcrumbs}
      showBackButton={false}
      headerActions={
        canManageContent() && (
          <Link
            to="/admin/spectacole/nou"
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <i className="fas fa-plus mr-2"></i>
            Adaugă spectacol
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
                placeholder="Caută spectacole după titlu, instituție, regizor..."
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
            <p className="text-gray-600">Se încarcă spectacolele...</p>
          </div>
        )}

        {/* Content */}
        {!loading && !error && (
          <>
            {viewMode === 'grid' ? (
              /* Grid View */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {productions.map((production) => (
                  <ProductionCard key={production.id} production={production} />
                ))}
              </div>
            ) : (
              /* Table View */
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gradient-to-r from-indigo-50 to-purple-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Titlu</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Instituție</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">An</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-purple-700">
                          <i className="fas fa-book mr-1"></i>Lucrare
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Autor</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-indigo-700">
                          <i className="fas fa-user-tie mr-1"></i>Regie
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-pink-700">
                          <i className="fas fa-music mr-1"></i>Muzică
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-teal-700">
                          <i className="fas fa-pen-fancy mr-1"></i>Libret
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {productions.map((production, index) => (
                        <ProductionRow key={production.id} production={production} index={index} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Empty State */}
            {productions.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-100">
                <i className="fas fa-theater-masks text-gray-300 text-5xl mb-4"></i>
                <p className="text-gray-500 text-lg">Nu s-au găsit spectacole.</p>
                {searchTerm && (
                  <p className="text-gray-400 text-sm mt-2">
                    Încercați să modificați criteriile de căutare.
                  </p>
                )}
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

export default ProductionsListPage;
