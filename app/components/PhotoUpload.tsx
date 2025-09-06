import React, { useState, useRef } from 'react';
import { CameraIcon, XMarkIcon } from './icons';

interface PhotoUploadProps {
  onPhotoSelect: (photo: string | null) => void;
  selectedPhoto: string | null;
}

const PhotoUpload: React.FC<PhotoUploadProps> = ({ onPhotoSelect, selectedPhoto }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        // Remove the data:image/...;base64, prefix to get just the base64 data
        const base64Data = result.split(',')[1];
        onPhotoSelect(base64Data);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleRemovePhoto = () => {
    onPhotoSelect(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <h3 className="text-lg font-semibold text-white mb-4 text-center">
        📸 Upload Your Photo (Optional)
      </h3>
      
      {selectedPhoto ? (
        <div className="relative">
          <div className="w-full h-48 bg-slate-800 rounded-lg overflow-hidden border-2 border-teal-400">
            <img 
              src={`data:image/png;base64,${selectedPhoto}`}
              alt="Your photo"
              className="w-full h-full object-cover"
            />
          </div>
          <button
            onClick={handleRemovePhoto}
            className="absolute top-2 right-2 p-1 bg-red-500 hover:bg-red-600 text-white rounded-full transition-colors"
            aria-label="Remove photo"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
          <p className="text-center text-sm text-slate-400 mt-2">
            Great! You'll be featured as the musician in your fusion.
          </p>
        </div>
      ) : (
        <div
          className={`w-full h-48 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-colors ${
            isDragOver 
              ? 'border-teal-400 bg-teal-400/10' 
              : 'border-slate-600 hover:border-teal-400 hover:bg-slate-800/50'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={handleClick}
        >
          <CameraIcon className="w-12 h-12 text-slate-400 mb-3" />
          <p className="text-slate-300 font-medium mb-1">
            Drop your photo here or click to upload
          </p>
          <p className="text-slate-500 text-sm">
            JPG, PNG, or WebP (max 5MB)
          </p>
        </div>
      )}
      
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />
      
      <p className="text-xs text-slate-500 text-center mt-3">
        Upload a photo of yourself to be featured as the musician playing your custom instrument!
      </p>
    </div>
  );
};

export default PhotoUpload;
