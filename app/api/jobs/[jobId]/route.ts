import { NextRequest, NextResponse } from 'next/server';
import { getJobProgress } from '@/lib/services/queueService';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;
    
    if (!jobId) {
      return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
    }

    const progress = await getJobProgress(jobId);
    
    if (!progress) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    return NextResponse.json(progress);
  } catch (error) {
    console.error('Error fetching job progress:', error);
    return NextResponse.json({ error: 'Failed to fetch job progress' }, { status: 500 });
  }
}
