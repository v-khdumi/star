import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { StandardCard } from '../components/common';
import apiAdapter from '../services/apiAdapter';

const BlogPostPage = () => {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [loading, setLoading] = useState(true);  const [error, setError] = useState(null);

  const fetchRelatedPosts = useCallback(async (categoryId, postId) => {
    try {
      const response = await apiAdapter.getBlogPosts({
        category: categoryId,
        limit: 3
      });
      
      if (response.success) {
        // Filter out the current post
        const filtered = response.data.filter(p => p.id !== postId);
        setRelatedPosts(filtered.slice(0, 3));
      }
    } catch (error) {
      console.error('Error fetching related posts:', error);
    }
  }, []);
  const fetchPost = useCallback(async () => {
    try {
      setLoading(true);
      
      const response = await apiAdapter.getBlogPost(slug);
      
      if (response.success) {
        // The backend returns { post: {...}, related: [...] }
        const postData = response.data.post;
        const relatedData = response.data.related;
        
        setPost(postData);
        setRelatedPosts(relatedData || []);
        
        console.log('✅ Blog post fetched:', {
          title: postData?.title,
          slug: postData?.slug,
          content_length: postData?.content?.length || 0,
          related_count: relatedData?.length || 0
        });
      } else {
        setError('Articolul nu a fost găsit');
      }
    } catch (error) {
      console.error('Error fetching blog post:', error);
      setError('Eroare la încărcarea articolului');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchPost();
  }, [fetchPost]);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('ro-RO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatContent = (content) => {
    if (!content) return '';
    // Convert line breaks to paragraphs
    return content.split('\n').map((paragraph, index) => {
      if (paragraph.trim()) {
        return <p key={index} className="mb-4">{paragraph}</p>;
      }
      return null;
    }).filter(Boolean);
  };
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Se încarcă articolul...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <StandardCard className="max-w-md text-center">
          <div className="text-red-500 mb-4">
            <i className="fas fa-exclamation-triangle text-4xl"></i>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Articol negăsit</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link
            to="/blog"
            className="inline-block bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Înapoi la blog
          </Link>
        </StandardCard>
      </div>
    );
  }

  if (!post) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="mb-8">
          <ol className="flex items-center space-x-2 text-sm text-gray-500">
            <li>
              <Link to="/" className="hover:text-blue-600">Acasă</Link>
            </li>
            <li>
              <i className="fas fa-chevron-right"></i>
            </li>
            <li>
              <Link to="/blog" className="hover:text-blue-600">Blog</Link>
            </li>
            <li>
              <i className="fas fa-chevron-right"></i>
            </li>
            <li className="text-gray-900 font-medium">{post.title}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <StandardCard className="mb-8">
              <article>
                {/* Category Badge */}
                {post.category_name && (
                  <div className="mb-4">
                    <span 
                      className="inline-block px-3 py-1 text-sm font-semibold rounded-full text-white"
                      style={{ backgroundColor: post.category_color || '#6B7280' }}
                    >
                      {post.category_name}
                    </span>
                  </div>
                )}

                {/* Title */}
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  {post.title}
                </h1>

                {/* Meta Information */}
                <div className="flex items-center justify-between text-sm text-gray-500 mb-6 pb-6 border-b border-gray-200">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center">
                      <i className="fas fa-user mr-1"></i>
                      <span>{post.author_name}</span>
                    </div>
                    <div className="flex items-center">
                      <i className="fas fa-calendar mr-1"></i>
                      <span>{formatDate(post.published_at)}</span>
                    </div>
                    <div className="flex items-center">
                      <i className="fas fa-eye mr-1"></i>
                      <span>{post.view_count || 0} vizualizări</span>
                    </div>
                  </div>
                </div>

                {/* Featured Image */}
                {post.featured_image && (
                  <div className="mb-6">
                    <img
                      src={post.featured_image}
                      alt={post.title}
                      className="w-full rounded-lg shadow-lg"
                    />
                  </div>
                )}

                {/* Excerpt */}
                {post.excerpt && (
                  <div className="mb-6 p-4 bg-gray-50 rounded-lg border-l-4 border-blue-500">
                    <p className="text-lg text-gray-700 italic">{post.excerpt}</p>
                  </div>
                )}

                {/* Content */}
                <div className="prose prose-lg max-w-none text-gray-700 leading-relaxed">
                  {formatContent(post.content)}
                </div>

                {/* Tags */}
                {post.tags && post.tags.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Etichete:</h3>
                    <div className="flex flex-wrap gap-2">
                      {post.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-block bg-gray-200 text-gray-700 px-3 py-1 rounded-full text-sm"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Navigation */}
                <div className="mt-8 pt-6 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <Link
                      to="/blog"
                      className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium"
                    >
                      <i className="fas fa-arrow-left mr-2"></i>
                      Înapoi la blog
                    </Link>
                      <div className="flex items-center space-x-4">
                      <span className="text-sm text-gray-500">Distribuie:</span>
                      
                      {/* Facebook Share Button */}
                      <button
                        onClick={() => {
                          const url = window.location.href;
                          const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
                          window.open(facebookUrl, '_blank', 'width=600,height=400');
                        }}
                        className="text-blue-600 hover:text-blue-800 transition-colors flex items-center space-x-1"
                        title="Distribuie pe Facebook"
                      >
                        <i className="fab fa-facebook-f"></i>
                        <span className="text-sm">Facebook</span>
                      </button>                      {/* X (Twitter) Share Button */}
                      <button
                        onClick={() => {
                          const url = window.location.href;
                          const text = `${post.title} - ${post.excerpt || ''}`;
                          const xUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
                          window.open(xUrl, '_blank', 'width=600,height=400');
                        }}
                        className="text-gray-800 hover:text-black transition-all duration-200 flex items-center space-x-2 hover:scale-105"
                        title="Distribuie pe X"
                      >
                        <div className="w-5 h-5 flex items-center justify-center">
                          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current hover:scale-110 transition-transform duration-200">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                          </svg>
                        </div>
                        <span className="text-sm font-medium">X</span>
                      </button>

                      {/* LinkedIn Share Button */}
                      <button
                        onClick={() => {
                          const url = window.location.href;
                          const title = post.title;
                          const summary = post.excerpt || '';
                          const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}&summary=${encodeURIComponent(summary)}`;
                          window.open(linkedinUrl, '_blank', 'width=600,height=400');
                        }}
                        className="text-blue-700 hover:text-blue-900 transition-colors flex items-center space-x-1"
                        title="Distribuie pe LinkedIn"
                      >
                        <i className="fab fa-linkedin-in"></i>
                        <span className="text-sm">LinkedIn</span>
                      </button>

                      {/* Copy Link Button */}
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(window.location.href);
                          alert('Link copiat în clipboard!');
                        }}
                        className="text-gray-500 hover:text-blue-600 transition-colors flex items-center space-x-1"
                        title="Copiază link"
                      >
                        <i className="fas fa-link"></i>
                        <span className="text-sm">Copiază</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            </StandardCard>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            {/* Related Posts */}
            {relatedPosts.length > 0 && (
              <StandardCard className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Articole similare
                </h3>
                <div className="space-y-4">
                  {relatedPosts.map(relatedPost => (
                    <div key={relatedPost.id} className="group">
                      <Link
                        to={`/blog/${relatedPost.slug}`}
                        className="block"
                      >
                        {relatedPost.featured_image && (
                          <img
                            src={relatedPost.featured_image}
                            alt={relatedPost.title}
                            className="w-full h-32 object-cover rounded-lg mb-2 group-hover:opacity-75 transition-opacity"
                          />
                        )}
                        <h4 className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                          {relatedPost.title}
                        </h4>
                        <p className="text-sm text-gray-500 mt-1">
                          {formatDate(relatedPost.published_at)}
                        </p>
                      </Link>
                    </div>
                  ))}
                </div>
              </StandardCard>
            )}

            {/* Back to Blog */}
            <StandardCard>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Explorează mai mult
              </h3>
              <Link
                to="/blog"
                className="block w-full bg-blue-600 text-white text-center py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Vezi toate articolele
              </Link>
            </StandardCard>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogPostPage;
