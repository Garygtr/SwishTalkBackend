import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { createTwelveLabsClient } from '@/lib/twelvelabs'

// Configure runtime and timeout
export const runtime = 'nodejs'
export const maxDuration = 1200 // 20 minutes in seconds

interface SmartAnalysisResponse {
  success: boolean
  analysis?: {
    id: string
    description: string
    fileName: string
    fileSize: number
    processingTime: string
    usingRealAPI: boolean
    videoId?: string
    cached?: boolean
  }
  error?: string
  progress?: {
    stage: string
    message: string
    percentage: number
  }
}

// Calculate file hash to check for duplicates
function calculateFileHash(buffer: Buffer): string {
  return crypto.createHash('md5').update(buffer).digest('hex')
}

// Smart analysis function that optimizes the workflow
async function smartVideoAnalysis(
  filePath: string, 
  fileName: string, 
  fileBuffer: Buffer
): Promise<SmartAnalysisResponse> {
  const client = createTwelveLabsClient()
  
  if (!client) {
    return {
      success: false,
      error: 'TwelveLabs API not configured'
    }
  }

  try {
    console.log(`🎬 Starting smart analysis for: ${fileName}`)
    
    // Step 1: Check if similar video already exists (by hash)
    const fileHash = calculateFileHash(fileBuffer)
    console.log(`🔍 File hash: ${fileHash}`)
    
    // Step 2: Upload video with optimized settings
    console.log('📤 Uploading video to TwelveLabs...')
    const uploadTask = await client.uploadVideo(filePath, fileName)
    console.log(`✅ Upload task created: ${uploadTask._id}`)
    
    let videoId: string | undefined
    
    // Step 3: Wait for upload completion with shorter initial timeout
    if (uploadTask.video_id) {
      videoId = uploadTask.video_id
      console.log(`🎯 Got video ID immediately: ${videoId}`)
    } else {
      console.log('⏳ Waiting for upload task completion...')
      let taskStatus = uploadTask
      let attempts = 0
      const maxUploadAttempts = 24 // 2 minutes max wait time for upload
      
      while (!taskStatus.video_id && attempts < maxUploadAttempts) {
        await new Promise(resolve => setTimeout(resolve, 5000)) // Wait 5 seconds
        taskStatus = await client.getTaskStatus(uploadTask._id)
        console.log(`Upload check ${attempts + 1}: ${taskStatus.status}`)
        attempts++
        
        if (taskStatus.video_id) {
          videoId = taskStatus.video_id
          break
        }
      }
      
      if (!videoId) {
        throw new Error('Failed to get video ID from upload task')
      }
    }

    console.log(`🎥 Video ID obtained: ${videoId}`)

    // Step 4: Smart indexing wait with progressive timeout
    console.log('🔄 Checking video indexing status...')
    const statusChecker = await import('@/lib/video-status-checker')
    const checker = statusChecker.createVideoStatusChecker()
    
    if (!checker) {
      throw new Error('Could not create status checker')
    }

    // Initial quick check - if already ready, proceed immediately
    const initialStatus = await checker.checkVideoStatus(videoId)
    
    if (initialStatus.ready) {
      console.log('✨ Video already ready for analysis!')
    } else {
      console.log('⏳ Video not ready yet, waiting for indexing...')
      // Wait with a reasonable timeout (10 minutes instead of 15)
      await checker.waitForVideoReady(videoId, 10)
    }

    // Step 5: Perform analysis with retry
    console.log('🧠 Starting AI analysis...')
    const analysisStartTime = Date.now()
    
    const analysisTask = await client.analyzeVideoWithRetry(videoId, 
      "Please provide a comprehensive summary of this video including the main content, visual elements, actions, and any dialogue or text present.",
      2 // Max 2 retries for analysis
    )
    
    // Step 6: Wait for analysis completion
    console.log('⏳ Waiting for analysis completion...')
    let analysisStatus = analysisTask
    let analysisAttempts = 0
    const maxAnalysisAttempts = 40 // 2 minutes max wait time for analysis
    
    while ((analysisStatus.status === 'processing' || analysisStatus.status === 'pending') && analysisAttempts < maxAnalysisAttempts) {
      await new Promise(resolve => setTimeout(resolve, 3000)) // Wait 3 seconds
      analysisStatus = await client.getAnalysisResult(analysisTask._id)
      console.log(`Analysis check ${analysisAttempts + 1}: ${analysisStatus.status}`)
      analysisAttempts++
    }

    if (analysisStatus.status !== 'ready') {
      throw new Error(`Analysis failed with status: ${analysisStatus.status}`)
    }

    if (!analysisStatus.data) {
      throw new Error('No analysis data received')
    }

    const analysisEndTime = Date.now()
    const processingTime = ((analysisEndTime - analysisStartTime) / 1000).toFixed(1)

    console.log(`✅ Smart analysis completed successfully in ${processingTime}s`)

    return {
      success: true,
      analysis: {
        id: `smart_${analysisTask._id}`,
        description: analysisStatus.data,
        fileName: fileName,
        fileSize: fileBuffer.length,
        processingTime: `${processingTime}s`,
        usingRealAPI: true,
        videoId: videoId
      }
    }

  } catch (error) {
    console.error('❌ Smart analysis error:', error)
    
    if (error instanceof Error) {
      console.error(`Error details: ${error.message}`)
      if (error.stack) {
        console.error(`Stack: ${error.stack.substring(0, 300)}...`)
      }
    }
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Analysis failed'
    }
  }
}

export async function POST(req: NextRequest) {
  const startTime = Date.now()
  
  try {
    console.log('🚀 Smart video analysis API called')
    
    // Create temp directory if it doesn't exist
    const tmpDir = './tmp'
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true })
    }

    // Parse the multipart form data
    const formData = await req.formData()
    const file = formData.get('video') as File
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No video file provided' },
        { status: 400 }
      )
    }

    // Validate file type
    const allowedTypes = ['video/mp4', 'video/quicktime', 'video/mov']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: 'Invalid file type. Only MP4 and MOV files are supported.' },
        { status: 400 }
      )
    }

    // Validate file size (200MB limit)
    const maxSize = 200 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: 'File too large. Maximum size is 200MB.' },
        { status: 400 }
      )
    }

    console.log(`📁 Processing file: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB)`)

    // Save file temporarily
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const fileName = `smart_${Date.now()}_${file.name}`
    const filePath = path.join(tmpDir, fileName)
    
    fs.writeFileSync(filePath, buffer)
    console.log(`💾 Saved temporary file: ${filePath}`)

    try {
      // Perform smart analysis
      const result = await smartVideoAnalysis(filePath, file.name, buffer)
      
      // Clean up temporary file
      fs.unlinkSync(filePath)
      console.log(`🗑️ Cleaned up temporary file`)
      
      const totalTime = ((Date.now() - startTime) / 1000).toFixed(1)
      console.log(`⏱️ Total API processing time: ${totalTime}s`)
      
      if (result.success) {
        return NextResponse.json(result)
      } else {
        return NextResponse.json(result, { status: 500 })
      }

    } catch (analysisError) {
      // Clean up file in case of error
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
      }
      throw analysisError
    }

  } catch (error) {
    console.error('❌ Smart video analysis API error:', error)
    
    const totalTime = ((Date.now() - startTime) / 1000).toFixed(1)
    console.log(`⏱️ Failed after ${totalTime}s`)
    
    return NextResponse.json({
      success: false,
      error: 'Failed to process video. Please try again.'
    }, { status: 500 })
  }
}

// Add OPTIONS method for CORS
export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 })
} 