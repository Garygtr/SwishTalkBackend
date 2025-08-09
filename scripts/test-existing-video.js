#!/usr/bin/env node

/**
 * Test script to analyze an existing video by ID
 * This bypasses the upload step and directly tests analysis
 */

const axios = require('axios')
require('dotenv').config({ path: ['.env.local', '.env'] })

const TWELVELABS_API_KEY = process.env.TWELVELABS_API_KEY
const TWELVELABS_INDEX_ID = process.env.TWELVELABS_INDEX_ID
const TWELVELABS_API_URL = process.env.TWELVELABS_API_URL || 'https://api.twelvelabs.io/v1.3'

const VIDEO_ID = '6896b437d7b27cc0cab143ba' // The video we know is ready

async function testDirectAnalysis() {
  console.log('🎯 Testing direct video analysis...')
  console.log(`📹 Video ID: ${VIDEO_ID}`)
  console.log('=' * 50)

  if (!TWELVELABS_API_KEY || !TWELVELABS_INDEX_ID) {
    console.error('❌ Error: TwelveLabs API credentials not configured')
    process.exit(1)
  }

  try {
    // Step 1: Check if video is ready
    console.log('\n🔍 Step 1: Checking video status...')
    
    const statusResponse = await axios.get(
      `${TWELVELABS_API_URL}/indexes/${TWELVELABS_INDEX_ID}/videos/${VIDEO_ID}`,
      {
        headers: { 'x-api-key': TWELVELABS_API_KEY }
      }
    )
    
    console.log('✅ Video found and accessible')
    console.log(`📊 Status: ${statusResponse.data.hls?.status || 'Unknown'}`)

    // Step 2: Start analysis
    console.log('\n🧠 Step 2: Starting AI analysis...')
    const startTime = Date.now()
    
    const analysisResponse = await axios.post(
      `${TWELVELABS_API_URL}/analyze`,
      {
        video_id: VIDEO_ID,
        type: "text",
        prompt: "Please provide a comprehensive summary of this video including the main content, visual elements, actions, and any dialogue or text present."
      },
      {
        headers: {
          'x-api-key': TWELVELABS_API_KEY,
          'Content-Type': 'application/json'
        },
        timeout: 5 * 60 * 1000 // 5 minutes for analysis
      }
    )

    const endTime = Date.now()
    const duration = ((endTime - startTime) / 1000).toFixed(2)

    console.log(`✅ Analysis completed in ${duration} seconds`)
    console.log('📝 Analysis result:')
    
    // Parse streaming response if needed
    const responseText = analysisResponse.data
    if (typeof responseText === 'string') {
      // Handle streaming response
      const lines = responseText.split('\n').filter(line => line.trim())
      let fullText = ''
      
      for (const line of lines) {
        try {
          const json = JSON.parse(line)
          if (json.event_type === 'text_generation' && json.text) {
            fullText += json.text
          }
        } catch (e) {
          // Skip invalid JSON lines
        }
      }
      
      console.log(fullText || responseText)
    } else {
      console.log(JSON.stringify(responseText, null, 2))
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message)
    
    if (error.response) {
      console.error(`Status: ${error.response.status}`)
      console.error(`Data:`, JSON.stringify(error.response.data, null, 2))
    }
    
    process.exit(1)
  }
}

// Run the test
testDirectAnalysis().catch(console.error) 