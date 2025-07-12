import React, { useState, useEffect, useCallback } from 'react';
import adminApi from '../../services/adminApi';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorMessage from '../common/ErrorMessage';
import StandardCard from '../common/StandardCard';
import BlogPostModal from './BlogPostModal';

const BlogManagement = () => {
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('posts');
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    status: '',
    category: '',
    search: ''
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPost, setEditingPost] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [postsData, categoriesData, statsData] = await Promise.all([
        adminApi.getBlogPosts(filters),
        adminApi.getBlogCategories(),
        adminApi.getBlogStats()
      ]);

      setPosts(postsData.data || []);
      setCategories(categoriesData.data || []);
      setStats(statsData.data || {});
    } catch (err) {
      console.error('Error loading blog data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreatePost = () => {
    setEditingPost(null);
    setShowCreateModal(true);
  };

  const handleEditPost = (post) => {
    setEditingPost(post);
    setShowCreateModal(true);
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Sigur vrei să ștergi acest articol?')) return;

    try {
      await adminApi.deleteBlogPost(postId);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (postId, newStatus) => {
    try {
      if (newStatus === 'published') {
        await adminApi.publishPost(postId);
      } else {
        await adminApi.unpublishPost(postId);
      }
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      published: 'bg-green-100 text-green-800',
      draft: 'bg-gray-100 text-gray-800',
      archived: 'bg-red-100 text-red-800'
    };

    const labels = {
      published: 'Publicat',
      draft: 'Draft',
      archived: 'Arhivat'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || styles.draft}`}>
        {labels[status] || status}
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('ro-RO', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Managementul Blog-ului</h1>
          <p className="text-gray-600">Gestionează articolele și categoriile blog-ului</p>
        </div>
        <button
          onClick={handleCreatePost}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center"
        >
          <i className="fas fa-plus mr-2"></i>
          Articol nou
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StandardCard>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <i className="fas fa-file-alt text-2xl text-indigo-600"></i>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total articole</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalPosts || 0}</p>
            </div>
          </div>
        </StandardCard>

        <StandardCard>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <i className="fas fa-eye text-2xl text-green-600"></i>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Publicate</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.publishedPosts || 0}</p>
            </div>
          </div>
        </StandardCard>

        <StandardCard>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <i className="fas fa-edit text-2xl text-yellow-600"></i>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Draft-uri</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.draftPosts || 0}</p>
            </div>
          </div>
        </StandardCard>

        <StandardCard>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <i className="fas fa-tags text-2xl text-purple-600"></i>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Categorii</p>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalCategories || 0}</p>
            </div>
          </div>
        </StandardCard>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('posts')}
            className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'posts'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <i className="fas fa-file-alt mr-2"></i>
            Articole
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'categories'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <i className="fas fa-tags mr-2"></i>
            Categorii
          </button>
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'posts' && (
        <div className="space-y-4">
          {/* Filters */}
          <StandardCard>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">Toate</option>
                  <option value="published">Publicate</option>
                  <option value="draft">Draft-uri</option>
                  <option value="archived">Arhivate</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Categorie</label>
                <select
                  value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value="">Toate categoriile</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.slug}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Căutare</label>
                <input
                  type="text"
                  placeholder="Caută articole..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                />
              </div>

              <div className="flex items-end">
                <button
                  onClick={() => setFilters({ page: 1, limit: 10, status: '', category: '', search: '' })}
                  className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors"
                >
                  Reset
                </button>
              </div>
            </div>
          </StandardCard>

          {/* Posts List */}
          <StandardCard>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Articol
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Categorie
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Data publicării
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Vizualizări
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Acțiuni
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {posts.map((post) => (
                    <tr key={post.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {post.featured_image && (
                            <img
                              src={post.featured_image}
                              alt={post.title}
                              className="h-10 w-10 rounded-lg object-cover mr-3"
                            />
                          )}
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {post.title}
                              {post.is_featured && (
                                <i className="fas fa-star text-yellow-400 ml-2" title="Articol în evidență"></i>
                              )}
                            </div>
                            <div className="text-sm text-gray-500">
                              {post.excerpt && post.excerpt.substring(0, 60)}...
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {post.category_name && (
                          <span
                            className="px-2 py-1 rounded-full text-xs font-medium"
                            style={{
                              backgroundColor: post.category_color || '#e5e7eb',
                              color: post.category_color ? '#ffffff' : '#374151'
                            }}
                          >
                            {post.category_name}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(post.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(post.published_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex items-center">
                          <i className="fas fa-eye text-gray-400 mr-1"></i>
                          {post.view_count || 0}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleEditPost(post)}
                            className="text-indigo-600 hover:text-indigo-900"
                            title="Editează"
                          >
                            <i className="fas fa-edit"></i>
                          </button>
                          
                          {post.status === 'published' ? (
                            <button
                              onClick={() => handleStatusChange(post.id, 'draft')}
                              className="text-yellow-600 hover:text-yellow-900"
                              title="Retrage din publicare"
                            >
                              <i className="fas fa-eye-slash"></i>
                            </button>
                          ) : (
                            <button
                              onClick={() => handleStatusChange(post.id, 'published')}
                              className="text-green-600 hover:text-green-900"
                              title="Publică"
                            >
                              <i className="fas fa-eye"></i>
                            </button>
                          )}
                          
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="text-red-600 hover:text-red-900"
                            title="Șterge"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {posts.length === 0 && (
                <div className="text-center py-8">
                  <i className="fas fa-file-alt text-4xl text-gray-300 mb-4"></i>
                  <p className="text-gray-500">Nu există articole pentru filtrele selectate</p>
                </div>
              )}
            </div>
          </StandardCard>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="space-y-4">
          {/* Categories content will be implemented */}
          <StandardCard>
            <p className="text-gray-500">Managementul categoriilor va fi implementat în continuare...</p>
          </StandardCard>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <BlogPostModal
          post={editingPost}
          categories={categories}
          onClose={() => {
            setShowCreateModal(false);
            setEditingPost(null);
          }}
          onSave={() => {
            setShowCreateModal(false);
            setEditingPost(null);
            loadData();
          }}
        />
      )}
    </div>
  );
};

export default BlogManagement;
