import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import AdminLayout from '../../components/common/AdminLayout';
import { StandardCard, StandardButton } from '../../components/common';
import apiAdapter from '../../services/apiAdapter';

const BlogManagement = () => {
  const { user, isAdmin } = useAuth();  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [editingPost, setEditingPost] = useState(null);  const [filter, setFilter] = useState({
    status: 'all',
    search: ''
  });
  // Post form state
  const [postForm, setPostForm] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    tags: [],
    status: 'published', // Default to published so posts appear immediately
    is_featured: false,
    featured_image: '',
    gallery_images: []
  });
  const fetchBlogData = useCallback(async () => {
    try {
      setLoading(true);
      
      console.log('🔍 BlogManagement: Fetching blog data with filter:', filter);
        // Fetch posts only - no categories needed
      const postsResponse = await apiAdapter.getAdminBlogPosts(filter);

      console.log('📝 BlogManagement: Posts response:', postsResponse);

      if (postsResponse.success) {
        console.log('✅ BlogManagement: Setting posts:', postsResponse.data);
        // Log each post's id for debugging
        if (postsResponse.data && postsResponse.data.length > 0) {
          console.log('📋 Posts with IDs:', postsResponse.data.map(p => ({ 
            id: p.id, 
            title: p.title,
            hasId: p.id !== null && p.id !== undefined 
          })));
        }
        setPosts(postsResponse.data);
      } else {
        console.error('❌ BlogManagement: Posts response failed:', postsResponse);
      }

      setLoading(false);
    } catch (error) {
      console.error('❌ BlogManagement: Error fetching blog data:', error);
      setError('Nu s-au putut încărca datele blog-ului');
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchBlogData();
  }, [fetchBlogData]);

  // Redirect if not admin
  if (!isAdmin()) {
    return <Navigate to="/" replace />;
  }  const handleCreatePost = async (e) => {
    e.preventDefault();
    
    try {
      // First, create the blog post
      const response = await apiAdapter.createBlogPost({
        ...postForm,
        author_id: user.id
      });

      if (response.success) {
        // If we have gallery images, upload them
        if (postForm.gallery_images && postForm.gallery_images.length > 0) {
          console.log('📷 Uploading gallery images for post:', response.post?.id);
          
          try {
            const uploadPromises = Array.from(postForm.gallery_images).map(async (file) => {
              const formData = new FormData();
              formData.append('image', file);
              formData.append('title', file.name.replace(/\.[^/.]+$/, ""));
              
              const uploadResp = await fetch('/api/images/upload', {
                method: 'POST',
                body: formData
              });
              
              return uploadResp.json();
            });
              const uploadResults = await Promise.all(uploadPromises);
            console.log('✅ Gallery images uploaded:', uploadResults);
            
            // Associate the uploaded images with the blog post
            const galleryData = uploadResults
              .filter(result => result.success)
              .map(result => ({
                image_id: result.file?.id || result.id,
                title: result.file?.originalname || result.title || '',
                description: ''
              }));
            
            if (galleryData.length > 0) {
              // Send gallery images to the blog post
              await fetch(`/api/admin/blog/posts/${response.post.id}/gallery`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ gallery_images: galleryData })
              });
              
              console.log('✅ Gallery images associated with post');
            }
          } catch (galleryError) {
            console.error('⚠️ Error uploading gallery images:', galleryError);
            // Don't fail the entire post creation for gallery errors
          }
        }
        
        setShowCreatePost(false);
        resetPostForm();
        fetchBlogData();
        alert('Articolul a fost creat cu succes!');
      } else {
        alert('Eroare la crearea articolului: ' + response.error);
      }
    } catch (error) {
      console.error('Error creating post:', error);
      alert('Eroare la crearea articolului');
    }
  };

  const handleUpdatePost = async (e) => {
    e.preventDefault();
    
    try {
      const response = await apiAdapter.updateBlogPost(editingPost.id, postForm);

      if (response.success) {
        setEditingPost(null);
        resetPostForm();
        fetchBlogData();
        alert('Articolul a fost actualizat cu succes!');
      } else {
        alert('Eroare la actualizarea articolului: ' + response.error);
      }
    } catch (error) {
      console.error('Error updating post:', error);
      alert('Eroare la actualizarea articolului');
    }
  };

  const handleDeletePost = async (postId) => {
    // Validate postId before proceeding
    if (postId === null || postId === undefined) {
      console.error('❌ BlogManagement: Cannot delete - post ID is null or undefined');
      alert('Eroare: Articolul nu are un ID valid. Acest articol poate fi vechi și necesită reparare în baza de date.');
      return;
    }
    
    if (!window.confirm('Sigur doriți să ștergeți acest articol?')) {
      return;
    }

    try {
      console.log('🗑️ BlogManagement: Attempting to delete post:', postId);
      const response = await apiAdapter.deleteBlogPost(postId);
      console.log('🗑️ BlogManagement: Delete response:', response);

      if (response.success) {
        fetchBlogData();
        alert('Articolul a fost șters cu succes!');
      } else {
        console.error('❌ BlogManagement: Delete failed:', response);
        alert('Eroare la ștergerea articolului: ' + (response.error || response.message || 'Eroare necunoscută'));
      }
    } catch (error) {
      console.error('❌ BlogManagement: Error deleting post:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Eroare necunoscută';
      alert('Eroare la ștergerea articolului: ' + errorMessage);
    }
  };

  const resetPostForm = () => {
    setPostForm({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      tags: [],
      status: 'published', // Default to published so posts appear immediately
      is_featured: false,
      featured_image: '',
      gallery_images: []
    });
  };

  const handleEditPost = (post) => {
    setEditingPost(post);    setPostForm({
      title: post.title || '',
      slug: post.slug || '',
      excerpt: post.excerpt || '',
      content: post.content || '',
      tags: post.tags || [],
      status: post.status || 'draft',
      is_featured: post.is_featured || false,
      featured_image: post.featured_image || '',
      gallery_images: post.gallery_images || []
    });
    setShowCreatePost(true);
  };

  const generateSlug = (title) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
  };

  const handleTitleChange = (value) => {
    setPostForm(prev => ({
      ...prev,
      title: value,
      slug: generateSlug(value)
    }));
  };

  // Repair blog posts table - fix missing IDs
  const handleRepairTable = async () => {
    if (!window.confirm('Aceasta va repara tabela blog_posts. Articolele existente vor primi ID-uri noi. Continuați?')) {
      return;
    }
    
    try {
      console.log('🔧 Repairing blog_posts table...');
      
      // Get token from localStorage - it's stored as JSON object with 'token' key
      let token = null;
      const userData = localStorage.getItem('userData');
      if (userData) {
        try {
          const parsed = JSON.parse(userData);
          token = parsed.token;
        } catch (e) {
          console.error('Error parsing userData:', e);
        }
      }
      // Fallback to direct token
      if (!token) {
        token = localStorage.getItem('token');
      }
      
      console.log('🔧 Using token:', token ? token.substring(0, 20) + '...' : 'NO TOKEN');
      
      // Use the correct API URL (backend server)
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3002/api';
      const response = await fetch(`${apiUrl}/admin/blog/repair`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      console.log('🔧 Repair response:', data);
      
      if (data.success) {
        alert(`Reparare reușită: ${data.message}`);
        fetchBlogData(); // Refresh the list
      } else {
        alert(`Eroare la reparare: ${data.error || 'Eroare necunoscută'}`);
      }
    } catch (error) {
      console.error('❌ Error repairing table:', error);
      alert('Eroare la repararea tabelei: ' + error.message);
    }
  };

  if (loading) {
    return (
      <AdminLayout title="Blog Management" subtitle="Gestionare articole și categorii">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    );
  }
  
  // Check if any posts have null IDs
  const hasInvalidPosts = posts.some(post => post.id === null || post.id === undefined);
  
  return (
    <AdminLayout 
      title="Blog management" 
      subtitle="Gestionare articole și categorii blog"
      headerActions={
        <div className="flex gap-2">
          {hasInvalidPosts && (
            <button
              onClick={handleRepairTable}
              className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors w-full sm:w-auto"
              title="Repară articolele cu ID-uri lipsă"
            >
              <i className="fas fa-wrench mr-2"></i>
              Repară tabela
            </button>
          )}
          <button
            onClick={() => setShowCreatePost(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors w-full sm:w-auto"
          >
            <i className="fas fa-plus mr-2"></i>
            Articol nou
          </button>
        </div>
      }    >
      <div className="space-y-4 sm:space-y-6 max-w-full overflow-hidden">
        {hasInvalidPosts && (
          <div className="bg-orange-100 border border-orange-400 text-orange-700 px-4 py-3 rounded mb-4">
            <i className="fas fa-exclamation-triangle mr-2"></i>
            <strong>Atenție:</strong> Unele articole nu au ID-uri valide. Apăsați butonul "Repară tabela" pentru a rezolva problema.
          </div>
        )}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}{/* Filters */}
      <StandardCard className="mb-6">
        <div className="p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Filtrare articole</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={filter.status}
                onChange={(e) => setFilter(prev => ({ ...prev, status: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Toate statusurile</option>
                <option value="published">Publicate</option>
                <option value="draft">Draft</option>
                <option value="archived">Arhivate</option>
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Căutare
              </label>
              <input
                type="text"
                value={filter.search}
                onChange={(e) => setFilter(prev => ({ ...prev, search: e.target.value }))}
                placeholder="Căutare după titlu..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </StandardCard>      {/* Posts List */}
      <StandardCard>
        <div className="p-4 sm:p-6">
          <div className="space-y-4">
            {posts.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Nu există articole pentru filtrele selectate.</p>
              </div>
            ) : (
              posts.map(post => (
                <div
                  key={post.id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start">
                    <div className="flex-1 mb-4 sm:mb-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {post.title}
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            post.status === 'published' 
                              ? 'bg-green-100 text-green-800'
                              : post.status === 'draft'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {post.status}
                          </span>
                          {post.is_featured && (
                            <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                              Promovat
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <p className="text-gray-600 text-sm mb-2">
                        {post.excerpt}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm text-gray-500">
                        <span className="flex items-center">
                          <i className="fas fa-user mr-1"></i>
                          {post.author_name}
                        </span>
                        <span className="flex items-center">
                          <i className="fas fa-calendar mr-1"></i>
                          {post.created_at ? new Date(post.created_at).toLocaleDateString('ro-RO') : '-'}
                        </span>
                        {post.category_name && (
                          <span className="flex items-center">
                            <i className="fas fa-folder mr-1"></i>
                            {post.category_name}
                          </span>
                        )}
                        <span className="flex items-center">
                          <i className="fas fa-eye mr-1"></i>
                          {post.view_count || 0} viz.
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2 sm:ml-4">                      <button
                        onClick={() => handleEditPost(post)}
                        className="text-blue-600 hover:text-blue-800 p-2 rounded-md hover:bg-blue-50 transition-colors flex items-center"
                        title="Editează"
                      >
                        <i className="fas fa-edit mr-1"></i>
                        Editează
                      </button>
                      <button
                        onClick={() => handleDeletePost(post.id)}
                        className="text-red-600 hover:text-red-800 p-2 rounded-md hover:bg-red-50 transition-colors flex items-center"
                        title="Șterge"
                      >
                        <i className="fas fa-trash mr-1"></i>
                        Șterge
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </StandardCard>      {/* Create/Edit Post Modal - 80% Width */}
      {showCreatePost && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="w-[80%] max-w-7xl h-[90vh] bg-white shadow-2xl rounded-lg">
            <div className="w-full h-full flex flex-col">
              {/* Header similar to AdminLayout */}
              <div className="bg-white border-b border-gray-200 px-4 lg:px-6 xl:px-8 py-4 rounded-t-lg flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                      {editingPost ? 'Editează articol' : 'Articol nou'}
                    </h1>
                    <p className="mt-1 text-sm text-gray-600">
                      {editingPost ? 'Modifică informațiile despre articol' : 'Completează formularul pentru a adăuga un articol nou'}
                    </p>
                  </div>
                  <StandardButton
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowCreatePost(false);
                      setEditingPost(null);
                      resetPostForm();
                    }}
                    className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
                    aria-label="Închide formularul"
                  >
                    <i className="fas fa-times" aria-hidden="true"></i>
                    <span className="sr-only">Închide</span>
                  </StandardButton>
                </div>
              </div>
              
              {/* Content area */}
              <div className="px-4 lg:px-6 xl:px-8 py-6 overflow-y-auto flex-1 rounded-b-lg">
                <form onSubmit={editingPost ? handleUpdatePost : handleCreatePost} className="space-y-4"><div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Titlu *
                    </label>
                    <input
                      type="text"
                      required
                      value={postForm.title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Slug
                    </label>
                    <input
                      type="text"
                      value={postForm.slug}
                      onChange={(e) => setPostForm(prev => ({ ...prev, slug: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rezumat
                  </label>                  <textarea
                    value={postForm.excerpt}
                    onChange={(e) => setPostForm(prev => ({ ...prev, excerpt: e.target.value }))}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Conținut *
                  </label>                  <textarea
                    required
                    value={postForm.content}
                    onChange={(e) => setPostForm(prev => ({ ...prev, content: e.target.value }))}
                    rows={8}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status
                    </label>
                    <select
                      value={postForm.status}
                      onChange={(e) => setPostForm(prev => ({ ...prev, status: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Publicat</option>
                      <option value="archived">Arhivat</option>
                    </select>
                  </div>                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="is_featured"
                      checked={postForm.is_featured}
                      onChange={(e) => setPostForm(prev => ({ ...prev, is_featured: e.target.checked }))}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="is_featured" className="ml-2 block text-sm text-gray-900">
                      Articol promovat
                    </label>
                  </div>
                </div>                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Imagine reprezentativă (URL)
                  </label>
                  <input
                    type="url"
                    value={postForm.featured_image}
                    onChange={(e) => setPostForm(prev => ({ ...prev, featured_image: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>                {/* Image Gallery Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Galerie imagini
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-gray-400 transition-colors">
                    <input
                      type="file"
                      id="gallery-upload"
                      multiple
                      accept="image/*"
                      onChange={(e) => {
                        const files = Array.from(e.target.files);
                        if (files.length > 0) {
                          console.log('📷 Gallery images selected:', files.length);
                          // Temporarily store the files in form state for when the post is created
                          setPostForm(prev => ({ ...prev, gallery_images: files }));
                        }
                      }}
                      className="hidden"
                    />
                    <label
                      htmlFor="gallery-upload"
                      className="cursor-pointer flex flex-col items-center gap-2"
                    >
                      <i className="fas fa-images text-2xl text-gray-400"></i>
                      <div className="text-sm text-gray-600">
                        <p className="font-medium">
                          Apasă pentru a selecta imagini
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          PNG, JPG, GIF până la 5MB • Multiple imagini acceptate
                        </p>
                      </div>
                    </label>
                  </div>
                  
                  {/* Display selected files */}
                  {postForm.gallery_images && postForm.gallery_images.length > 0 && (
                    <div className="mt-3">
                      <p className="text-sm text-gray-600 mb-2">
                        {postForm.gallery_images.length} imagine(i) selectată(e):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {Array.from(postForm.gallery_images).map((file, index) => (
                          <span key={index} className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                            <i className="fas fa-image mr-1"></i>
                            {file.name}
                          </span>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Imaginile vor fi încărcate după crearea articolului
                      </p>
                    </div>
                  )}
                </div><div className="flex flex-col sm:flex-row justify-end gap-4 pt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreatePost(false);
                      setEditingPost(null);
                      resetPostForm();
                    }}
                    className="w-full sm:w-auto px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Anulează
                  </button>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    {editingPost ? 'Actualizează' : 'Creează'} articol
                  </button>
                </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </AdminLayout>
  );
};

export default BlogManagement;
