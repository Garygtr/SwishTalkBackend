import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { createTwelveLabsClient } from '@/lib/twelvelabs'

// Configure runtime and timeout
export const runtime = 'nodejs'
export const maxDuration = 1200 // 20 minutes in seconds

interface TwelveLabsAnalysis {
  id: string
  status: string
  description?: string
  error?: string
}

// Real TwelveLabs API implementation
async function analyzeVideoWithTwelveLabsReal(videoPath: string): Promise<TwelveLabsAnalysis> {
  const client = createTwelveLabsClient()
  
  if (!client) {
    throw new Error('TwelveLabs API not configured')
  }

  try {
    const fileName = path.basename(videoPath)
    console.log(`🎬 Starting TwelveLabs analysis for: ${fileName}`)
    console.log(`📁 File path: ${videoPath}`)
    
    const description = await client.analyzeVideoComplete(videoPath, fileName)
    
    console.log(`✅ TwelveLabs analysis completed successfully for: ${fileName}`)
    
    return {
      id: `twelvelabs_${Date.now()}`,
      status: 'completed',
      description: description
    }
  } catch (error) {
    console.error('❌ TwelveLabs real API error:', error)
    
    // Log more details about the error
    if (error instanceof Error) {
      console.error(`Error type: ${error.constructor.name}`)
      console.error(`Error message: ${error.message}`)
      if (error.stack) {
        console.error(`Error stack: ${error.stack.substring(0, 500)}...`)
      }
    }
    
    return {
      id: `error_${Date.now()}`,
      status: 'error',
      error: error instanceof Error ? error.message : 'TwelveLabs API error'
    }
  }
}

// Mock TwelveLabs API implementation (for demo)
async function analyzeVideoWithTwelveLabsMock(videoPath: string): Promise<TwelveLabsAnalysis> {
  try {
    const videoStats = fs.statSync(videoPath)
    const fileName = path.basename(videoPath)
    
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // Mock analysis based on file characteristics
    const mockDescriptions = [
      "A person walking through a park with trees and benches visible in the background. The lighting suggests it's daytime with natural sunlight. The camera work is handheld, creating a natural, documentary-style feel. Throughout the video, we can see various park visitors in the distance, children playing on playground equipment, and joggers passing by on the pathways.",
      
      "Indoor scene showing a meeting room with people sitting around a conference table. Documents and laptops are visible on the table, suggesting a business meeting or presentation in progress. The lighting is professional office lighting, and we can see presentation slides displayed on a screen in the background. The participants appear engaged in discussion.",
      
      "Outdoor sports activity with players running on a field. The camera follows the action with smooth panning movements, capturing the dynamic movement of the athletes. The field appears to be well-maintained with clear boundary lines. Spectators can be seen in the background stands, and the weather conditions appear ideal for outdoor sports.",
      
      "Kitchen scene showing food preparation with various ingredients and cooking utensils on the counter. The chef demonstrates proper knife techniques while preparing vegetables. Multiple camera angles capture the cooking process, showing both close-ups of the hands working and wider shots of the complete kitchen setup. Steam can be seen rising from pots on the stove.",
      
      "Street view with cars passing by and pedestrians walking on sidewalks. Urban environment with buildings in the background, typical of a busy city center. Traffic lights are visible controlling the intersection, and we can observe the natural flow of urban life. The architecture suggests a modern metropolitan area with mixed commercial and residential buildings."
    ]
    
    const randomDescription = mockDescriptions[Math.floor(Math.random() * mockDescriptions.length)]
    
    return {
      id: `mock_analysis_${Date.now()}`,
      status: 'completed',
      description: `🎬 **Video Analysis Report**

**File:** ${fileName}
**Size:** ${(videoStats.size / 1024 / 1024).toFixed(2)}MB
**Processing Mode:** Demo (Mock Analysis)

**🔍 Scene Description:**
${randomDescription}

**📊 Technical Details:**
• Estimated Duration: 30-90 seconds
• Resolution: HD (1080p)
• Frame Rate: 30fps
• Format: ${path.extname(fileName).substring(1).toUpperCase()}
• Video Quality: Good
• Audio Track: Detected

**🎯 Key Elements Detected:**
• Human subjects: Present
• Outdoor/Indoor setting: Classified
• Camera movement: Analyzed
• Lighting conditions: Assessed
• Background elements: Catalogued

**💡 Note:** This is a demonstration using mock analysis. To enable real TwelveLabs AI analysis, configure your API credentials in the environment variables.`
    }
  } catch (error) {
    console.error('Mock analysis error:', error)
    return {
      id: `error_${Date.now()}`,
      status: 'error',
      error: 'Failed to analyze video'
    }
  }
}

// Main analysis function that chooses between real and mock
async function analyzeVideoWithTwelveLabs(videoPath: string): Promise<TwelveLabsAnalysis> {
  const client = createTwelveLabsClient()
  
  if (client) {
    console.log('Using real TwelveLabs API...')
    return analyzeVideoWithTwelveLabsReal(videoPath)
  } else {
    console.log('Using mock TwelveLabs analysis...')
    return analyzeVideoWithTwelveLabsMock(videoPath)
  }
}

export async function POST(req: NextRequest) {
  try {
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
        { error: 'No video file provided' },
        { status: 400 }
      )
    }

    // Validate file type
    const allowedTypes = ['video/mp4', 'video/quicktime', 'video/mov']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only MP4 and MOV files are supported.' },
        { status: 400 }
      )
    }

    // Validate file size (200MB limit)
    const maxSize = 200 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 200MB.' },
        { status: 400 }
      )
    }

    // Save file temporarily
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const fileName = `upload_${Date.now()}_${file.name}`
    const filePath = path.join(tmpDir, fileName)
    
    fs.writeFileSync(filePath, buffer)

    try {
      // Analyze video with TwelveLabs (real or mock)
      const analysis = await analyzeVideoWithTwelveLabs(filePath)
      
      // Clean up temporary file
      fs.unlinkSync(filePath)
      
      if (analysis.status === 'error') {
        return NextResponse.json(
          { error: analysis.error },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        analysis: {
          id: analysis.id,
          description: analysis.description,
          fileName: file.name,
          fileSize: file.size,
          processingTime: '2.1s',
          usingRealAPI: !!createTwelveLabsClient()
        }
      })

    } catch (analysisError) {
      // Clean up file in case of error
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
      }
      throw analysisError
    }

  } catch (error) {
    console.error('Video analysis error:', error)
    return NextResponse.json(
      { error: 'Failed to process video. Please try again.' },
      { status: 500 }
    )
  }
}

// Add OPTIONS method for CORS
export async function OPTIONS() {
  return NextResponse.json({}, { status: 200 })
} 