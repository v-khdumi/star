import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { StandardCard, StandardPagination } from '../components/common';
import StandardPageLayout from '../components/layout/StandardPageLayout';
import apiAdapter from '../services/apiAdapter';

const BlogPage = () => {
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });
  
  const [searchParams, setSearchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get('page')) || 1;
  const currentCategory = searchParams.get('category') || '';  const currentSearch = searchParams.get('search') || '';

  const fetchBlogData = useCallback(async () => {
    try {
      setLoading(true);
      
      const params = {
        page: currentPage,
        limit: pagination.limit,
        category: currentCategory,
        search: currentSearch
      };

      const response = await apiAdapter.getBlogPosts(params);
      
      if (response.success) {
        setPosts(response.data);
        setPagination(response.pagination);
      } else {
        setError('Nu s-au putut încărca articolele');
      }
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      setError('Eroare la încărcarea articolelor');
    } finally {
      setLoading(false);
    }
  }, [currentPage, currentCategory, currentSearch, pagination.limit]);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await apiAdapter.getBlogCategories();
      if (response.success) {
        setCategories(response.data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  }, []);

  useEffect(() => {
    fetchBlogData();
    fetchCategories();
  }, [fetchBlogData, fetchCategories]);

  const handlePageChange = (page) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', page);
    setSearchParams(params);
  };

  const handleCategoryChange = (categorySlug) => {
    const params = new URLSearchParams(searchParams);
    if (categorySlug) {
      params.set('category', categorySlug);
    } else {
      params.delete('category');
    }
    params.delete('page'); // Reset to first page when changing category
    setSearchParams(params);
  };

  const handleSearchChange = (searchTerm) => {
    const params = new URLSearchParams(searchParams);
    if (searchTerm) {
      params.set('search', searchTerm);
    } else {
      params.delete('search');
    }
    params.delete('page'); // Reset to first page when searching
    setSearchParams(params);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('ro-RO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const truncateText = (text, maxLength = 200) => {
    if (!text) return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  };
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Se încarcă articolele...</p>
        </div>
      </div>
    );  }

  const breadcrumbs = [
    { label: 'Acasă', to: '/' },
    { label: 'Blog', to: '/blog' }
  ];

  return (    <StandardPageLayout 
      fullWidth={true}
      title="Blog"
      subtitle="Descoperă ultimele noutăți și articole despre teatru și artele spectacolului"
      backgroundColor="bg-gray-50"
      icon="fas fa-newspaper"
      breadcrumbs={breadcrumbs}
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Search and Filters */}
        <div className="mb-8">
          <StandardCard>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Caută articole
                </label>
                <input
                  type="text"
                  value={currentSearch}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Caută după titlu sau conținut..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Categorie
                </label>
                <select
                  value={currentCategory}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Toate categoriile</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.slug}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </StandardCard>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}{/* Blog Posts */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
          {posts.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <div className="text-gray-500 text-lg">
                <i className="fas fa-newspaper text-4xl mb-4"></i>
                <p>Nu au fost găsite articole pentru criteriile selectate.</p>
              </div>
            </div>
          ) : (
            posts.map(post => (
              <StandardCard key={post.id} className="hover:shadow-lg transition-shadow duration-300">
                <article className="h-full flex flex-col">
                  {/* Featured Image */}
                  {post.featured_image && (
                    <div className="mb-4 overflow-hidden rounded-lg">
                      <img
                        src={post.featured_image}
                        alt={post.title}
                        className="w-full h-40 sm:h-48 object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}

                  {/* Category Badge */}
                  {post.category_name && (
                    <div className="mb-3">
                      <span 
                        className="inline-block px-3 py-1 text-xs font-semibold rounded-full text-white"
                        style={{ backgroundColor: post.category_color || '#6B7280' }}
                      >
                        {post.category_name}
                      </span>
                    </div>
                  )}                  {/* Title */}
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 line-clamp-2">
                    <Link
                      to={`/blog/${post.slug}`}
                      className="hover:text-blue-600 transition-colors"
                    >
                      {post.title}
                    </Link>
                  </h2>

                  {/* Excerpt */}
                  <p className="text-gray-600 mb-4 flex-grow text-sm sm:text-base line-clamp-3">
                    {truncateText(post.excerpt || post.content, 150)}
                  </p>

                  {/* Meta Information */}
                  <div className="flex items-center justify-between text-xs sm:text-sm text-gray-500 border-t pt-3">
                    <div className="flex items-center">
                      <i className="fas fa-user mr-1"></i>
                      <span className="line-clamp-1">{post.author_name}</span>
                    </div>
                    <div className="flex items-center">
                      <i className="fas fa-calendar mr-1"></i>
                      <span>{formatDate(post.published_at)}</span>
                    </div>
                  </div>                  {/* Actions */}
                  <div className="mt-4 flex items-center justify-between">
                    <Link
                      to={`/blog/${post.slug}`}
                      className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium text-sm sm:text-base"
                    >
                      Citește mai mult
                      <i className="fas fa-arrow-right ml-1"></i>
                    </Link>
                    
                    <div className="flex items-center space-x-2">
                      {/* Facebook Share */}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          const url = `${window.location.origin}/blog/${post.slug}`;
                          const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
                          window.open(facebookUrl, '_blank', 'width=600,height=400');
                        }}
                        className="text-blue-600 hover:text-blue-800 transition-colors p-1"
                        title="Distribuie pe Facebook"
                      >
                        <i className="fab fa-facebook-f text-sm"></i>
                      </button>
                      
                      {/* Copy Link */}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          const url = `${window.location.origin}/blog/${post.slug}`;
                          navigator.clipboard.writeText(url);
                          alert('Link copiat în clipboard!');
                        }}
                        className="text-gray-500 hover:text-blue-600 transition-colors p-1"
                        title="Copiază link"
                      >
                        <i className="fas fa-link text-sm"></i>
                      </button>
                    </div>
                  </div>
                </article>
              </StandardCard>
            ))
          )}
        </div>        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="mt-12 flex justify-center">
            <StandardPagination
              currentPage={pagination.page}
              totalPages={pagination.pages}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </div>
    </StandardPageLayout>
  );
};

export default BlogPage;
