#!/usr/bin/env node

/**
 * Script to check the status of a specific video in TwelveLabs
 * Usage: node scripts/check-video.js <video_id>
 */

const axios = require('axios')
const path = require('path')
require('dotenv').config({ path: ['.env.local', '.env'] })

const TWELVELABS_API_KEY = process.env.TWELVELABS_API_KEY
const TWELVELABS_INDEX_ID = process.env.TWELVELABS_INDEX_ID
const TWELVELABS_API_URL = process.env.TWELVELABS_API_URL || 'https://api.twelvelabs.io/v1.3'

async function checkVideoStatus(videoId) {
  if (!TWELVELABS_API_KEY || !TWELVELABS_INDEX_ID) {
    console.error('❌ Error: TWELVELABS_API_KEY and TWELVELABS_INDEX_ID must be set in environment variables')
    process.exit(1)
  }

  try {
    console.log(`🔍 Checking status for video ID: ${videoId}`)
    console.log(`📡 API URL: ${TWELVELABS_API_URL}`)
    console.log(`📂 Index ID: ${TWELVELABS_INDEX_ID}`)
    console.log('─'.repeat(50))

    const response = await axios.get(
      `${TWELVELABS_API_URL}/indexes/${TWELVELABS_INDEX_ID}/videos/${videoId}`,
      {
        headers: {
          'x-api-key': TWELVELABS_API_KEY
        }
      }
    )

    const videoData = response.data
    console.log('✅ Video found in index!')
    console.log('📊 Video Details:')
    console.log(`   • Video ID: ${videoData._id || videoId}`)
    console.log(`   • Filename: ${videoData.metadata?.filename || 'N/A'}`)
    console.log(`   • Duration: ${videoData.metadata?.duration || 'N/A'}s`)
    console.log(`   • Size: ${videoData.metadata?.size ? (videoData.metadata.size / 1024 / 1024).toFixed(2) + 'MB' : 'N/A'}`)
    console.log(`   • Resolution: ${videoData.metadata?.width && videoData.metadata?.height ? `${videoData.metadata.width}x${videoData.metadata.height}` : 'N/A'}`)
    
    console.log('\n🔄 Indexing Status:')
    
    // Check HLS status
    if (videoData.hls) {
      console.log(`   • HLS Status: ${videoData.hls.status || 'N/A'}`)
      if (videoData.hls.status === 'COMPLETE') {
        console.log('   ✅ HLS processing complete')
      } else {
        console.log('   ⏳ HLS processing in progress')
      }
    } else {
      console.log('   • HLS Status: Not available')
    }

    // Check system metadata
    if (videoData.system_metadata && Object.keys(videoData.system_metadata).length > 0) {
      console.log('   ✅ System metadata available')
    } else {
      console.log('   ⏳ System metadata not yet available')
    }

    // Check regular metadata
    if (videoData.metadata && Object.keys(videoData.metadata).length > 0) {
      console.log('   ✅ Video metadata available')
    } else {
      console.log('   ⏳ Video metadata not yet available')
    }

    // Determine if ready for analysis
    const hasHlsComplete = videoData.hls && videoData.hls.status === 'COMPLETE'
    const hasSystemMetadata = videoData.system_metadata && Object.keys(videoData.system_metadata).length > 0
    const hasMetadata = videoData.metadata && Object.keys(videoData.metadata).length > 0
    const isReady = hasHlsComplete || hasSystemMetadata || hasMetadata

    console.log('\n🎯 Analysis Readiness:')
    if (isReady) {
      console.log('   ✅ READY FOR ANALYSIS')
      console.log('   This video can now be analyzed using the TwelveLabs analyze endpoint.')
    } else {
      console.log('   ⏳ NOT READY - Still indexing')
      console.log('   Please wait for the indexing process to complete before attempting analysis.')
    }

    console.log('\n📋 Raw Response (first 500 chars):')
    console.log(JSON.stringify(videoData, null, 2).substring(0, 500) + '...')

  } catch (error) {
    console.error('❌ Error checking video status:', error.message)
    
    if (error.response) {
      console.error(`   Status: ${error.response.status}`)
      console.error(`   Data: ${JSON.stringify(error.response.data, null, 2)}`)
      
      if (error.response.status === 404) {
        console.log('\n💡 This could mean:')
        console.log('   • The video ID is incorrect')
        console.log('   • The video is still being uploaded/processed')
        console.log('   • The video was uploaded to a different index')
      }
    }
    
    process.exit(1)
  }
}

// Get video ID from command line arguments
const videoId = process.argv[2]

if (!videoId) {
  console.error('❌ Error: Please provide a video ID')
  console.log('Usage: node scripts/check-video.js <video_id>')
  console.log('Example: node scripts/check-video.js 6896ade799db63c16909583b')
  process.exit(1)
}

checkVideoStatus(videoId) 