import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import VideoUpload from "@/components/video-upload"
import { Video, Brain, Zap } from "lucide-react"

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <main className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-6xl">
            Video Understanding API
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-400">
            AI-powered video analysis using TwelveLabs API for semantic content understanding
          </p>
        </div>

        {/* Video Upload Section */}
        <div className="mb-16">
          <VideoUpload />
        </div>

        {/* Features Grid */}
        <div className="grid gap-6 md:grid-cols-3 max-w-6xl mx-auto mb-16">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Video className="h-5 w-5 text-blue-600" />
                Video Processing
              </CardTitle>
              <CardDescription>
                Upload MP4 and MOV files up to 200MB
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Secure file upload with drag-and-drop support. Files are processed temporarily and automatically cleaned up.
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-600" />
                TwelveLabs AI
              </CardTitle>
              <CardDescription>
                Advanced semantic video understanding
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Powered by TwelveLabs API for deep video content analysis, scene detection, and semantic descriptions.
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-yellow-600" />
                Real-time Results
              </CardTitle>
              <CardDescription>
                Fast processing with live progress tracking
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Get detailed analysis results in seconds with comprehensive metadata and semantic descriptions.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* API Information */}
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle>API Endpoint</CardTitle>
            <CardDescription>
              Use the following endpoint to integrate video analysis into your applications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-slate-900 dark:bg-slate-800 rounded-lg p-4 font-mono text-sm">
              <div className="text-green-400">POST</div>
              <div className="text-white">/api/analyze-video</div>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="font-semibold mb-2">Request Format</h4>
                <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-1">
                  <li>• Content-Type: multipart/form-data</li>
                  <li>• Field name: "video"</li>
                  <li>• File types: MP4, MOV</li>
                  <li>• Max size: 200MB</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Response Format</h4>
                <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-1">
                  <li>• JSON response</li>
                  <li>• analysis.description</li>
                  <li>• analysis.fileName</li>
                  <li>• analysis.fileSize</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
