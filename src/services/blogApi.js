// Blog API Service pentru gestionarea articolelor de blog
import apiClient from './apiClient';

class BlogApiService {
  // ============= BLOG POSTS MANAGEMENT =============
  
  /**
   * Get all blog posts with pagination and filters
   */
  async getPosts(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      if (filters.page) params.append('page', filters.page);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.category) params.append('category', filters.category);
      if (filters.tag) params.append('tag', filters.tag);
      if (filters.search) params.append('search', filters.search);
      if (filters.status) params.append('status', filters.status);

      const response = await apiClient.get(`/blog/posts?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get featured blog posts
   */
  async getFeaturedPosts(limit = 3) {
    try {
      const response = await apiClient.get(`/blog/featured?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching featured posts:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get a single blog post by slug
   */
  async getPost(slug) {
    try {
      const response = await apiClient.get(`/blog/posts/${slug}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching blog post:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get a single blog post by ID (admin)
   */
  async getPostById(id) {
    try {
      const response = await apiClient.get(`/admin/blog/posts/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching blog post by ID:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Create a new blog post
   */
  async createPost(postData) {
    try {
      const response = await apiClient.post('/admin/blog/posts', postData);
      return response.data;
    } catch (error) {
      console.error('Error creating blog post:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Update a blog post
   */
  async updatePost(id, postData) {
    try {
      const response = await apiClient.put(`/admin/blog/posts/${id}`, postData);
      return response.data;
    } catch (error) {
      console.error('Error updating blog post:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Delete a blog post
   */
  async deletePost(id) {
    try {
      const response = await apiClient.delete(`/admin/blog/posts/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting blog post:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Publish a blog post
   */
  async publishPost(id) {
    try {
      const response = await apiClient.patch(`/admin/blog/posts/${id}/publish`);
      return response.data;
    } catch (error) {
      console.error('Error publishing blog post:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Unpublish a blog post
   */
  async unpublishPost(id) {
    try {
      const response = await apiClient.patch(`/admin/blog/posts/${id}/unpublish`);
      return response.data;
    } catch (error) {
      console.error('Error unpublishing blog post:', error);
      throw this.handleError(error);
    }
  }

  // ============= BLOG CATEGORIES =============
  
  /**
   * Get all blog categories
   */
  async getCategories() {
    try {
      const response = await apiClient.get('/blog/categories');
      return response.data;
    } catch (error) {
      console.error('Error fetching blog categories:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Create a new blog category
   */
  async createCategory(categoryData) {
    try {
      const response = await apiClient.post('/admin/blog/categories', categoryData);
      return response.data;
    } catch (error) {
      console.error('Error creating blog category:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Update a blog category
   */
  async updateCategory(id, categoryData) {
    try {
      const response = await apiClient.put(`/admin/blog/categories/${id}`, categoryData);
      return response.data;
    } catch (error) {
      console.error('Error updating blog category:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Delete a blog category
   */
  async deleteCategory(id) {
    try {
      const response = await apiClient.delete(`/admin/blog/categories/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting blog category:', error);
      throw this.handleError(error);
    }
  }

  // ============= BLOG TAGS =============
  
  /**
   * Get all blog tags
   */
  async getTags() {
    try {
      const response = await apiClient.get('/blog/tags');
      return response.data;
    } catch (error) {
      console.error('Error fetching blog tags:', error);
      throw this.handleError(error);
    }
  }

  // ============= BLOG COMMENTS =============
  
  /**
   * Get comments for a blog post
   */
  async getPostComments(postId) {
    try {
      const response = await apiClient.get(`/blog/posts/${postId}/comments`);
      return response.data;
    } catch (error) {
      console.error('Error fetching post comments:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Create a new comment
   */
  async createComment(postId, commentData) {
    try {
      const response = await apiClient.post(`/blog/posts/${postId}/comments`, commentData);
      return response.data;
    } catch (error) {
      console.error('Error creating comment:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Moderate a comment (admin)
   */
  async moderateComment(commentId, action) {
    try {
      const response = await apiClient.patch(`/admin/blog/comments/${commentId}/${action}`);
      return response.data;
    } catch (error) {
      console.error('Error moderating comment:', error);
      throw this.handleError(error);
    }
  }

  // ============= ERROR HANDLING =============
  
  handleError(error) {
    if (error.response) {
      // Server responded with error status
      const message = error.response.data?.message || error.response.data?.error || 'Server error';
      return new Error(message);
    } else if (error.request) {
      // Request was made but no response received
      return new Error('Nu s-a putut conecta la server');
    } else {
      // Something else happened
      return new Error(error.message || 'A apărut o eroare neașteptată');
    }
  }
}

// Export instance
const blogApiService = new BlogApiService();
export default blogApiService;
