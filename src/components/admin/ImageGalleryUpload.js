import React, { useState, useCallback, useEffect } from 'react';
import apiClient from '../../services/apiClient';

const ImageGalleryUpload = ({ postId, onImagesChange = () => {} }) => {
  console.log('🖼️ ImageGalleryUpload component rendered!', { postId });
  
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Load existing gallery images when postId changes
  useEffect(() => {
    const loadGalleryImages = async () => {
      if (!postId) return;
      
      try {
        const response = await apiClient.get(`/admin/blog/posts/${postId}`);
        if (response.data.success && response.data.post.gallery_images) {
          setImages(response.data.post.gallery_images);
          onImagesChange(response.data.post.gallery_images);
        }
      } catch (error) {
        console.error('Error loading existing gallery images:', error);
      }
    };

    loadGalleryImages();
  }, [postId, onImagesChange]);

  const handleFileSelect = useCallback(async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      const uploadedImages = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Validate file type
        if (!file.type.startsWith('image/')) {
          console.warn(`Fișierul ${file.name} nu este o imagine validă`);
          continue;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
          console.warn(`Fișierul ${file.name} este prea mare (max 5MB)`);
          continue;
        }

        // Upload to server using the same endpoint as other galleries
        const formData = new FormData();
        formData.append('image', file);
        formData.append('title', file.name.replace(/\.[^/.]+$/, "")); // Remove extension for title

        const uploadResponse = await apiClient.post('/api/images/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        if (uploadResponse.data.success) {
          const imageData = {
            id: uploadResponse.data.imageId,
            url: `/api/files/${uploadResponse.data.imageId}`,
            filename: file.name,
            title: file.name.replace(/\.[^/.]+$/, ""),
            size: file.size,
            type: file.type,
            image_id: uploadResponse.data.imageId
          };

          uploadedImages.push(imageData);
        }
        
        setUploadProgress(((i + 1) / files.length) * 100);
      }

      const newImages = [...images, ...uploadedImages];
      setImages(newImages);
      onImagesChange(newImages);

    } catch (error) {
      console.error('Eroare la încărcarea imaginilor:', error);
      alert('Eroare la încărcarea imaginilor. Te rog încearcă din nou.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      // Reset input
      e.target.value = '';
    }
  }, [images, onImagesChange]);
  const removeImage = useCallback(async (imageId) => {
    try {
      // Delete from server if it's a real image (not just local)
      if (typeof imageId === 'string' || (typeof imageId === 'number' && imageId > 1000000000000)) {
        await apiClient.delete(`/api/images/gallery/${imageId}`);
      }
      
      const newImages = images.filter(img => img.id !== imageId);
      setImages(newImages);
      onImagesChange(newImages);
    } catch (error) {
      console.error('Error deleting image:', error);
      // Still remove from local state even if server deletion fails
      const newImages = images.filter(img => img.id !== imageId);
      setImages(newImages);
      onImagesChange(newImages);
    }
  }, [images, onImagesChange]);
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };
  // Force render test - AFTER all hooks
  if (!postId) {
    console.log('🚨 No postId provided, rendering placeholder');
    return (
      <div style={{ 
        border: '5px solid orange', 
        padding: '20px', 
        backgroundColor: '#fff3cd',
        margin: '20px 0',
        textAlign: 'center'
      }}>
        <h2 style={{ color: 'orange', fontWeight: 'bold', fontSize: '24px', marginBottom: '10px' }}>
          ⚠️ GALERIE IMAGINI - FĂRĂ POST ID - {new Date().toLocaleTimeString()}
        </h2>
        <p style={{ fontSize: '18px', margin: '10px 0' }}>PostId: {JSON.stringify(postId)}</p>
        <p style={{ fontSize: '16px', margin: '10px 0' }}>Aceasta este componenta ImageGalleryUpload care funcționează!</p>
        <p style={{ fontSize: '14px', margin: '10px 0', color: '#666' }}>
          Pentru articole noi, postId va fi null până când articolul este salvat prima dată.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" style={{ border: '3px solid green', padding: '20px', backgroundColor: '#e6ffe6' }}>
      <h2 style={{ color: 'green', fontWeight: 'bold', fontSize: '18px' }}>
        ✅ GALERIE IMAGINI COMPONENT LOADED!
      </h2>
      
      {/* Upload Section */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Galerie imagini
        </label>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            disabled={uploading}
            className="hidden"
            id="gallery-upload"
          />
          <label
            htmlFor="gallery-upload"
            className={`cursor-pointer ${uploading ? 'cursor-not-allowed opacity-50' : ''}`}
          >
            <div className="text-gray-600">
              <i className="fas fa-cloud-upload-alt text-3xl mb-2 block"></i>
              <p className="text-sm">
                {uploading ? 'Se încarcă...' : 'Apasă pentru a selecta imagini sau trage și lasă aici'}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                PNG, JPG, GIF până la 5MB
              </p>
            </div>
          </label>
        </div>
        
        {/* Upload Progress */}
        {uploading && (
          <div className="mt-2">
            <div className="bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Încărcare: {Math.round(uploadProgress)}%
            </p>
          </div>
        )}
      </div>

      {/* Images Grid */}
      {images.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-3">
            Imagini încărcate ({images.length})
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((image) => (              <div key={image.id} className="relative group">
                <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                  <img
                    src={image.url || image.data}
                    alt={image.filename}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Fallback for broken images
                      e.target.src = '/images/profile-placeholder.jpg';
                    }}
                  />
                </div>
                
                {/* Overlay with info and actions */}
                <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex flex-col justify-between p-2">
                  <div className="text-white text-xs">
                    <p className="truncate" title={image.filename}>
                      {image.filename}
                    </p>
                    <p>{formatFileSize(image.size)}</p>
                  </div>
                  
                  <div className="flex justify-end">
                    <button
                      onClick={() => removeImage(image.id)}
                      className="bg-red-500 hover:bg-red-600 text-white p-1 rounded text-xs"
                      title="Șterge imagine"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <div className="flex items-start">
          <i className="fas fa-info-circle text-blue-500 mr-2 mt-0.5"></i>
          <div className="text-sm text-blue-700">
            <p className="font-medium mb-1">Despre galeria de imagini:</p>            <ul className="text-xs space-y-1 ml-4 list-disc">
              <li>Imaginile se salvează în baza de date Azure PostgreSQL</li>
              <li>Formatea acceptate: PNG, JPG, GIF</li>
              <li>Dimensiune maximă: 5MB per imagine</li>
              <li>Poți adăuga mai multe imagini simultan</li>
              <li>Imaginile vor fi afișate în articolele de blog</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageGalleryUpload;
