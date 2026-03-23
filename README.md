# EPHYRA - Video Analysis Platform

Advanced video content analysis with AI-powered insights, built with Next.js 14, Supabase, and Google Gemini AI. 

## Features

- **Video Processing**: YouTube URL and file upload support with ffmpeg.wasm
- **AI Analysis**: Powered by Google Gemini 1.5 Flash for content analysis and Whisper for transcription
- **Real-time Progress**: WebSocket-based progress updates during analysis
- **Multi-format Export**: TXT, SRT, PDF, JSON, and ZIP exports
- **Mobile Optimized**: Responsive design with touch-friendly controls
- **Accessibility**: WCAG compliant with keyboard navigation and screen reader support
- **Privacy First**: Automatic 7-day deletion, PII detection and redaction
- **Sharing**: Secure link sharing with token-based access

## Tech Stack

- **Frontend**: Next.js 14, React 19, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Storage), GraphQL with Apollo
- **AI/ML**: Google Gemini 1.5 Flash, Whisper API, ffmpeg.wasm
- **Real-time**: WebSockets, Server-Sent Events
- **Testing**: Jest, Playwright, React Testing Library
- **Deployment**: Vercel

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Supabase account and project
- Google AI Studio API key
- Whisper API server (optional, for transcription)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd ephyra
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

Fill in your API keys and configuration in `.env.local`.

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `SUPABASE_URL` | Your Supabase project URL | Yes |
| `SUPABASE_ANON_KEY` | Supabase anonymous key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Yes |
| `GEMINI_API_KEY` | Google AI Studio API key | Yes |
| `WHISPER_API_URL` | Whisper transcription server URL | Optional |
| `CLEANUP_TOKEN` | Token for scheduled cleanup jobs | Yes |
| `NEXT_PUBLIC_APP_URL` | Public app URL for sharing | Yes |

### Database Setup

Run the SQL migrations in your Supabase dashboard:

```sql
-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create analyses table
CREATE TABLE analyses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    status_message TEXT,
    source_type TEXT NOT NULL,
    source_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    scheduled_deletion TIMESTAMP WITH TIME ZONE,
    privacy_consent TEXT,
    consent_timestamp TIMESTAMP WITH TIME ZONE,
    user_saved BOOLEAN DEFAULT FALSE
);

-- Create artifacts table
CREATE TABLE artifacts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    analysis_id UUID REFERENCES analyses(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    data JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create shared_analyses table
CREATE TABLE shared_analyses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    analysis_id UUID REFERENCES analyses(id) ON DELETE CASCADE,
    share_token TEXT UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_analyses_status ON analyses(status);
CREATE INDEX idx_analyses_created_at ON analyses(created_at);
CREATE INDEX idx_analyses_scheduled_deletion ON analyses(scheduled_deletion);
CREATE INDEX idx_artifacts_analysis_id ON artifacts(analysis_id);
CREATE INDEX idx_artifacts_type ON artifacts(type);
CREATE INDEX idx_shared_analyses_token ON shared_analyses(share_token);
CREATE INDEX idx_shared_analyses_expires_at ON shared_analyses(expires_at);

-- Enable Row Level Security
ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE shared_analyses ENABLE ROW LEVEL SECURITY;

-- Create policies (adjust based on your auth requirements)
CREATE POLICY "Allow public read access" ON analyses FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON analyses FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON analyses FOR UPDATE USING (true);

CREATE POLICY "Allow public read access" ON artifacts FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON artifacts FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read access" ON shared_analyses FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON shared_analyses FOR INSERT WITH CHECK (true);
```

### Storage Setup

Create the following buckets in your Supabase dashboard:

**analysis-files bucket:**
- Name: `analysis-files`
- Public: `false`
- File size limit: `50MB`
- Allowed MIME types: `video/*, audio/*`

**thumbnails bucket:**
- Name: `thumbnails`
- Public: `true`
- File size limit: `5MB`
- Allowed MIME types: `image/*`

Then run these SQL commands for storage policies:

