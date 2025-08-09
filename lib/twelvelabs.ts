import axios from 'axios'
import fs from 'fs'
import FormData from 'form-data'

interface TwelveLabsConfig {
  apiKey: string
  indexId: string
  apiUrl?: string
}

interface TaskResponse {
  _id: string
  status: string
  video_id?: string
  metadata?: {
    filename: string
    duration: number
    width: number
    height: number
    size: number
  }
}

interface AnalyzeResponse {
  _id: string
  status: string
  data?: string
}

export class TwelveLabsClient {
  private config: TwelveLabsConfig
  private baseUrl: string

  constructor(config: TwelveLabsConfig) {
    this.config = config
    this.baseUrl = config.apiUrl || 'https://api.twelvelabs.io/v1.3'
  }

  private getHeaders() {
    return {
      'x-api-key': this.config.apiKey
    }
  }

  /**
   * Upload a video file to TwelveLabs using task endpoint
   */
  async uploadVideo(filePath: string, fileName: string): Promise<TaskResponse> {
    try {
      const formData = new FormData()
      formData.append('video_file', fs.createReadStream(filePath))
      formData.append('index_id', this.config.indexId)

      console.log('Uploading to URL:', `${this.baseUrl}/tasks`)
      console.log('Index ID:', this.config.indexId)

      const response = await axios.post(
        `${this.baseUrl}/tasks`,
        formData,
        {
          headers: {
            ...this.getHeaders(),
            ...formData.getHeaders()
          },
          timeout: 300000 // 5 minutes timeout
        }
      )

      console.log('Upload response:', response.data)
      return response.data
    } catch (error) {
      console.error('TwelveLabs upload error:', error)
      
      // Log more details about the error
      if (axios.isAxiosError(error)) {
        console.error('Response status:', error.response?.status)
        console.error('Response data:', error.response?.data)
        console.error('Request URL:', error.config?.url)
        console.error('Request headers:', error.config?.headers)
      }
      
      throw new Error(`Failed to upload video: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get task status
   */
  async getTaskStatus(taskId: string): Promise<TaskResponse> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/tasks/${taskId}`,
        { headers: this.getHeaders() }
      )
      console.log('Task status response:', response.data)
      return response.data
    } catch (error) {
      console.error('TwelveLabs status check error:', error)
      throw new Error(`Failed to check task status: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Analyze video using the /analyze endpoint
   */
  async analyzeVideo(videoId: string, prompt: string = "Provide a comprehensive analysis of this video including visual content, actions, and any dialogue or text present."): Promise<AnalyzeResponse> {
    try {
      console.log('Starting analysis for video ID:', videoId)
      
      const response = await axios.post(
        `${this.baseUrl}/analyze`,
        {
          video_id: videoId,
          type: "text",
          prompt: prompt
        },
        { 
          headers: {
            ...this.getHeaders(),
            'Content-Type': 'application/json'
          }
        }
      )
      
      console.log('Analyze response:', response.data)
      return response.data
    } catch (error) {
      console.error('TwelveLabs analyze error:', error)
      
      if (axios.isAxiosError(error)) {
        console.error('Analyze error status:', error.response?.status)
        console.error('Analyze error data:', error.response?.data)
        
        // Handle video_not_ready error specifically
        if (error.response?.data?.code === 'video_not_ready') {
          throw new Error(`Video indexing not complete: ${error.response.data.message}`)
        }
      }
      
      throw new Error(`Failed to analyze video: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get analysis results
   */
  async getAnalysisResult(analysisId: string): Promise<AnalyzeResponse> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/analyze/${analysisId}`,
        { headers: this.getHeaders() }
      )
      console.log('Analysis result:', response.data)
      return response.data
    } catch (error) {
      console.error('TwelveLabs analysis result error:', error)
      throw new Error(`Failed to get analysis result: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Check if video is ready for analysis by checking indexing status
   */
  async checkVideoStatus(videoId: string): Promise<{ ready: boolean; status?: string; details?: any }> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/indexes/${this.config.indexId}/videos/${videoId}`,
        { headers: this.getHeaders() }
      )
      
      console.log('Video status response:', response.data)
      
      // More comprehensive status checking
      const videoData = response.data
      
      // Check multiple indicators of readiness
      const hasHlsComplete = videoData.hls && videoData.hls.status === 'COMPLETE'
      const hasSystemMetadata = videoData.system_metadata && Object.keys(videoData.system_metadata).length > 0
      const hasMetadata = videoData.metadata && Object.keys(videoData.metadata).length > 0
      
      // Video is ready if it has HLS complete status or has processed metadata
      if (hasHlsComplete || hasSystemMetadata || hasMetadata) {
        console.log('Video is ready for analysis')
        return {
          ready: true,
          status: 'ready',
          details: {
            hasHls: hasHlsComplete,
            hasSystemMetadata: hasSystemMetadata,
            hasMetadata: hasMetadata,
            videoData: videoData
          }
        }
      }
      
      // If we have a response but no clear status, assume it's still processing
      return {
        ready: false,
        status: 'processing',
        details: videoData
      }
    } catch (error) {
      console.error('Video status check error:', error)
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        // Video might still be processing, return not ready
        return { ready: false, status: 'processing' }
      }
      throw new Error(`Failed to check video status: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Wait for video indexing to complete with improved retry logic
   */
  async waitForVideoIndexing(videoId: string, maxWaitMinutes: number = 15): Promise<void> {
    console.log(`Waiting for video indexing to complete for video ID: ${videoId}`)
    
    const maxAttempts = maxWaitMinutes * 4 // Check every 15 seconds
    let attempts = 0
    
    while (attempts < maxAttempts) {
      try {
        const videoStatus = await this.checkVideoStatus(videoId)
        
        console.log(`Indexing status check ${attempts + 1}/${maxAttempts}: ${videoStatus.status} (ready: ${videoStatus.ready})`)
        
        if (videoStatus.ready) {
          console.log('Video indexing completed successfully!')
          console.log('Status details:', videoStatus.details)
          return
        }
        
        // Progressive wait time: start with 10s, increase to 20s after 5 attempts
        const waitTime = attempts < 5 ? 10000 : 20000
        console.log(`Waiting ${waitTime/1000}s before next check...`)
        await new Promise(resolve => setTimeout(resolve, waitTime))
        attempts++
        
      } catch (error) {
        console.error(`Error checking video status (attempt ${attempts + 1}):`, error)
        
        // If it's a network error, wait and retry
        if (attempts < maxAttempts - 1) {
          await new Promise(resolve => setTimeout(resolve, 15000))
          attempts++
          continue
        } else {
          throw error
        }
      }
    }
    
    throw new Error(`Video indexing timeout after ${maxWaitMinutes} minutes. The video may still be processing in the background. Please try again later.`)
  }

  /**
   * Analyze video with retry logic for video_not_ready errors
   */
  async analyzeVideoWithRetry(videoId: string, prompt?: string, maxRetries: number = 3): Promise<AnalyzeResponse> {
    let attempts = 0
    
    while (attempts < maxRetries) {
      try {
        return await this.analyzeVideo(videoId, prompt)
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        
        if (errorMessage.includes('Video indexing not complete') && attempts < maxRetries - 1) {
          console.log(`Video not ready, waiting before retry ${attempts + 1}/${maxRetries}...`)
          
          // Wait for additional indexing time
          await new Promise(resolve => setTimeout(resolve, 30000)) // Wait 30 seconds
          
          // Re-check video status
          try {
            await this.waitForVideoIndexing(videoId, 5) // Wait up to 5 more minutes
          } catch (waitError) {
            console.warn('Additional wait failed:', waitError)
          }
          
          attempts++
          continue
        }
        
        throw error
      }
    }
    
    throw new Error('Failed to analyze video after multiple retries')
  }

  /**
   * Complete video analysis workflow with enhanced error handling
   */
  async analyzeVideoComplete(filePath: string, fileName: string): Promise<string> {
    try {
      // Step 1: Upload video
      console.log('Uploading video to TwelveLabs...')
      const uploadTask = await this.uploadVideo(filePath, fileName)
      console.log('Upload task created:', uploadTask._id)
      
      // Check if upload response already contains video_id (direct upload success)
      if (uploadTask.video_id) {
        console.log('Video uploaded successfully! Video ID:', uploadTask.video_id)
        
        // Step 2: Wait for video indexing to complete
        await this.waitForVideoIndexing(uploadTask.video_id, 15) // Increased timeout to 15 minutes
        
        // Step 3: Analyze the video with retry logic
        const analysisTask = await this.analyzeVideoWithRetry(uploadTask.video_id)
        console.log('Analysis task created:', analysisTask._id)
        
        // Step 4: Wait for analysis to complete
        console.log('Waiting for analysis to complete...')
        let analysisStatus = analysisTask
        let attempts = 0
        const maxAnalysisAttempts = 60 // 3 minutes max wait time
        
        while ((analysisStatus.status === 'processing' || analysisStatus.status === 'pending') && attempts < maxAnalysisAttempts) {
          await new Promise(resolve => setTimeout(resolve, 3000)) // Wait 3 seconds
          analysisStatus = await this.getAnalysisResult(analysisTask._id)
          console.log(`Analysis status check ${attempts + 1}: ${analysisStatus.status}`)
          attempts++
        }

        if (analysisStatus.status !== 'ready') {
          throw new Error(`Analysis failed with status: ${analysisStatus.status}`)
        }

        if (!analysisStatus.data) {
          throw new Error('No analysis data received')
        }

        // Format the analysis results
        const analysisReport = `🎬 **TwelveLabs AI Video Analysis**

**📝 Analysis Results:**
${analysisStatus.data}

**⚙️ Processing Details:**
• Video ID: ${uploadTask.video_id}
• Analysis ID: ${analysisTask._id}
• File: ${fileName}
• Processing completed successfully`

        return analysisReport
      }
      
      // Step 2: Wait for upload to complete and get video_id (if status field exists)
      console.log('Waiting for upload to complete...')
      let taskStatus = uploadTask
      let attempts = 0
      const maxAttempts = 60 // 5 minutes max wait time
      
      // Only check status if the status field exists
      while (taskStatus.status && (taskStatus.status === 'processing' || taskStatus.status === 'pending' || taskStatus.status === 'validating') && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 5000)) // Wait 5 seconds
        taskStatus = await this.getTaskStatus(uploadTask._id)
        console.log(`Upload status check ${attempts + 1}: ${taskStatus.status}`)
        attempts++
      }

      // Check if we have a valid video_id
      if (!taskStatus.video_id) {
        throw new Error('No video_id received from upload task')
      }

      // If status exists and it's not ready, throw error
      if (taskStatus.status && taskStatus.status !== 'ready') {
        throw new Error(`Upload failed with status: ${taskStatus.status}`)
      }

      console.log('Video uploaded successfully! Video ID:', taskStatus.video_id)

      // Step 3: Wait for video indexing to complete
      await this.waitForVideoIndexing(taskStatus.video_id, 15) // Increased timeout to 15 minutes

      // Step 4: Analyze the video with retry logic
      const analysisTask = await this.analyzeVideoWithRetry(taskStatus.video_id)
      console.log('Analysis task created:', analysisTask._id)
      
      // Step 5: Wait for analysis to complete
      console.log('Waiting for analysis to complete...')
      let analysisStatus = analysisTask
      attempts = 0
      const maxAnalysisAttempts = 60 // 3 minutes max wait time
      
      while ((analysisStatus.status === 'processing' || analysisStatus.status === 'pending') && attempts < maxAnalysisAttempts) {
        await new Promise(resolve => setTimeout(resolve, 3000)) // Wait 3 seconds
        analysisStatus = await this.getAnalysisResult(analysisTask._id)
        console.log(`Analysis status check ${attempts + 1}: ${analysisStatus.status}`)
        attempts++
      }

      if (analysisStatus.status !== 'ready') {
        throw new Error(`Analysis failed with status: ${analysisStatus.status}`)
      }

      if (!analysisStatus.data) {
        throw new Error('No analysis data received')
      }

      // Format the analysis results
      const analysisReport = `🎬 **TwelveLabs AI Video Analysis**

**📝 Analysis Results:**
${analysisStatus.data}

**⚙️ Processing Details:**
• Video ID: ${taskStatus.video_id}
• Analysis ID: ${analysisTask._id}
• File: ${fileName}
• Processing completed successfully`

      return analysisReport

    } catch (error) {
      console.error('TwelveLabs analysis workflow error:', error)
      throw error
    }
  }
}

// Factory function to create client with environment variables
export function createTwelveLabsClient(): TwelveLabsClient | null {
  const apiKey = process.env.TWELVELABS_API_KEY
  const indexId = process.env.TWELVELABS_INDEX_ID
  
  if (!apiKey || !indexId) {
    console.warn('TwelveLabs API key or index ID not configured. Using mock analysis.')
    return null
  }

  return new TwelveLabsClient({
    apiKey,
    indexId,
    apiUrl: process.env.TWELVELABS_API_URL
  })
} 