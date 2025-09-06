import React, { useState, useRef, useEffect } from 'react';
import { CameraIcon, XMarkIcon, ArrowsPointingOutIcon } from './icons';
import { Instrument } from '@/lib/types';

interface CanvasElement {
  id: string;
  type: 'userPhoto' | 'instrument';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scale: number;
  imageUrl: string;
}

interface PhotoUploadProps {
  onPhotoSelect: (photo: string | null) => void;
  selectedPhoto: string | null;
  selectedInstrument: Instrument | null;
  onCanvasUpdate?: (canvasData: CanvasElement[]) => void;
}

const PhotoUpload: React.FC<PhotoUploadProps> = ({ 
  onPhotoSelect, 
  selectedPhoto, 
  selectedInstrument, 
  onCanvasUpdate 
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [canvasElements, setCanvasElements] = useState<CanvasElement[]>([]);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isResizing, setIsResizing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Initialize canvas elements when photo is uploaded
  useEffect(() => {
    if (selectedPhoto && canvasElements.length === 0) {
      console.log('Initializing canvas with user photo as background');
      initializeCanvasElements();
    }
  }, [selectedPhoto, canvasElements.length]);

  // Update canvas data when elements change
  useEffect(() => {
    if (onCanvasUpdate && canvasElements.length > 0) {
      onCanvasUpdate(canvasElements);
    }
  }, [canvasElements, onCanvasUpdate]);

  const initializeCanvasElements = () => {
    if (!selectedPhoto) return;

    const elements: CanvasElement[] = [
      {
        id: 'user-photo',
        type: 'userPhoto',
        x: 0,
        y: 0,
        width: 0, // Let image determine its own size
        height: 0, // Let image determine its own size
        rotation: 0,
        scale: 1,
        imageUrl: `data:image/png;base64,${selectedPhoto}`
      }
    ];
    console.log('Initializing canvas with user photo as background:', elements);
    setCanvasElements(elements);
  };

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
    setCanvasElements([]);
    setSelectedElement(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Canvas interaction handlers
  const handleElementMouseDown = (e: React.MouseEvent, elementId: string) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('Mouse down on element:', elementId);
    setSelectedElement(elementId);
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !selectedElement) return;

    const deltaX = e.clientX - dragStart.x;
    const deltaY = e.clientY - dragStart.y;

    setCanvasElements(prev => prev.map(element => 
      element.id === selectedElement 
        ? { ...element, x: Math.max(0, Math.min(element.x + deltaX, 800 - element.width)), y: Math.max(0, Math.min(element.y + deltaY, 450 - element.height)) }
        : element
    ));

    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleCanvasMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
  };

  // Add global mouse event listeners for dragging
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!isDragging || !selectedElement) return;

      const deltaX = e.clientX - dragStart.x;
      const deltaY = e.clientY - dragStart.y;

      console.log('Dragging element:', selectedElement, 'delta:', deltaX, deltaY);

      setCanvasElements(prev => prev.map(element => 
        element.id === selectedElement 
          ? { ...element, x: Math.max(0, Math.min(element.x + deltaX, 800 - element.width)), y: Math.max(0, Math.min(element.y + deltaY, 450 - element.height)) }
          : element
      ));

      setDragStart({ x: e.clientX, y: e.clientY });
    };

    const handleGlobalMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isDragging, selectedElement, dragStart]);

  const handleElementClick = (elementId: string) => {
    setSelectedElement(elementId);
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current) {
      setSelectedElement(null);
    }
  };

  const updateElementSize = (elementId: string, newWidth: number, newHeight: number) => {
    setCanvasElements(prev => prev.map(element => 
      element.id === elementId 
        ? { ...element, width: newWidth, height: newHeight }
        : element
    ));
  };

  const updateElementRotation = (elementId: string, rotation: number) => {
    setCanvasElements(prev => prev.map(element => 
      element.id === elementId 
        ? { ...element, rotation }
        : element
    ));
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <h3 className="text-xl font-bold text-white mb-2 text-center bg-gradient-to-r from-teal-300 to-purple-300 text-transparent bg-clip-text">
        📸 Upload Your Photo & Arrange Canvas
      </h3>
      <p className="text-sm text-slate-400 text-center mb-6">
        Add a photo of yourself and arrange it on the 16:9 canvas with your instrument
      </p>
      
      {!selectedPhoto ? (
        <div
          className={`w-full h-56 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 relative overflow-hidden group ${
            isDragOver 
              ? 'border-teal-400 bg-teal-400/10 scale-105' 
              : 'border-slate-600/50 hover:border-teal-400/70 hover:bg-slate-800/30 hover:scale-102'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={handleClick}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative z-10 text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-teal-500/20 to-purple-500/20 rounded-full flex items-center justify-center mb-4 mx-auto group-hover:scale-110 transition-transform duration-300">
              <CameraIcon className="w-8 h-8 text-teal-400" />
            </div>
            <p className="text-slate-200 font-semibold mb-2 text-lg">
              Drop your photo here or click to upload
            </p>
            <p className="text-slate-400 text-sm">
              JPG, PNG, or WebP (max 5MB)
            </p>
          </div>
        </div>
      ) : selectedPhoto ? (
        <div className="space-y-6">
          {/* Canvas Controls */}
          <div className="flex items-center justify-between bg-slate-800/30 rounded-xl p-4 border border-slate-600/50">
            <div className="flex items-center gap-4">
              <span className="text-slate-300 font-medium">16:9 Canvas Preview</span>
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <ArrowsPointingOutIcon className="w-4 h-4" />
                <span>Photo in original aspect ratio</span>
              </div>
            </div>
            <button
              onClick={handleRemovePhoto}
              className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg transition-all duration-300 flex items-center gap-2"
            >
              <XMarkIcon className="w-4 h-4" />
              Remove Photo
            </button>
          </div>

          {/* 16:9 Canvas */}
          <div className="relative bg-slate-900/50 rounded-2xl border-2 border-slate-600/50 overflow-hidden">
            <div 
              ref={canvasRef}
              className="relative w-full aspect-video bg-gradient-to-br from-slate-800 to-slate-900 cursor-crosshair"
              onClick={handleCanvasClick}
              style={{ minHeight: '400px' }}
            >
              {/* Canvas Grid */}
              <div className="absolute inset-0 opacity-10">
                <div className="w-full h-full" style={{
                  backgroundImage: `
                    linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
                  `,
                  backgroundSize: '20px 20px'
                }}></div>
              </div>

              {/* User Photo as Background */}
              {canvasElements.map((element) => (
                <div
                  key={element.id}
                  className="absolute inset-0 w-full h-full flex items-center justify-center"
                >
                  {/* Background Image */}
                  <img
                    src={element.imageUrl}
                    alt="Your photo"
                    className="max-w-full max-h-full object-contain"
                    style={{
                      objectPosition: 'center center'
                    }}
                    draggable={false}
                  />
                  
                  {/* Backdrop Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-800/20 via-slate-700/10 to-slate-900/30 pointer-events-none"></div>
                </div>
              ))}

              {/* Canvas Info */}
              <div className="absolute bottom-4 left-4 bg-slate-800/80 text-white text-xs px-3 py-2 rounded-lg backdrop-blur-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-teal-400 rounded-full"></div>
                  <span>16:9 Canvas • Photo in original aspect ratio</span>
                </div>
              </div>
            </div>
          </div>

          {/* Canvas Instructions */}
          <div className="bg-gradient-to-r from-teal-500/10 to-purple-500/10 rounded-xl p-4 border border-teal-500/20">
            <p className="text-slate-300 text-sm text-center">
              ✨ <strong>Your photo is displayed in its original aspect ratio!</strong> Your uploaded image is centered on the 16:9 canvas with a subtle backdrop overlay.
              <br />
              <span className="text-teal-300 font-medium">This preview shows how your thumbnail will look. Click "Continue to Generate Thumbnail" when ready.</span>
            </p>
          </div>
        </div>
      ) : (
        <div className="relative group">
          <div className="w-full h-56 bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl overflow-hidden border-2 border-teal-400/50 shadow-xl relative">
            <img 
              src={`data:image/png;base64,${selectedPhoto}`}
              alt="Your photo"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
          </div>
          <button
            onClick={handleRemovePhoto}
            className="absolute top-3 right-3 p-2 bg-red-500/90 hover:bg-red-600 text-white rounded-full transition-all duration-300 backdrop-blur-sm shadow-lg hover:scale-110"
            aria-label="Remove photo"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
          <div className="mt-4 text-center">
            <p className="text-slate-300 font-medium">
              ✨ Great! You'll be featured as the musician in your fusion.
            </p>
          </div>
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
