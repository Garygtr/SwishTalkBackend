"use client"

import { useState, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Upload, Video, FileX, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'

interface AnalysisResult {
  id: string
  description: string
  fileName: string
  fileSize: number
  processingTime: string
  usingRealAPI?: boolean
}

interface UploadState {
  file: File | null
  uploading: boolean
  progress: number
  result: AnalysisResult | null
  error: string | null
}

export default function VideoUpload() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadState, setUploadState] = useState<UploadState>({
    file: null,
    uploading: false,
    progress: 0,
    result: null,
    error: null
  })
  const [useSmartAPI, setUseSmartAPI] = useState(true) // New state for API selection

  const resetState = () => {
    setUploadState({
      file: null,
      uploading: false,
      progress: 0,
      result: null,
      error: null
    })
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleFileSelect = useCallback((file: File) => {
    // Validate file type
    const allowedTypes = ['video/mp4', 'video/quicktime', 'video/mov']
    if (!allowedTypes.includes(file.type)) {
      setUploadState(prev => ({
        ...prev,
        error: 'Invalid file type. Please select an MP4 or MOV file.',
        file: null
      }))
      return
    }

    // Validate file size (200MB limit)
    const maxSize = 200 * 1024 * 1024
    if (file.size > maxSize) {
      setUploadState(prev => ({
        ...prev,
        error: 'File size too large. Please select a file smaller than 200MB.',
        file: null
      }))
      return
    }

    setUploadState(prev => ({
      ...prev,
      file,
      error: null,
      result: null
    }))
  }, [])

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }, [handleFileSelect])

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleBrowseClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const uploadAndAnalyze = async () => {
    if (!uploadState.file) {
      console.log('No file selected for analysis')
      return
    }

    const apiEndpoint = useSmartAPI ? '/api/analyze-video-smart' : '/api/analyze-video'
    console.log(`Starting analysis for file: ${uploadState.file.name} using ${useSmartAPI ? 'Smart' : 'Standard'} API`)
    
    setUploadState(prev => ({ ...prev, uploading: true, progress: 0, error: null }))

    try {
      const formData = new FormData()
      formData.append('video', uploadState.file)

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setUploadState(prev => ({
          ...prev,
          progress: Math.min(prev.progress + Math.random() * 15, 90)
        }))
      }, 300)

      console.log(`Sending request to ${apiEndpoint}...`)
      
      // Create AbortController for timeout control
      const controller = new AbortController()
      const timeoutDuration = useSmartAPI ? 15 * 60 * 1000 : 20 * 60 * 1000 // Smart API: 15min, Standard: 20min
      const timeoutId = setTimeout(() => controller.abort(), timeoutDuration)
      
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      clearInterval(progressInterval)
      setUploadState(prev => ({ ...prev, progress: 100 }))

      if (!response.ok) {
        const errorData = await response.json()
        console.error('API Error Response:', errorData)
        throw new Error(errorData.error || 'Upload failed')
      }

      const data = await response.json()
      console.log('Analysis completed:', data)
      
      // Handle both API response formats
      const analysisResult = data.analysis || data
      
      setUploadState(prev => ({
        ...prev,
        uploading: false,
        result: {
          id: analysisResult.id,
          description: analysisResult.description,
          fileName: analysisResult.fileName || uploadState.file?.name || 'unknown',
          fileSize: analysisResult.fileSize || uploadState.file?.size || 0,
          processingTime: analysisResult.processingTime || '0s',
          usingRealAPI: analysisResult.usingRealAPI ?? true
        },
        progress: 100
      }))

    } catch (error) {
      console.error('Analysis error:', error)
      
      let errorMessage = 'Upload failed'
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          const timeoutMinutes = useSmartAPI ? 15 : 20
          errorMessage = `Analysis timed out after ${timeoutMinutes} minutes. The video may still be processing in the background. Please try again later.`
        } else {
          errorMessage = error.message
        }
      }
      
      setUploadState(prev => ({
        ...prev,
        uploading: false,
        error: errorMessage,
        progress: 0
      }))
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Upload Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="h-5 w-5" />
            Video Analysis Upload
          </CardTitle>
          <CardDescription>
            Upload an MP4 or MOV video file to get AI-powered semantic analysis using TwelveLabs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* API Selection Toggle */}
          <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <div className="flex items-center space-x-2">
              <Label htmlFor="smart-api" className="text-sm font-medium">
                Use Smart Analysis
              </Label>
              <span className="text-xs text-gray-500">
                (Optimized for faster processing)
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <input
                id="smart-api"
                type="checkbox"
                checked={useSmartAPI}
                onChange={(e) => setUseSmartAPI(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span className="text-xs text-blue-600 dark:text-blue-400">
                {useSmartAPI ? 'Smart API' : 'Standard API'}
              </span>
            </div>
          </div>

          {/* Drop Zone */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors relative ${
              uploadState.file
                ? 'border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-950'
                : 'border-gray-300 hover:border-gray-400 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-900'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={uploadState.file ? undefined : handleBrowseClick}
            style={{ cursor: uploadState.file ? 'default' : 'pointer' }}
          >
            {uploadState.file ? (
              <div className="space-y-2">
                <CheckCircle className="h-12 w-12 text-green-600 mx-auto" />
                <div className="text-sm font-medium">{uploadState.file.name}</div>
                <div className="text-xs text-gray-500">
                  {formatFileSize(uploadState.file.size)}
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={(e) => {
                    e.stopPropagation()
                    handleBrowseClick()
                  }}
                  className="mt-2"
                >
                  Choose Different File
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <Upload className="h-12 w-12 text-gray-400 mx-auto" />
                <div>
                  <div className="text-lg font-medium">Drop your video here</div>
                  <div className="text-sm text-gray-500">or click to browse</div>
                </div>
                <div className="text-xs text-gray-400">
                  Supports MP4, MOV files up to 200MB
                </div>
              </div>
            )}
          </div>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/mov"
            onChange={handleFileInput}
            className="hidden"
          />

          {/* Error Alert */}
          {uploadState.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{uploadState.error}</AlertDescription>
            </Alert>
          )}

          {/* Progress */}
          {uploadState.uploading && (
            <div className="space-y-2">
              <Label>
                Processing video with {useSmartAPI ? 'Smart API' : 'Standard API'}... 
                (This may take {useSmartAPI ? '5-10' : '5-15'} minutes)
              </Label>
              <Progress value={uploadState.progress} className="w-full" />
              <div className="text-sm text-gray-500 text-center">
                {uploadState.progress < 30 ? 'Uploading video to TwelveLabs...' : 
                 uploadState.progress < 60 ? 'Video uploaded, waiting for indexing to complete...' :
                 uploadState.progress < 90 ? `${useSmartAPI ? 'Smart indexing' : 'Indexing video content'} for AI analysis (this takes time)...` : 
                 'Running TwelveLabs AI analysis...'}
              </div>
              <div className="text-xs text-gray-400 text-center">
                💡 {useSmartAPI 
                  ? 'Smart API optimizes waiting times and provides better error handling' 
                  : 'Standard API may take longer but is more stable for large files'}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={uploadAndAnalyze}
              disabled={!uploadState.file || uploadState.uploading}
              className="flex-1"
            >
              {uploadState.uploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                'Analyze Video'
              )}
            </Button>
            {(uploadState.file || uploadState.result || uploadState.error) && (
              <Button variant="outline" onClick={resetState}>
                Reset
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results Card */}
      {uploadState.result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Analysis Complete
              {uploadState.result.usingRealAPI && (
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                  Real TwelveLabs AI
                </span>
              )}
            </CardTitle>
            <CardDescription>
              {uploadState.result.usingRealAPI ? 'TwelveLabs AI' : 'Demo'} analysis results for {uploadState.result.fileName}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* File Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
              <div>
                <Label className="text-xs text-gray-500">File Name</Label>
                <div className="text-sm font-medium">{uploadState.result.fileName}</div>
              </div>
              <div>
                <Label className="text-xs text-gray-500">File Size</Label>
                <div className="text-sm font-medium">{formatFileSize(uploadState.result.fileSize)}</div>
              </div>
              <div>
                <Label className="text-xs text-gray-500">Processing Time</Label>
                <div className="text-sm font-medium">{uploadState.result.processingTime}</div>
              </div>
              <div>
                <Label className="text-xs text-gray-500">Analysis ID</Label>
                <div className="text-sm font-medium font-mono">{uploadState.result.id}</div>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label>Semantic Description</Label>
              <Textarea
                value={uploadState.result.description}
                readOnly
                className="min-h-[150px] resize-none"
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
} 