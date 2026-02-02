import React, { useState, useRef } from 'react';

const VideoUrlInput = ({ 
  onVideoAdded,
  onVideoFileUpload,
  onError,
  entityType,
  entityId,
  allowFileUpload = true
}) => {
  const [inputMode, setInputMode] = useState('url'); // 'url' or 'file'
  const [videoUrl, setVideoUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef(null);
  
  const detectPlatform = (url) => {
    const urlLower = url.toLowerCase();
    
    if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) {
      return { name: 'YouTube', icon: 'fab fa-youtube', color: 'text-red-600' };
    }
    if (urlLower.includes('vimeo.com')) {
      return { name: 'Vimeo', icon: 'fab fa-vimeo', color: 'text-blue-500' };
    }
    if (urlLower.includes('dailymotion.com')) {
      return { name: 'Dailymotion', icon: 'fas fa-video', color: 'text-blue-600' };
    }
    if (urlLower.includes('facebook.com') || urlLower.includes('fb.watch')) {
      return { name: 'Facebook', icon: 'fab fa-facebook', color: 'text-blue-700' };
    }
    
    return { name: 'Altă platformă', icon: 'fas fa-link', color: 'text-gray-600' };
  };
  
  const [detectedPlatform, setDetectedPlatform] = useState(null);
  
  const handleUrlChange = (e) => {
    const url = e.target.value;
    setVideoUrl(url);
    
    if (url) {
      const platform = detectPlatform(url);
      setDetectedPlatform(platform);
    } else {
      setDetectedPlatform(null);
    }
  };
  
  const validateUrl = () => {
    if (!videoUrl.trim()) {
      return 'URL-ul video este obligatoriu';
    }
    
    try {
      new URL(videoUrl);
    } catch {
      return 'URL invalid. Introduceți un URL valid (ex: https://...)';
    }
    
    return null;
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-msvideo'];
    if (!validTypes.includes(file.type)) {
      onError && onError('Format video invalid. Formate acceptate: MP4, WebM, OGG, MOV, AVI');
      return;
    }

    // Validate file size (max 500MB)
    const maxSize = 500 * 1024 * 1024; // 500MB
    if (file.size > maxSize) {
      onError && onError('Fișierul este prea mare. Dimensiunea maximă: 500MB');
      return;
    }

    setSelectedFile(file);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileUpload = async () => {
    if (!selectedFile) {
      onError && onError('Selectați un fișier video');
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      // If onVideoFileUpload is provided, use it
      if (onVideoFileUpload) {
        await onVideoFileUpload({
          file: selectedFile,
          title: title.trim() || selectedFile.name.replace(/\.[^/.]+$/, ''),
          description: description.trim()
        }, (progress) => {
          setUploadProgress(progress);
        });
      } else {
        // Fallback: Create FormData and upload
        const formData = new FormData();
        formData.append('video', selectedFile);
        formData.append('title', title.trim() || selectedFile.name.replace(/\.[^/.]+$/, ''));
        formData.append('description', description.trim());

        // Simulate progress for now (actual implementation would use apiClient with progress)
        onError && onError('Upload de fișiere video nu este încă implementat pe server. Folosiți URL extern.');
        return;
      }

      // Reset form
      setSelectedFile(null);
      setTitle('');
      setDescription('');
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error) {
      onError && onError(error.message || 'Eroare la încărcarea video-ului');
    } finally {
      setLoading(false);
    }
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (inputMode === 'file') {
      await handleFileUpload();
      return;
    }
    
    const error = validateUrl();
    if (error) {
      onError && onError(error);
      return;
    }
    
    setLoading(true);
    
    try {
      await onVideoAdded({
        videoUrl: videoUrl.trim(),
        title: title.trim() || 'Video',
        description: description.trim()
      });
      
      // Reset form
      setVideoUrl('');
      setTitle('');
      setDescription('');
      setDetectedPlatform(null);
      
    } catch (error) {
      onError && onError(error.message || 'Eroare la adăugarea video');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="space-y-4">
      {/* Mode Toggle */}
      {allowFileUpload && (
        <div className="flex rounded-lg border border-gray-300 overflow-hidden">
          <button
            type="button"
            onClick={() => setInputMode('url')}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              inputMode === 'url'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <i className="fas fa-link"></i>
            URL Extern
          </button>
          <button
            type="button"
            onClick={() => setInputMode('file')}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              inputMode === 'file'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <i className="fas fa-upload"></i>
            Încarcă Fișier
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {inputMode === 'url' ? (
          <>
            {/* URL Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                URL Video *
              </label>
              <div className="relative">
                <input
                  type="url"
                  value={videoUrl}
                  onChange={handleUrlChange}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={loading}
                  required
                />
                {detectedPlatform && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <i className={`${detectedPlatform.icon} ${detectedPlatform.color} text-xl`}></i>
                  </div>
                )}
              </div>
              
              {/* Platform Detection */}
              {detectedPlatform && (
                <div className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                  <i className={`${detectedPlatform.icon} ${detectedPlatform.color}`}></i>
                  <span>Platformă detectată: <strong>{detectedPlatform.name}</strong></span>
                </div>
              )}
              
              {/* Help Text */}
              <p className="mt-2 text-xs text-gray-500">
                Platforme suportate: YouTube, Vimeo, Dailymotion, Facebook Video, și altele
              </p>
            </div>
          </>
        ) : (
          <>
            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Selectează fișier video *
              </label>
              
              {!selectedFile ? (
                <div 
                  className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/ogg,video/quicktime,video/x-msvideo"
                    onChange={handleFileSelect}
                    className="hidden"
                    disabled={loading}
                  />
                  <i className="fas fa-film text-4xl text-gray-400 mb-3"></i>
                  <p className="text-sm font-medium text-gray-700 mb-1">
                    Click pentru a selecta un video
                  </p>
                  <p className="text-xs text-gray-500">
                    Formate: MP4, WebM, OGG, MOV, AVI (max 500MB)
                  </p>
                </div>
              ) : (
                <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      <i className="fas fa-file-video text-3xl text-blue-600"></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                        }
                      }}
                      className="flex-shrink-0 text-red-500 hover:text-red-700 p-1"
                      disabled={loading}
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                  
                  {/* Upload Progress */}
                  {loading && uploadProgress > 0 && (
                    <div className="mt-3">
                      <div className="bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        Se încarcă: {uploadProgress}%
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* Title Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Titlu (opțional)
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titlul video-ului"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={loading}
          />
        </div>
        
        {/* Description Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Descriere (opțională)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descriere scurtă a video-ului"
            rows={3}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            disabled={loading}
          />
        </div>
        
        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || (inputMode === 'url' ? !videoUrl : !selectedFile)}
          className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>{inputMode === 'file' ? 'Se încarcă...' : 'Se adaugă...'}</span>
            </>
          ) : (
            <>
              <i className={inputMode === 'file' ? 'fas fa-upload' : 'fas fa-plus'}></i>
              <span>{inputMode === 'file' ? 'Încarcă Video' : 'Adaugă Video'}</span>
            </>
          )}
        </button>
        
        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex gap-3">
            <i className="fas fa-info-circle text-blue-600 mt-0.5"></i>
            <div className="text-sm text-blue-900">
              {inputMode === 'url' ? (
                <>
                  <p className="font-medium mb-2">Cum să adaugi un video extern:</p>
                  <ol className="list-decimal list-inside space-y-1 text-blue-800">
                    <li>Deschide video-ul pe platformă (YouTube, Vimeo, etc.)</li>
                    <li>Copiază URL-ul din bara de adrese</li>
                    <li>Lipește-l în câmpul de mai sus</li>
                    <li>Adaugă un titlu și descriere (opțional)</li>
                    <li>Click pe "Adaugă Video"</li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="font-medium mb-2">Cum să încarci un video:</p>
                  <ol className="list-decimal list-inside space-y-1 text-blue-800">
                    <li>Click pe zona de upload sau trage fișierul</li>
                    <li>Selectează un fișier video (MP4, WebM, etc.)</li>
                    <li>Adaugă un titlu și descriere (opțional)</li>
                    <li>Click pe "Încarcă Video"</li>
                  </ol>
                  <p className="mt-2 text-xs text-blue-700">
                    <i className="fas fa-exclamation-triangle mr-1"></i>
                    Notă: Pentru video-uri mari, încărcarea pe YouTube/Vimeo și adăugarea URL-ului este recomandată.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default VideoUrlInput;
