import { createTwelveLabsClient } from './twelvelabs'

export interface VideoStatusInfo {
  videoId: string
  ready: boolean
  status: string
  indexingProgress?: {
    hasHls: boolean
    hasSystemMetadata: boolean
    hasMetadata: boolean
  }
  rawData?: any
}

/**
 * Utility to check the status of videos in TwelveLabs
 */
export class VideoStatusChecker {
  private client: any

  constructor() {
    this.client = createTwelveLabsClient()
  }

  /**
   * Check the status of a specific video
   */
  async checkVideoStatus(videoId: string): Promise<VideoStatusInfo> {
    if (!this.client) {
      throw new Error('TwelveLabs client not configured')
    }

    try {
      const statusResult = await this.client.checkVideoStatus(videoId)
      
      return {
        videoId,
        ready: statusResult.ready,
        status: statusResult.status || 'unknown',
        indexingProgress: statusResult.details ? {
          hasHls: statusResult.details.hasHls || false,
          hasSystemMetadata: statusResult.details.hasSystemMetadata || false,
          hasMetadata: statusResult.details.hasMetadata || false
        } : undefined,
        rawData: statusResult.details?.videoData
      }
    } catch (error) {
      console.error('Error checking video status:', error)
      throw new Error(`Failed to check video status: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Wait for a video to be ready with progress updates
   */
  async waitForVideoReady(videoId: string, maxWaitMinutes: number = 15, onProgress?: (info: VideoStatusInfo) => void): Promise<VideoStatusInfo> {
    if (!this.client) {
      throw new Error('TwelveLabs client not configured')
    }

    const startTime = Date.now()
    const maxWaitMs = maxWaitMinutes * 60 * 1000
    let attempts = 0

    while (Date.now() - startTime < maxWaitMs) {
      attempts++
      
      try {
        const statusInfo = await this.checkVideoStatus(videoId)
        
        // Call progress callback if provided
        if (onProgress) {
          onProgress(statusInfo)
        }

        console.log(`Status check ${attempts}: Video ${videoId} - ${statusInfo.status} (ready: ${statusInfo.ready})`)
        
        if (statusInfo.ready) {
          console.log('✅ Video is ready for analysis!')
          return statusInfo
        }

        // Progressive wait: start with 10s, increase to 30s after 10 attempts
        const waitTime = attempts < 10 ? 10000 : 30000
        console.log(`⏳ Waiting ${waitTime/1000}s before next check...`)
        await new Promise(resolve => setTimeout(resolve, waitTime))

      } catch (error) {
        console.error(`❌ Error during status check ${attempts}:`, error)
        
        // If it's a network error, wait and retry
        if (Date.now() - startTime < maxWaitMs - 15000) {
          await new Promise(resolve => setTimeout(resolve, 15000))
          continue
        } else {
          throw error
        }
      }
    }

    throw new Error(`⏰ Timeout: Video ${videoId} was not ready after ${maxWaitMinutes} minutes. It may still be processing in the background.`)
  }

  /**
   * Get human-readable status description
   */
  getStatusDescription(statusInfo: VideoStatusInfo): string {
    if (statusInfo.ready) {
      return '✅ Ready for analysis'
    }

    if (statusInfo.indexingProgress) {
      const progress = statusInfo.indexingProgress
      if (!progress.hasMetadata && !progress.hasSystemMetadata && !progress.hasHls) {
        return '🔄 Starting indexing process...'
      } else if (progress.hasMetadata && !progress.hasSystemMetadata) {
        return '🔄 Processing video metadata...'
      } else if (progress.hasSystemMetadata && !progress.hasHls) {
        return '🔄 Generating video streams...'
      } else {
        return '🔄 Finalizing indexing...'
      }
    }

    switch (statusInfo.status) {
      case 'processing':
        return '🔄 Indexing in progress...'
      case 'pending':
        return '⏳ Queued for processing...'
      case 'validating':
        return '🔍 Validating video file...'
      case 'error':
        return '❌ Indexing failed'
      default:
        return `🔄 Status: ${statusInfo.status}`
    }
  }
}

// Convenience function to create a status checker
export function createVideoStatusChecker(): VideoStatusChecker | null {
  try {
    return new VideoStatusChecker()
  } catch (error) {
    console.warn('Could not create video status checker:', error)
    return null
  }
} 