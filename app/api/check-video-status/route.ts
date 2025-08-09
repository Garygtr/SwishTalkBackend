import { NextRequest, NextResponse } from 'next/server'
import { createVideoStatusChecker } from '@/lib/video-status-checker'

// Configure runtime and timeout
export const runtime = 'nodejs'
export const maxDuration = 1200 // 20 minutes in seconds

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const videoId = searchParams.get('videoId')

    if (!videoId) {
      return NextResponse.json(
        { error: 'Video ID is required' },
        { status: 400 }
      )
    }

    const statusChecker = createVideoStatusChecker()
    
    if (!statusChecker) {
      return NextResponse.json(
        { error: 'TwelveLabs API not configured' },
        { status: 500 }
      )
    }

    try {
      const statusInfo = await statusChecker.checkVideoStatus(videoId)
      const description = statusChecker.getStatusDescription(statusInfo)

      return NextResponse.json({
        success: true,
        videoId: statusInfo.videoId,
        ready: statusInfo.ready,
        status: statusInfo.status,
        description: description,
        indexingProgress: statusInfo.indexingProgress,
        timestamp: new Date().toISOString()
      })

    } catch (statusError) {
      console.error('Status check error:', statusError)
      
      return NextResponse.json({
        success: false,
        videoId: videoId,
        ready: false,
        status: 'error',
        description: '❌ Failed to check status',
        error: statusError instanceof Error ? statusError.message : 'Unknown error',
        timestamp: new Date().toISOString()
      }, { status: 500 })
    }

  } catch (error) {
    console.error('Video status check error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { videoId, maxWaitMinutes = 15 } = body

    if (!videoId) {
      return NextResponse.json(
        { error: 'Video ID is required' },
        { status: 400 }
      )
    }

    const statusChecker = createVideoStatusChecker()
    
    if (!statusChecker) {
      return NextResponse.json(
        { error: 'TwelveLabs API not configured' },
        { status: 500 }
      )
    }

    try {
      console.log(`Starting to wait for video ${videoId} to be ready...`)
      
      const statusInfo = await statusChecker.waitForVideoReady(
        videoId, 
        maxWaitMinutes,
        (progress) => {
          console.log(`Progress update: ${statusChecker.getStatusDescription(progress)}`)
        }
      )

      const description = statusChecker.getStatusDescription(statusInfo)

      return NextResponse.json({
        success: true,
        videoId: statusInfo.videoId,
        ready: statusInfo.ready,
        status: statusInfo.status,
        description: description,
        indexingProgress: statusInfo.indexingProgress,
        message: 'Video is ready for analysis',
        timestamp: new Date().toISOString()
      })

    } catch (waitError) {
      console.error('Wait for video error:', waitError)
      
      return NextResponse.json({
        success: false,
        videoId: videoId,
        ready: false,
        status: 'timeout',
        description: '⏰ Indexing timeout',
        error: waitError instanceof Error ? waitError.message : 'Unknown error',
        message: 'Video indexing timed out. The video may still be processing in the background.',
        timestamp: new Date().toISOString()
      }, { status: 408 })
    }

  } catch (error) {
    console.error('Video wait request error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Add OPTIONS method for CORS
export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 })
} 