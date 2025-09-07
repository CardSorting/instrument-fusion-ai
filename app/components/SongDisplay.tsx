'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Download, Music, Clock, Tag } from 'lucide-react';
import type { GeneratedSong } from '@/lib/types';

interface SongDisplayProps {
  song: GeneratedSong;
  onClose?: () => void;
}

export const SongDisplay: React.FC<SongDisplayProps> = ({ song, onClose }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  
  // Enhanced loading states
  const [loadingState, setLoadingState] = useState<'initial' | 'loading' | 'buffering' | 'ready' | 'error'>('initial');
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [showFullComponent, setShowFullComponent] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBuffering, setIsBuffering] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const loadingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const maxRetries = 3;
  const retryDelays = [1000, 2000, 4000]; // Progressive retry delays

  // Cleanup function
  const cleanup = () => {
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
  };

  // Retry mechanism
  const retryLoad = () => {
    if (retryCount >= maxRetries) {
      setLoadingState('error');
      setErrorMessage('Failed to load audio after multiple attempts. Please check your connection and try again.');
      return;
    }

    const delay = retryDelays[retryCount] || 4000;
    setRetryCount(prev => prev + 1);
    setErrorMessage(`Retrying... (${retryCount + 1}/${maxRetries})`);
    
    retryTimeoutRef.current = setTimeout(() => {
      const audio = audioRef.current;
      if (audio) {
        setLoadingState('loading');
        audio.load();
      }
    }, delay);
  };

  // Progressive loading progress simulation
  const simulateLoadingProgress = () => {
    setLoadingProgress(0);
    const progressInterval = setInterval(() => {
      setLoadingProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return prev;
        }
        return prev + Math.random() * 15;
      });
    }, 150);

    return () => clearInterval(progressInterval);
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !song.audioUrl) return;

    // Reset states
    setLoadingState('loading');
    setLoadingProgress(0);
    setShowFullComponent(false);
    setIsPlaying(false);
    setErrorMessage(null);
    setIsBuffering(false);

    const cleanupProgress = simulateLoadingProgress();

    const updateTime = () => {
      if (!isBuffering) {
        setCurrentTime(audio.currentTime);
      }
    };
    
    const updateDuration = () => {
      setDuration(audio.duration);
    };
    
    const handleEnded = () => {
      setIsPlaying(false);
    };
    
    const handleLoadStart = () => {
      setIsPlaying(false);
      setLoadingState('loading');
      setLoadingProgress(5);
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      setLoadingProgress(60);
    };

    const handleCanPlay = () => {
      setLoadingState('buffering');
      setLoadingProgress(85);
      
      // Simulate buffering check
      const bufferCheckInterval = setInterval(() => {
        if (audio.readyState >= 3) { // HAVE_FUTURE_DATA or higher
          clearInterval(bufferCheckInterval);
          setLoadingProgress(100);
          
          // Graceful transition timing
          loadingTimeoutRef.current = setTimeout(() => {
            setLoadingState('ready');
            setTimeout(() => {
              setShowFullComponent(true);
              setRetryCount(0); // Reset retry count on success
            }, 200);
          }, 600);
        }
      }, 100);
    };

    const handleCanPlayThrough = () => {
      setLoadingProgress(100);
      setLoadingState('ready');
    };

    const handleWaiting = () => {
      setIsBuffering(true);
    };

    const handlePlaying = () => {
      setIsBuffering(false);
    };

    const handleStalled = () => {
      setIsBuffering(true);
      setLoadingState('buffering');
    };

    const handleError = (event: Event) => {
      console.error('Audio loading error:', event);
      cleanupProgress();
      setLoadingState('error');
      
      const target = event.target as HTMLAudioElement;
      const error = target.error;
      
      let errorMsg = 'Failed to load audio';
      if (error) {
        switch (error.code) {
          case MediaError.MEDIA_ERR_ABORTED:
            errorMsg = 'Audio loading was aborted';
            break;
          case MediaError.MEDIA_ERR_NETWORK:
            errorMsg = 'Network error while loading audio';
            break;
          case MediaError.MEDIA_ERR_DECODE:
            errorMsg = 'Audio decoding error';
            break;
          case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
            errorMsg = 'Audio format not supported';
            break;
        }
      }
      
      setErrorMessage(errorMsg);
      
      // Auto-retry on network errors
      if (!error || error.code === MediaError.MEDIA_ERR_NETWORK) {
        setTimeout(retryLoad, 1000);
      }
    };

    // Add all event listeners
    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('loadstart', handleLoadStart);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('canplaythrough', handleCanPlayThrough);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('stalled', handleStalled);
    audio.addEventListener('error', handleError);

    // Start loading
    audio.load();

    return () => {
      cleanupProgress();
      cleanup();
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('loadstart', handleLoadStart);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('canplaythrough', handleCanPlayThrough);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('stalled', handleStalled);
      audio.removeEventListener('error', handleError);
    };
  }, [song.audioUrl, retryCount]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.src = '';
        audio.load();
      }
    };
  }, []);

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;

    const newTime = parseFloat(e.target.value);
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isMuted) {
      audio.volume = volume;
      setIsMuted(false);
    } else {
      audio.volume = 0;
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;

    const newVolume = parseFloat(e.target.value);
    audio.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const downloadSong = () => {
    const link = document.createElement('a');
    link.href = song.audioUrl;
    link.download = song.fileName || 'generated-song.mp3';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  // Enhanced Loading Component with progress states
  const LoadingComponent = () => {
    const getLoadingMessage = () => {
      switch (loadingState) {
        case 'loading':
          return 'Loading audio file...';
        case 'buffering':
          return 'Buffering audio data...';
        case 'error':
          return errorMessage || 'Error loading audio';
        default:
          return 'Initializing...';
      }
    };

    const getProgressColor = () => {
      switch (loadingState) {
        case 'error':
          return 'bg-red-500';
        case 'buffering':
          return 'bg-yellow-500';
        case 'ready':
          return 'bg-green-500';
        default:
          return 'bg-purple-500';
      }
    };

    return (
      <div className="bg-white rounded-lg shadow-lg p-6 max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="bg-purple-100 p-3 rounded-full relative">
              <Music className="w-6 h-6 text-purple-600" />
              {loadingState === 'loading' && (
                <div className="absolute inset-0 rounded-full border-2 border-purple-300 border-t-purple-600 animate-spin"></div>
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Generated Song</h2>
              <p className="text-sm text-gray-500">Preparing your audio experience...</p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              ✕
            </button>
          )}
        </div>

        {/* Loading Progress Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-700">{getLoadingMessage()}</span>
            <span className="text-sm text-gray-500">{Math.round(loadingProgress)}%</span>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2.5 mb-4 overflow-hidden">
            <div 
              className={`h-2.5 rounded-full transition-all duration-300 ease-out ${getProgressColor()}`}
              style={{ width: `${loadingProgress}%` }}
            >
              <div className="h-full w-full bg-white/30 animate-pulse"></div>
            </div>
          </div>

          {/* Loading States */}
          <div className="flex items-center justify-center space-x-6 py-4">
            <div className={`flex flex-col items-center space-y-2 ${loadingProgress > 0 ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${loadingProgress > 0 ? 'bg-green-100' : 'bg-gray-100'}`}>
                {loadingProgress > 0 ? '✓' : '1'}
              </div>
              <span className="text-xs font-medium">Connect</span>
            </div>
            <div className="flex-1 h-px bg-gray-200 relative">
              <div className={`absolute inset-0 h-full bg-green-500 transition-all duration-500 ${loadingProgress > 30 ? 'w-full' : 'w-0'}`}></div>
            </div>
            <div className={`flex flex-col items-center space-y-2 ${loadingProgress > 30 ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${loadingProgress > 30 ? 'bg-green-100' : 'bg-gray-100'}`}>
                {loadingProgress > 30 ? '✓' : '2'}
              </div>
              <span className="text-xs font-medium">Download</span>
            </div>
            <div className="flex-1 h-px bg-gray-200 relative">
              <div className={`absolute inset-0 h-full bg-green-500 transition-all duration-500 ${loadingProgress > 70 ? 'w-full' : 'w-0'}`}></div>
            </div>
            <div className={`flex flex-col items-center space-y-2 ${loadingProgress > 70 ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${loadingProgress > 70 ? 'bg-green-100' : 'bg-gray-100'}`}>
                {loadingProgress > 70 ? '✓' : '3'}
              </div>
              <span className="text-xs font-medium">Process</span>
            </div>
            <div className="flex-1 h-px bg-gray-200 relative">
              <div className={`absolute inset-0 h-full bg-green-500 transition-all duration-500 ${loadingProgress >= 100 ? 'w-full' : 'w-0'}`}></div>
            </div>
            <div className={`flex flex-col items-center space-y-2 ${loadingProgress >= 100 ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${loadingProgress >= 100 ? 'bg-green-100' : 'bg-gray-100'}`}>
                {loadingProgress >= 100 ? '✓' : '4'}
              </div>
              <span className="text-xs font-medium">Ready</span>
            </div>
          </div>
        </div>

        {/* Enhanced Skeleton UI */}
        <div className="space-y-6 opacity-60">
          {/* Audio Player Skeleton with shimmer */}
          <div className="bg-gray-50 rounded-lg p-4 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full animate-pulse duration-1000"></div>
            
            {/* Progress Bar Skeleton */}
            <div className="mb-4">
              <div className="w-full h-2 bg-gray-200 rounded-lg mb-1 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-purple-200/50 to-transparent animate-pulse"></div>
              </div>
              <div className="flex justify-between">
                <div className="h-3 bg-gray-200 rounded w-8"></div>
                <div className="h-3 bg-gray-200 rounded w-8"></div>
              </div>
            </div>

            {/* Controls Skeleton */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-purple-200 rounded-full relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-pulse"></div>
                </div>
                <div className="w-5 h-5 bg-gray-200 rounded"></div>
                <div className="w-20 h-1 bg-gray-200 rounded"></div>
              </div>
              <div className="w-24 h-8 bg-gray-200 rounded-lg"></div>
            </div>
          </div>

          {/* Song Information Skeleton with staggered animation */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded w-16 animate-pulse" style={{ animationDelay: '0ms' }}></div>
              <div className="h-4 bg-gray-200 rounded w-20 animate-pulse" style={{ animationDelay: '150ms' }}></div>
              <div className="h-4 bg-gray-200 rounded w-24 animate-pulse" style={{ animationDelay: '300ms' }}></div>
            </div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded w-28 animate-pulse" style={{ animationDelay: '100ms' }}></div>
              <div className="flex flex-wrap gap-1">
                <div className="h-6 bg-blue-100 rounded-full w-16 animate-pulse" style={{ animationDelay: '200ms' }}></div>
                <div className="h-6 bg-blue-100 rounded-full w-12 animate-pulse" style={{ animationDelay: '350ms' }}></div>
                <div className="h-6 bg-blue-100 rounded-full w-20 animate-pulse" style={{ animationDelay: '500ms' }}></div>
              </div>
              <div className="h-4 bg-gray-200 rounded w-18 animate-pulse" style={{ animationDelay: '250ms' }}></div>
            </div>
          </div>
        </div>

        {/* Error State with Fallback Options */}
        {loadingState === 'error' && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
                  <span className="text-red-600 text-sm">!</span>
                </div>
                <div>
                  <p className="text-red-800 font-medium text-sm">Audio Streaming Failed</p>
                  <p className="text-red-600 text-xs">{errorMessage}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setRetryCount(0);
                  setLoadingState('loading');
                  const audio = audioRef.current;
                  if (audio) audio.load();
                }}
                className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 transition-colors"
              >
                Retry
              </button>
            </div>
            
            {/* Fallback Options */}
            <div className="border-t border-red-200 pt-3">
              <p className="text-red-700 text-xs mb-3">Try these alternatives:</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = song.audioUrl;
                    link.download = song.fileName || 'generated-song.mp3';
                    link.target = '_blank';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="px-3 py-1 bg-blue-100 text-blue-800 text-xs rounded hover:bg-blue-200 transition-colors flex items-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  Download & Play Locally
                </button>
                <button
                  onClick={() => {
                    window.open(song.audioUrl, '_blank', 'noopener,noreferrer');
                  }}
                  className="px-3 py-1 bg-purple-100 text-purple-800 text-xs rounded hover:bg-purple-200 transition-colors"
                >
                  Open in New Tab
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Show loading component while not ready
  if (loadingState !== 'ready' || !showFullComponent) {
    return <LoadingComponent />;
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-2xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="bg-purple-100 p-3 rounded-full">
            <Music className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Generated Song</h2>
            <p className="text-sm text-gray-500">Created with AI</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            ✕
          </button>
        )}
      </div>

      {/* Audio Player */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6 relative">
        <audio
          ref={audioRef}
          src={song.audioUrl}
          preload="metadata"
        />
        
        {/* Buffering Indicator */}
        {isBuffering && (
          <div className="absolute top-2 right-2 flex items-center space-x-2 bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs">
            <div className="w-3 h-3 border border-yellow-600 border-t-transparent rounded-full animate-spin"></div>
            <span>Buffering...</span>
          </div>
        )}
        
        {/* Progress Bar */}
        <div className="mb-4">
          <input
            type="range"
            min="0"
            max={duration || 0}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
            disabled={isBuffering}
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={togglePlayPause}
              disabled={isBuffering}
              className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white p-3 rounded-full transition-colors relative overflow-hidden"
            >
              {isBuffering ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5" />
              )}
              {isBuffering && (
                <div className="absolute inset-0 bg-gray-500/20 animate-pulse"></div>
              )}
            </button>
            
            <button
              onClick={toggleMute}
              className="text-gray-600 hover:text-gray-800 transition-colors"
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-20 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
            />
          </div>

          <button
            onClick={downloadSong}
            className="flex items-center space-x-2 bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download</span>
          </button>
        </div>
      </div>

      {/* Song Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <Tag className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Genre:</span>
            <span className="text-sm text-gray-600 capitalize">{song.genre}</span>
          </div>
          
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-700">Mood:</span>
            <span className="text-sm text-gray-600 capitalize">{song.mood}</span>
          </div>
          
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Tempo:</span>
            <span className="text-sm text-gray-600 capitalize">{song.tempo}</span>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <span className="text-sm font-medium text-gray-700">Instruments:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {song.instruments.map((instrument, index) => (
                <span
                  key={index}
                  className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full"
                >
                  {instrument}
                </span>
              ))}
            </div>
          </div>
          
          <div>
            <span className="text-sm font-medium text-gray-700">File Size:</span>
            <span className="text-sm text-gray-600 ml-2">{formatFileSize(song.fileSize)}</span>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="mb-6">
        <h3 className="text-sm font-medium text-gray-700 mb-2">Description</h3>
        <p className="text-sm text-gray-600">{song.description}</p>
      </div>

      {/* Lyrics */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-3">Lyrics</h3>
        <div className="bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto">
          <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
            {song.lyrics}
          </pre>
        </div>
      </div>

      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #7c3aed;
          cursor: pointer;
        }
        
        .slider::-moz-range-thumb {
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #7c3aed;
          cursor: pointer;
          border: none;
        }
      `}</style>
    </div>
  );
};
