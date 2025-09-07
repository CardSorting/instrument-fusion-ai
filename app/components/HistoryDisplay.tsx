'use client';

import React, { useState, useEffect } from 'react';

interface CompletedGeneration {
  id: number;
  instrument: {
    name: string;
    emoji: string;
    category: string;
  };
  result: {
    image: string;
    videoUrl: string;
  };
  song: {
    audioUrl: string;
    lyrics: string;
    mood: string;
    genre: string;
    tempo: string;
    tags: string[];
    fileName: string;
  };
  createdAt: string;
}

interface GalleryData {
  generations: CompletedGeneration[];
  total: number;
}

const HistoryDisplay: React.FC = () => {
  const [galleryData, setGalleryData] = useState<GalleryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showGallery, setShowGallery] = useState(false);
  const [selectedGeneration, setSelectedGeneration] = useState<CompletedGeneration | null>(null);

  useEffect(() => {
    if (showGallery) {
      fetchGallery();
    }
  }, [showGallery]);

  const fetchGallery = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/gallery');
      if (response.ok) {
        const data = await response.json();
        setGalleryData(data);
      }
    } catch (error) {
      console.error('Error fetching gallery:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!showGallery) {
    return (
      <div className="mt-16 text-center">
        <button
          onClick={() => setShowGallery(true)}
          className="px-8 py-4 font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-2xl transition-all duration-300 border border-white/10 hover:border-white/20 backdrop-blur-xl"
        >
          <span className="text-2xl mr-3">🎭</span>
          View Your Gallery
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mt-16 p-8 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-teal-400 mb-4"></div>
          <div className="text-slate-400">Loading your gallery...</div>
        </div>
      </div>
    );
  }

  if (!galleryData || galleryData.generations.length === 0) {
    return (
      <div className="mt-16 p-8 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10">
        <div className="text-center">
          <div className="flex items-center justify-between mb-6">
            <div></div>
            <h3 className="text-2xl font-bold text-white">🎭 Your Gallery</h3>
            <button
              onClick={() => setShowGallery(false)}
              className="text-slate-400 hover:text-white transition-colors p-2"
            >
              ✕
            </button>
          </div>
          <div className="text-slate-400 mb-4">Your gallery is empty</div>
          <p className="text-slate-500 text-sm">
            Complete your first music video and song generation to see it here!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-16 space-y-6">
      {/* Gallery Header */}
      <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-3xl font-bold bg-gradient-to-r from-teal-300 to-purple-300 text-transparent bg-clip-text mb-2">
              🎭 Your Gallery
            </h3>
            <p className="text-slate-400">
              {galleryData.total} completed music video{galleryData.total !== 1 ? 's' : ''} and song{galleryData.total !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={() => setShowGallery(false)}
            className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-700/50 rounded-xl"
          >
            ✕ Close
          </button>
        </div>
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {galleryData.generations.map((generation) => (
          <div 
            key={generation.id} 
            className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden hover:scale-105 transition-all duration-300 cursor-pointer group"
            onClick={() => setSelectedGeneration(generation)}
          >
            {/* Thumbnail */}
            <div className="relative overflow-hidden">
              <img 
                src={generation.result.image} 
                alt={`${generation.instrument.name} music video`}
                className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
              <div className="absolute top-4 right-4 bg-slate-900/80 rounded-full p-2 backdrop-blur-sm">
                <span className="text-xl">{generation.instrument.emoji}</span>
              </div>
              <div className="absolute bottom-4 left-4 right-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs bg-teal-500/80 text-white px-2 py-1 rounded-full">
                    🎬 Video
                  </span>
                  <span className="text-xs bg-purple-500/80 text-white px-2 py-1 rounded-full">
                    🎵 Song
                  </span>
                </div>
              </div>
            </div>

            {/* Info */}
            <div className="p-4">
              <h4 className="font-bold text-white mb-1">{generation.instrument.name}</h4>
              <p className="text-sm text-slate-400 mb-2">{generation.song.genre} • {generation.song.mood}</p>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{new Date(generation.createdAt).toLocaleDateString()}</span>
                <span className="hover:text-teal-400 transition-colors">View →</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal for selected generation */}
      {selectedGeneration && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-slate-700">
            <div className="p-8">
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-white mb-2">
                    {selectedGeneration.instrument.emoji} {selectedGeneration.instrument.name} Music Video
                  </h3>
                  <p className="text-slate-400">
                    Created on {new Date(selectedGeneration.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedGeneration(null)}
                  className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-xl"
                >
                  ✕
                </button>
              </div>

              {/* Content Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Video */}
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold text-white">🎬 Music Video</h4>
                  <video 
                    controls
                    className="w-full rounded-xl border border-slate-700"
                    poster={selectedGeneration.result.image}
                  >
                    <source src={selectedGeneration.result.videoUrl} type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                </div>

                {/* Song & Details */}
                <div className="space-y-6">
                  <div>
                    <h4 className="text-lg font-semibold text-white mb-4">🎵 Generated Song</h4>
                    <audio 
                      controls
                      className="w-full rounded-lg bg-slate-800"
                    >
                      <source src={selectedGeneration.song.audioUrl} type="audio/mpeg" />
                      Your browser does not support the audio element.
                    </audio>
                  </div>

                  {/* Song Details */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-800/50 p-3 rounded-lg">
                        <div className="text-xs text-slate-400 mb-1">Genre</div>
                        <div className="text-white font-medium">{selectedGeneration.song.genre}</div>
                      </div>
                      <div className="bg-slate-800/50 p-3 rounded-lg">
                        <div className="text-xs text-slate-400 mb-1">Mood</div>
                        <div className="text-white font-medium">{selectedGeneration.song.mood}</div>
                      </div>
                    </div>

                    <div className="bg-slate-800/50 p-3 rounded-lg">
                      <div className="text-xs text-slate-400 mb-1">Tempo</div>
                      <div className="text-white font-medium">{selectedGeneration.song.tempo}</div>
                    </div>

                    {/* Tags */}
                    {selectedGeneration.song.tags && selectedGeneration.song.tags.length > 0 && (
                      <div>
                        <div className="text-xs text-slate-400 mb-2">Tags</div>
                        <div className="flex flex-wrap gap-2">
                          {selectedGeneration.song.tags.map((tag, index) => (
                            <span 
                              key={index}
                              className="text-xs bg-teal-500/20 text-teal-300 px-2 py-1 rounded-full"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Lyrics */}
                    {selectedGeneration.song.lyrics && (
                      <div>
                        <div className="text-xs text-slate-400 mb-2">Lyrics</div>
                        <div className="bg-slate-800/50 p-4 rounded-lg text-sm text-slate-300 max-h-40 overflow-y-auto">
                          {selectedGeneration.song.lyrics.split('\n').map((line, index) => (
                            <div key={index}>{line}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryDisplay;