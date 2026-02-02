import { useState, useCallback } from 'react';
import apiClient from '../../services/apiClient';

const FileUpload = ({ 
  entityType = 'production', 
  entityId, 
  onUploadSuccess,
  onUploadError,
  accept = 'image/*',
  multiple = true,
  maxSize = 10485760, // 10MB
  label = 'Upload Files'
}) => {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const validateFile = useCallback((file) => {
    if (file.size > maxSize) {
      return `File ${file.name} is too large. Maximum size is ${(maxSize / 1024 / 1024).toFixed(2)}MB`;
    }
    if (accept !== '*' && !file.type.match(accept.replace('*', '.*'))) {
      return `File ${file.name} has invalid type. Accepted: ${accept}`;
    }
    return null;
  }, [maxSize, accept]);

  const uploadFiles = useCallback(async (files) => {
    if (!entityId) {
      onUploadError && onUploadError(new Error('Entity ID is required'));
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    const validFiles = [];
    
    for (const file of files) {
      const error = validateFile(file);
      if (error) {
        onUploadError && onUploadError(new Error(error));
        continue;
      }
      formData.append('images', file);
      validFiles.push(file);
    }

    if (validFiles.length === 0) {
      setUploading(false);
      return;
    }

    try {
      const response = await apiClient.post(`/images/upload/${entityType}/${entityId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        },
      });

      if (response.data.success) {
        onUploadSuccess && onUploadSuccess(response.data);
        setUploadProgress(0);
      } else {
        throw new Error(response.data.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      onUploadError && onUploadError(error);
    } finally {
      setUploading(false);
    }
  }, [entityId, entityType, onUploadError, onUploadSuccess, validateFile]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      uploadFiles(Array.from(e.dataTransfer.files));
    }
  }, [uploadFiles]);

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files.length > 0) {
      uploadFiles(Array.from(e.target.files));
    }
  };

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          dragActive
            ? 'border-primary-500 bg-primary-50'
            : 'border-gray-300 bg-gray-50 hover:border-primary-400'
        } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
      >
        <input
          type="file"
          id="file-upload"
          onChange={handleChange}
          accept={accept}
          multiple={multiple}
          disabled={uploading}
          className="hidden"
        />
        
        <label
          htmlFor="file-upload"
          className="cursor-pointer flex flex-col items-center"
        >
          {uploading ? (
            <>
              <i className="fas fa-spinner fa-spin text-4xl text-primary-600 mb-3"></i>
              <p className="text-sm text-gray-600">Uploading... {uploadProgress}%</p>
              <div className="w-full max-w-xs mt-2 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            </>
          ) : (
            <>
              <i className="fas fa-cloud-upload-alt text-4xl text-gray-400 mb-3"></i>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-semibold text-primary-600">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-gray-500">
                {accept === 'image/*' ? 'PNG, JPG, GIF' : accept} up to {(maxSize / 1024 / 1024).toFixed(0)}MB
              </p>
            </>
          )}
        </label>
      </div>
    </div>
  );
};

export default FileUpload;
