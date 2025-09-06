'use client';

import React, { useState, useEffect } from 'react';
import { Music, Loader2, CheckCircle, XCircle, Sparkles } from 'lucide-react';

interface SongProgressProps {
  jobId: string;
  onComplete?: (song: any) => void;
  onError?: (error: string) => void;
}

interface JobStatus {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  message: string;
  result?: any;
  error?: string;
}

export const SongProgress: React.FC<SongProgressProps> = ({ 
  jobId, 
  onComplete, 
  onError 
}) => {
  const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
  const [isPolling, setIsPolling] = useState(true);

  useEffect(() => {
    if (!jobId || !isPolling) return;

    const pollStatus = async () => {
      try {
        const response = await fetch(`/api/generate-song?jobId=${jobId}`);
        if (!response.ok) {
          throw new Error('Failed to fetch job status');
        }

        const status: JobStatus = await response.json();
        setJobStatus(status);

        if (status.status === 'completed') {
          setIsPolling(false);
          onComplete?.(status.result);
        } else if (status.status === 'failed') {
          setIsPolling(false);
          onError?.(status.error || 'Song generation failed');
        }
      } catch (error) {
        console.error('Error polling job status:', error);
        setIsPolling(false);
        onError?.(error instanceof Error ? error.message : 'Unknown error');
      }
    };

    // Poll immediately, then every 2 seconds
    pollStatus();
    const interval = setInterval(pollStatus, 2000);

    return () => clearInterval(interval);
  }, [jobId, isPolling, onComplete, onError]);

  if (!jobStatus) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
        <div className="flex items-center justify-center space-x-3">
          <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
          <span className="text-gray-700">Initializing song generation...</span>
        </div>
      </div>
    );
  }

  const getStatusIcon = () => {
    switch (jobStatus.status) {
      case 'pending':
        return <Loader2 className="w-6 h-6 animate-spin text-blue-600" />;
      case 'processing':
        return <Loader2 className="w-6 h-6 animate-spin text-purple-600" />;
      case 'completed':
        return <CheckCircle className="w-6 h-6 text-green-600" />;
      case 'failed':
        return <XCircle className="w-6 h-6 text-red-600" />;
      default:
        return <Music className="w-6 h-6 text-gray-600" />;
    }
  };

  const getStatusColor = () => {
    switch (jobStatus.status) {
      case 'pending':
        return 'bg-blue-600';
      case 'processing':
        return 'bg-purple-600';
      case 'completed':
        return 'bg-green-600';
      case 'failed':
        return 'bg-red-600';
      default:
        return 'bg-gray-600';
    }
  };

  const getStatusText = () => {
    switch (jobStatus.status) {
      case 'pending':
        return 'Queued for processing';
      case 'processing':
        return 'Generating your song';
      case 'completed':
        return 'Song generation complete!';
      case 'failed':
        return 'Song generation failed';
      default:
        return 'Unknown status';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
      <div className="text-center">
        {/* Status Icon */}
        <div className="flex justify-center mb-4">
          <div className="relative">
            {getStatusIcon()}
            {jobStatus.status === 'processing' && (
              <div className="absolute -top-1 -right-1">
                <Sparkles className="w-4 h-4 text-yellow-500 animate-pulse" />
              </div>
            )}
          </div>
        </div>

        {/* Status Text */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {getStatusText()}
        </h3>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-300 ${getStatusColor()}`}
              style={{ width: `${jobStatus.progress}%` }}
            />
          </div>
          <p className="text-sm text-gray-600 mt-1">
            {jobStatus.progress}% complete
          </p>
        </div>

        {/* Current Message */}
        <div className="bg-gray-50 rounded-lg p-3 mb-4">
          <p className="text-sm text-gray-700">
            {jobStatus.message || 'Processing...'}
          </p>
        </div>

        {/* Error Message */}
        {jobStatus.status === 'failed' && jobStatus.error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <p className="text-sm text-red-700">
              {jobStatus.error}
            </p>
          </div>
        )}

        {/* Processing Steps */}
        {jobStatus.status === 'processing' && (
          <div className="text-left">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Current Step:</h4>
            <div className="space-y-2">
              {jobStatus.progress >= 20 && (
                <div className="flex items-center space-x-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-gray-600">Analyzing image with Gemini</span>
                </div>
              )}
              {jobStatus.progress >= 40 && (
                <div className="flex items-center space-x-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-gray-600">Song analysis complete</span>
                </div>
              )}
              {jobStatus.progress >= 50 && (
                <div className="flex items-center space-x-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-gray-600">Generating music with Sonauto</span>
                </div>
              )}
              {jobStatus.progress >= 80 && (
                <div className="flex items-center space-x-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-gray-600">Uploading to storage</span>
                </div>
              )}
              {jobStatus.progress >= 100 && (
                <div className="flex items-center space-x-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-gray-600">Finalizing song</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Success Message */}
        {jobStatus.status === 'completed' && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <p className="text-sm text-green-700">
              Your song has been generated successfully! 🎵
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
