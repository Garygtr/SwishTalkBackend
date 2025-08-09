# Video Understanding API with TwelveLabs

A Next.js application that provides AI-powered video analysis using the TwelveLabs API. Upload video files and get semantic descriptions of the content.

## 🚀 Features

- **Video Upload**: Drag & drop or browse to upload MP4/MOV files (up to 200MB)
- **AI Analysis**: Powered by TwelveLabs API for semantic video understanding
- **Real-time Progress**: Live upload and processing progress tracking
- **Modern UI**: Built with Next.js, TypeScript, Tailwind CSS, and shadcn/ui
- **Mock Mode**: Demo functionality without API credentials

## 🛠️ Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Video Analysis**: TwelveLabs API
- **File Upload**: FormData with validation

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd swishtalk_backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables** (optional for demo)
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` with your TwelveLabs credentials:
   ```env
   TWELVELABS_API_KEY=your_api_key_here
   TWELVELABS_INDEX_ID=your_index_id_here
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🎯 Usage

### Web Interface

1. **Upload a Video**: 
   - Drag and drop an MP4 or MOV file onto the upload area
   - Or click to browse and select a file
   - Files must be under 200MB

2. **Analyze**: 
   - Click "Analyze Video" to start processing
   - Watch the progress bar for real-time updates
   - Results will appear below when complete

### API Endpoint

**POST** `/api/analyze-video`

**Request:**
- Content-Type: `multipart/form-data`
- Field name: `video`
- Supported formats: MP4, MOV
- Max file size: 200MB

**Response:**
```json
{
  "success": true,
  "analysis": {
    "id": "analysis_1234567890",
    "description": "Detailed semantic description of the video content...",
    "fileName": "sample-video.mp4",
    "fileSize": 15728640,
    "processingTime": "2.1s",
    "usingRealAPI": false
  }
}
```

**Example using curl:**
```bash
curl -X POST http://localhost:3000/api/analyze-video \
  -F "video=@path/to/your/video.mp4"
```

## 🔧 Configuration

### TwelveLabs API Setup

1. **Get API Credentials**:
   - Sign up at [TwelveLabs](https://playground.twelvelabs.io/)
   - Create an index for your videos
   - Get your API key and index ID

2. **Configure Environment Variables**:
   ```env
   TWELVELABS_API_KEY=your_actual_api_key
   TWELVELABS_INDEX_ID=your_actual_index_id
   TWELVELABS_API_URL=https://api.twelvelabs.io/v1.2  # Optional
   ```

3. **Demo Mode**:
   - Without API credentials, the app runs in demo mode
   - Uses mock analysis with realistic sample descriptions
   - Perfect for testing the interface and integration

## 🏗️ Project Structure

```
├── app/
│   ├── api/analyze-video/route.ts    # API endpoint for video analysis
│   ├── globals.css                   # Global styles
│   ├── layout.tsx                    # Root layout
│   └── page.tsx                      # Main page
├── components/
│   ├── ui/                          # shadcn/ui components
│   └── video-upload.tsx             # Video upload component
├── lib/
│   ├── utils.ts                     # Utility functions
│   └── twelvelabs.ts                # TwelveLabs API client
├── tmp/                             # Temporary upload directory
└── public/                          # Static assets
```

## 🔄 Development

### Adding New Features

1. **New UI Components**:
   ```bash
   npx shadcn@latest add [component-name]
   ```

2. **API Modifications**:
   - Edit `app/api/analyze-video/route.ts`
   - Update TypeScript interfaces as needed

3. **TwelveLabs Integration**:
   - Modify `lib/twelvelabs.ts` for API changes
   - Update mock responses for development

### Common Commands

```bash
# Development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## 📝 API Documentation

### Supported Video Formats
- **MP4** (video/mp4)
- **MOV** (video/quicktime)

### File Size Limits
- Maximum: 200MB per file
- Recommended: Under 100MB for faster processing

### Processing Time
- Small files (< 50MB): 1-3 seconds
- Medium files (50-100MB): 3-10 seconds  
- Large files (100-200MB): 10-30 seconds

### Error Handling
- Invalid file type → 400 Bad Request
- File too large → 400 Bad Request
- Processing failure → 500 Internal Server Error

## 🚦 Status Codes

| Code | Description |
|------|-------------|
| 200  | Success |
| 400  | Bad Request (invalid file/size) |
| 500  | Server Error (processing failed) |

## 🔒 Security

- Files are temporarily stored and automatically cleaned up
- File type validation prevents non-video uploads
- File size limits prevent abuse
- No permanent storage of uploaded content

## 📄 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For issues or questions:
- Create an issue in the repository
- Check TwelveLabs documentation for API-related questions
- Review the code examples in this README