```sql
-- Analysis files policies
CREATE POLICY "Allow public uploads" ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'analysis-files');

CREATE POLICY "Allow public downloads" ON storage.objects FOR SELECT 
USING (bucket_id = 'analysis-files');

CREATE POLICY "Allow public deletes" ON storage.objects FOR DELETE 
USING (bucket_id = 'analysis-files');

-- Thumbnails policies
CREATE POLICY "Allow public uploads" ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'thumbnails');

CREATE POLICY "Allow public access" ON storage.objects FOR SELECT 
USING (bucket_id = 'thumbnails');

CREATE POLICY "Allow public deletes" ON storage.objects FOR DELETE 
USING (bucket_id = 'thumbnails');
```

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### Analyzing Videos

1. **YouTube Videos**: Paste a YouTube URL in the input field
2. **File Upload**: Click "Choose File" to upload a video file (MP4, MOV, AVI supported)
3. **Start Analysis**: Click "Analyze" to begin processing

### Analysis Results

The platform provides:
- **Transcript**: Full text with timestamps and search functionality
- **Summary**: Brief, standard, and detailed summaries
- **Chapters**: Automatically detected chapters with navigation
- **Tags**: Content classification and keyword extraction
- **Thumbnails**: Visual timeline with scene detection
- **Safety Analysis**: Content rating and safety assessment

### Exporting Data

Use the Export menu to download:
- **TXT**: Plain text transcript with timestamps
- **SRT**: Standard subtitle format
- **PDF**: Complete analysis report
- **JSON**: Structured data for developers
- **ZIP**: All thumbnails in an archive

### Sharing

Click the Share button to generate a secure link that allows others to view the analysis results without access to the original video.

## Deployment

### Vercel Deployment

1. **Connect Repository**
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Click "New Project" and import your Git repository
   - Select the `ephyra` folder as the root directory

2. **Environment Variables**
   Add all the environment variables listed above in your Vercel project settings.

3. **Build Settings**
   - **Framework Preset**: Next.js
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
   - **Install Command**: `npm install`

4. **Deploy**
   Click "Deploy" and wait for the build to complete.

### Scheduled Cleanup

Set up a cron job to clean up expired analyses:

**Using Vercel Cron (Pro plan):**
```json
{
  "crons": [{
    "path": "/api/cleanup",
    "schedule": "0 2 * * *"
  }]
}
```

**Using external service:**
```bash
curl -X POST https://your-domain.com/api/cleanup \
  -H "Authorization: Bearer YOUR_CLEANUP_TOKEN"
```

## Development

### Running Tests

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# All tests
npm run test:all

# Test coverage
npm run test:coverage
```

### Building for Production

```bash
npm run build
npm run start
```

## Architecture

### Data Flow

1. **Input Processing**: Videos are processed client-side with ffmpeg.wasm or server-side for YouTube
2. **Transcription**: Audio is sent to Whisper API for speech-to-text
3. **AI Analysis**: Transcript is analyzed by Gemini for summaries, chapters, and insights
4. **Storage**: Results are stored in Supabase with automatic cleanup
5. **Real-time Updates**: Progress is streamed via WebSockets

### Security & Privacy

- **No Video Storage**: Source videos are never permanently stored
- **Automatic Deletion**: All data is deleted after 7 days unless explicitly saved
- **PII Detection**: Personal information is automatically detected and can be redacted
- **Secure Sharing**: Share tokens expire and don't expose original content

## Performance

- **Lazy Loading**: Components and images load on demand
- **Code Splitting**: Automatic bundle optimization
- **Caching**: Intelligent caching for API responses and assets
- **Mobile Optimized**: Touch-friendly interface with gesture support

## Accessibility

- **WCAG Compliant**: Meets AA accessibility standards
- **Keyboard Navigation**: Full keyboard support throughout the app
- **Screen Reader**: Proper ARIA labels and semantic HTML
- **High Contrast**: Support for high contrast mode
- **Reduced Motion**: Respects user motion preferences


## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.


