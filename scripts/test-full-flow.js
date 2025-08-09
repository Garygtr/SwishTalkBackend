#!/usr/bin/env node

/**
 * Test script to verify the complete video analysis flow
 * This simulates what the frontend does
 */

const fs = require('fs')
const path = require('path')
const FormData = require('form-data')
const axios = require('axios')

const API_BASE = 'http://localhost:3000'

async function testVideoAnalysisFlow() {
  console.log('🧪 Testing complete video analysis flow...')
  console.log('=' * 50)

  // Create a small test video file (we'll just create a dummy file for testing)
  const testVideoPath = './test-dummy.mp4'
  
  // Create a small dummy file to simulate video upload
  const dummyContent = Buffer.alloc(1024, 0) // 1KB dummy file
  fs.writeFileSync(testVideoPath, dummyContent)
  
  console.log(`📁 Created test file: ${testVideoPath}`)

  try {
    // Test 1: Upload and analyze
    console.log('\n📤 Step 1: Testing video upload and analysis...')
    
    const formData = new FormData()
    formData.append('video', fs.createReadStream(testVideoPath), {
      filename: 'test-video.mp4',
      contentType: 'video/mp4'
    })

    console.log('🚀 Sending request to /api/analyze-video...')
    const startTime = Date.now()
    
    try {
      const response = await axios.post(`${API_BASE}/api/analyze-video`, formData, {
        headers: {
          ...formData.getHeaders()
        },
        timeout: 25 * 60 * 1000, // 25 minutes timeout
        maxRedirects: 0
      })

      const endTime = Date.now()
      const duration = ((endTime - startTime) / 1000).toFixed(2)

      console.log(`✅ Analysis completed in ${duration} seconds`)
      console.log('📊 Response:', JSON.stringify(response.data, null, 2))

    } catch (error) {
      console.error('❌ Analysis failed:', error.message)
      
      if (error.response) {
        console.error(`Status: ${error.response.status}`)
        console.error(`Data:`, error.response.data)
      }
      
      if (error.code === 'ECONNREFUSED') {
        console.error('💡 Make sure the development server is running: npm run dev')
      }
    }

  } finally {
    // Clean up test file
    if (fs.existsSync(testVideoPath)) {
      fs.unlinkSync(testVideoPath)
      console.log(`🗑️ Cleaned up test file: ${testVideoPath}`)
    }
  }
}

// Run the test
testVideoAnalysisFlow().catch(console.error) 