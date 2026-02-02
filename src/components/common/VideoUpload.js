import React, { useState, useCallback } from 'react';
import apiClient from '../../services/apiClient';

const VideoUpload = ({ 
  entityType = 'production', 
  entityId, 
  onUploadComplete,
  onError,
  maxFileSize = 500, // 500MB default
  accept = 'video/mp4,video/quicktime,video/x-msvideo,video/webm,video/x-matroska',
  multiple = false
}) => {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState(null);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const validateFile = (file) => {
    // Check file size (convert maxFileSize from MB to bytes)
    const maxSizeBytes = maxFileSize * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return `Video ${file.name} este prea mare. Dimensiunea maximă este ${maxFileSize}MB`;
    }
    
    // Check file type
    const acceptedTypes = accept.split(',').map(type => type.trim());
    if (!acceptedTypes.some(type => file.type.match(type.replace('*', '.*')))) {
      return `Fișierul ${file.name} are un tip invalid. Tipuri acceptate: MP4, MOV, AVI, WEBM, MKV`;
    }
    
    return null;
  };

  const uploadVideo = async (file) => {
    if (!entityId) {
      onError && onError('Entity ID lipsește');
      return;
    }

    const error = validateFile(file);
    if (error) {
      onError && onError(error);
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('video', file);
    formData.append('entity_type', entityType);
    formData.append('entity_id', entityId);
    formData.append('title', file.name);

    try {
      console.log('🎬 Uploading video:', { 
        fileName: file.name, 
        size: file.size, 
        type: file.type 
      });

      const response = await apiClient.post('/videos/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
          console.log(`📊 Upload progress: ${percentCompleted}%`);
        },
      });

      if (response.data.success) {
        console.log('✅ Video uploaded successfully:', response.data);
        onUploadComplete && onUploadComplete([response.data.data]);
        setUploadProgress(0);
        setSelectedFile(null);
      } else {
        throw new Error(response.data.error || 'Upload eșuat');
      }
    } catch (error) {
      console.error('❌ Video upload error:', error);
      const errorMsg = error.response?.data?.error || error.message || 'Eroare la upload';
      onError && onError(errorMsg);
    } finally {
      setUploading(false);
    }
  };  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0]; // Only take first file
      setSelectedFile(file);
      uploadVideo(file);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0]; // Only take first file
      setSelectedFile(file);
      uploadVideo(file);
    }
  };

  return (
    <div className="w-full">
      {/* Upload area */}
      <div
        className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
          dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50'
        } ${uploading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-gray-400'}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          id="video-upload-input"
          className="hidden"
          onChange={handleChange}
          accept={accept}
          multiple={multiple}
          disabled={uploading}
        />
        
        <label
          htmlFor="video-upload-input"
          className="flex flex-col items-center justify-center cursor-pointer"
        >
          {!uploading ? (
            <>
              <svg
                className="w-12 h-12 text-gray-400 mb-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-semibold text-blue-600">Click pentru selectare</span> sau drag & drop
              </p>
              <p className="text-xs text-gray-500">
                MP4, MOV, AVI, WEBM, MKV (max {maxFileSize}MB)
              </p>
              {selectedFile && !uploading && (
                <p className="text-xs text-green-600 mt-2">
                  Selectat: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)}MB)
                </p>
              )}
            </>
          ) : (
            <>
              <div className="w-12 h-12 mb-3">
                <svg
                  className="animate-spin text-blue-600"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              </div>
              <p className="text-sm font-medium text-gray-700 mb-2">
                Se încarcă video... {uploadProgress}%
              </p>
              <div className="w-full max-w-xs bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              {selectedFile && (
                <p className="text-xs text-gray-500 mt-2">
                  {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)}MB)
                </p>
              )}
            </>
          )}
        </label>
      </div>

      {/* Info message */}
      <div className="mt-3 text-xs text-gray-500">
        <p>💡 <strong>Sfat:</strong> Pentru performanță optimă, încarcă video-uri comprimate (H.264 codec recomandat).</p>
        <p className="mt-1">📹 Dimensiune maximă: <strong>{maxFileSize}MB</strong></p>
      </div>
    </div>
  );
};

export default VideoUpload;
