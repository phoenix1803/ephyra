interface TranscriptSegment {
    start: number
    end: number
    text: string
    confidence?: number
}

interface TranscriptData {
    segments: TranscriptSegment[]
    language: string
    processingTime: number
}

interface TranscriptionOptions {
    language?: string
    model?: 'tiny' | 'base' | 'small' | 'medium' | 'large'
}

export async function transcribeAudio(
    audioUrl: string,
    options: TranscriptionOptions = {}
): Promise<TranscriptData> {
    const whisperServerUrl = process.env.WHISPER_SERVER_URL || 'http://localhost:8000'

    try {
        const startTime = Date.now()

        // Prepare request payload
        const payload = {
            audio_url: audioUrl,
            language: options.language === 'auto' ? undefined : options.language,
            model: options.model || 'small',
            response_format: 'verbose_json',
            timestamp_granularities: ['segment', 'word']
        }

        // Make request to Whisper server
        const response = await fetch(`${whisperServerUrl}/v1/audio/transcriptions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        })

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`Whisper API error: ${response.status} - ${errorText}`)
        }

        const result = await response.json()
        const processingTime = Date.now() - startTime

        // Transform Whisper response to our format
        const segments: TranscriptSegment[] = result.segments?.map((segment: any) => ({
            start: segment.start,
            end: segment.end,
            text: segment.text.trim(),
            confidence: segment.avg_logprob ? Math.exp(segment.avg_logprob) : undefined
        })) || []

        return {
            segments,
            language: result.language || 'unknown',
            processingTime
        }

    } catch (error) {
        console.error('Whisper transcription error:', error)

        // Fallback: try alternative transcription method or return error
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        if (errorMessage.includes('connection') || errorMessage.includes('ECONNREFUSED')) {
            throw new Error('Whisper server is not available. Please ensure the Whisper REST server is running.')
        }

        throw new Error(`Transcription failed: ${errorMessage}`)
    }
}

// Alternative: Client-side transcription using Whisper.wasm (for smaller files)
export async function transcribeAudioClientSide(
    audioFile: File
): Promise<TranscriptData> {
    // This would use @whisperjs/whisper or similar client-side implementation
    // For now, we'll throw an error to indicate it's not implemented
    throw new Error('Client-side transcription not yet implemented')
}

// Utility function to chunk large audio files
export async function chunkAudioForTranscription(
    audioUrl: string,
    chunkDurationSeconds: number = 300 // 5 minutes
): Promise<string[]> {
    // This would split large audio files into smaller chunks
    // For now, return the original URL as a single chunk
    return [audioUrl]
}

// Post-process transcript to clean up common issues
export function cleanTranscript(segments: TranscriptSegment[]): TranscriptSegment[] {
    return segments.map(segment => ({
        ...segment,
        text: segment.text
            // Remove common filler words and false starts
            .replace(/\b(um|uh|er|ah|like|you know)\b/gi, '')
            // Clean up multiple spaces
            .replace(/\s+/g, ' ')
            // Trim whitespace
            .trim()
    })).filter(segment => segment.text.length > 0)
}