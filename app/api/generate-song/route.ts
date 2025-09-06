import { NextRequest, NextResponse } from 'next/server';
import { analyzeImageForSong } from '@/lib/services/geminiService';
import { generateSongWithSonauto } from '@/lib/services/sonautoService';
import { startSongGenerationWorkflow } from '@/lib/services/queueService';
import type { Instrument } from '@/lib/types';
import db from '@/lib/database';
import '@/lib/serverInit'; // Initialize server on first import

// POST - Generate song from existing combination
export async function POST(request: NextRequest) {
  try {
    const { combinationId, imageUrl, instrument } = await request.json() as {
      combinationId: number;
      imageUrl: string;
      instrument: Instrument;
    };

    if (!combinationId || !imageUrl || !instrument) {
      return NextResponse.json(
        { error: 'combinationId, imageUrl, and instrument are required' },
        { status: 400 }
      );
    }

    // Start the song generation workflow using job queues
    const jobId = await startSongGenerationWorkflow(combinationId, imageUrl, instrument);

    // Return the job ID for tracking
    return NextResponse.json({
      jobId,
      status: 'song_generation_started'
    });

  } catch (error) {
    console.error('Error generating song:', error);
    return NextResponse.json(
      { error: 'Failed to generate song' },
      { status: 500 }
    );
  }
}

// GET - Get song generation status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
      return NextResponse.json(
        { error: 'jobId is required' },
        { status: 400 }
      );
    }

    // Get job status from queue service
    const { getJobStatus } = await import('@/lib/services/queueService');
    const status = await getJobStatus(jobId);

    return NextResponse.json(status);

  } catch (error) {
    console.error('Error getting song generation status:', error);
    return NextResponse.json(
      { error: 'Failed to get song generation status' },
      { status: 500 }
    );
  }
}
