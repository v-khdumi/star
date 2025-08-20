import React, { useState, useEffect } from 'react';
import adminApi from '../../services/adminApi';
import ImageGalleryUpload from './ImageGalleryUpload';
import TestGallery from './TestGallery';

const BlogPostModal = ({ post, categories, onClose, onSave }) => {  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    featured_image: '',
    tags: [],
    status: 'draft',
    is_featured: false,
    meta_title: '',
    meta_description: '',
    gallery_images: []
  });
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (post) {      setFormData({
        title: post.title || '',
        slug: post.slug || '',
        excerpt: post.excerpt || '',
        content: post.content || '',
        featured_image: post.featured_image || '',
        tags: post.tags || [],
        status: post.status || 'draft',
        is_featured: post.is_featured || false,
        meta_title: post.meta_title || '',
        meta_description: post.meta_description || '',
        gallery_images: post.gallery_images || []
      });
    }
  }, [post]);

  // Generate slug from title
  const generateSlug = (title) => {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with hyphens
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
  };

  const handleTitleChange = (e) => {
    const title = e.target.value;
    setFormData(prev => ({
      ...prev,
      title,
      slug: !post ? generateSlug(title) : prev.slug // Only auto-generate for new posts
    }));
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (post) {
        await adminApi.updateBlogPost(post.id, formData);
      } else {
        await adminApi.createBlogPost(formData);
      }
      onSave();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Here you would implement image upload logic
    // For now, we'll just use a placeholder
    const formData = new FormData();
    formData.append('image', file);
    
    try {
      // const response = await adminApi.uploadImage(formData);
      // setFormData(prev => ({ ...prev, featured_image: response.data.url }));
      
      // Placeholder - in real implementation, upload to your storage service
      const reader = new FileReader();
      reader.onload = (event) => {
        setFormData(prev => ({ 
          ...prev, 
          featured_image: event.target.result 
        }));
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError('Eroare la încărcarea imaginii');
    }
  };
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-lg w-full max-w-4xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900">
              {post ? 'Editează articol' : 'Articol nou'}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 p-1"
            >
              <i className="fas fa-times text-lg sm:text-xl"></i>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Basic Information */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Titlu *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={handleTitleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Introdu titlul articolului"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Slug *
              </label>
              <input
                type="text"
                required
                value={formData.slug}
                onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="slug-articol"
              />
              <p className="text-xs text-gray-500 mt-1">
                URL-ul articolului: /blog/{formData.slug}
              </p>            </div>
          </div>          {/* TEST: Image Gallery Upload MOVED UP */}
          <div style={{ border: '10px solid red', padding: '20px', backgroundColor: 'yellow', margin: '20px 0' }}>
            <h1 style={{ color: 'red', fontWeight: 'bold', fontSize: '24px', textAlign: 'center' }}>
              🖼️ TEST GALERIE IMAGINI AICI - {new Date().toLocaleTimeString()}
            </h1>
            <TestGallery />
            <ImageGalleryUpload
              postId={post?.id}
              onImagesChange={(images) => {
                console.log('📷 Images changed in gallery:', images);
                setFormData(prev => ({ ...prev, gallery_images: images }));
              }}
            />
          </div>

          {/* Excerpt */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Rezumat
            </label>            <textarea
              value={formData.excerpt}
              onChange={(e) => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Scurt rezumat al articolului..."
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Conținut *
            </label>
            <textarea
              required
              value={formData.content}
              onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
              rows={8}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Conținutul articolului..."
            />
          </div>

          {/* Featured Image */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Imagine principală
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
                id="featured-image"
              />
              <label
                htmlFor="featured-image"
                className="bg-gray-200 text-gray-700 px-3 sm:px-4 py-2 rounded-lg hover:bg-gray-300 cursor-pointer transition-colors text-sm sm:text-base text-center sm:text-left"
              >
                <i className="fas fa-upload mr-2"></i>
                Încarcă imagine
              </label>
              {formData.featured_image && (
                <div className="flex items-center gap-2 sm:gap-3">
                  <img
                    src={formData.featured_image}
                    alt="Preview"
                    className="h-10 w-10 sm:h-12 sm:w-12 rounded object-cover"
                  />                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, featured_image: '' }))}
                    className="text-red-600 hover:text-red-800 flex items-center text-sm"
                  >
                    <i className="fas fa-trash mr-1"></i>
                    Șterge
                  </button>
                </div>              )}
            </div>
          </div>          {/* Image Gallery Upload */}
          <div className="border-2 border-red-500 p-4 bg-yellow-50" style={{ margin: '20px 0' }}>
            <h3 className="text-lg font-bold text-red-600 mb-4">🖼️ SECȚIUNEA GALERIE IMAGINI - {new Date().toLocaleTimeString()}</h3>
            <div style={{ backgroundColor: 'red', color: 'white', padding: '10px', marginBottom: '10px', fontSize: '16px', fontWeight: 'bold' }}>
              🚨 DEBUG: About to render ImageGalleryUpload component - REFRESH NOW!
            </div>
            {console.log('🎯 About to render ImageGalleryUpload component', new Date().toLocaleTimeString())}
            <ImageGalleryUpload
              postId={post?.id}
              onImagesChange={(images) => {
                console.log('📷 Images changed in gallery:', images);
                setFormData(prev => ({ ...prev, gallery_images: images }));
              }}
            />
            <div style={{ backgroundColor: 'blue', color: 'white', padding: '10px', marginTop: '10px', fontSize: '16px', fontWeight: 'bold' }}>
              🚨 DEBUG: ImageGalleryUpload component should be above this - POST ID: {post?.id || 'NULL'}
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tag-uri
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {formData.tags.map((tag, index) => (
                <span
                  key={index}
                  className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full text-sm flex items-center"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="ml-2 text-indigo-600 hover:text-indigo-800"
                  >
                    <i className="fas fa-times text-xs"></i>
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Adaugă tag..."
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
              >
                Adaugă
              </button>
            </div>
          </div>

          {/* Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="draft">Draft</option>
                <option value="published">Publicat</option>
                <option value="archived">Arhivat</option>
              </select>
            </div>

            <div className="flex items-center">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.is_featured}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_featured: e.target.checked }))}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="ml-2 text-sm font-medium text-gray-700">
                  Articol în evidență
                </span>
              </label>
            </div>
          </div>

          {/* SEO Section */}
          <div className="border-t border-gray-200 pt-6">
            <h4 className="text-lg font-medium text-gray-900 mb-4">SEO</h4>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Meta Title
                </label>
                <input
                  type="text"
                  value={formData.meta_title}
                  onChange={(e) => setFormData(prev => ({ ...prev, meta_title: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Titlu pentru motoarele de căutare"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Meta Description
                </label>                <textarea
                  value={formData.meta_description}
                  onChange={(e) => setFormData(prev => ({ ...prev, meta_description: e.target.value }))}
                  rows={4}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Descriere pentru motoarele de căutare"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Anulează
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {post ? 'Se actualizează...' : 'Se salvează...'}
                </div>
              ) : (
                post ? 'Actualizează' : 'Salvează'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BlogPostModal;
