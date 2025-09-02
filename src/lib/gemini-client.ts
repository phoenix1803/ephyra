interface TranscriptData {
    segments: Array<{
        start: number
        end: number
        text: string
        confidence?: number
    }>
    language: string
    processingTime: number
}

interface EnrichmentOptions {
    detail: 'brief' | 'standard' | 'deep'
    includeVision: boolean
}

interface EnrichedData {
    summary: {
        brief: string
        standard: string
        deep: string
    }
    chapters: Array<{
        startSec: number
        endSec: number
        title: string
        summary: string
        keyQuotes: string[]
    }>
    classification: {
        topics: string[]
        contentType: string
        safety: {
            nsfw: number
            violence: number
            toxicity: number
        }
        sentiment: number
        entities: string[]
    }
    tags: string[]
}

export async function enrichContent(
    transcriptData: TranscriptData,
    options: EnrichmentOptions
): Promise<EnrichedData> {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
        throw new Error('Gemini API key not configured')
    }

    try {
        // Combine all transcript segments into full text
        const fullTranscript = transcriptData.segments
            .map(segment => segment.text)
            .join(' ')

        // Generate summaries
        const summary = await generateSummaries(fullTranscript, options.detail, apiKey)

        // Generate chapters
        const chapters = await generateChapters(transcriptData, apiKey)

        // Generate classification and safety analysis
        const classification = await analyzeContent(fullTranscript, apiKey)

        // Extract tags
        const tags = await extractTags(fullTranscript, apiKey)

        return {
            summary,
            chapters,
            classification,
            tags
        }

    } catch (error) {
        console.error('Gemini enrichment error:', error)
        throw new Error(`Content enrichment failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
}

async function generateSummaries(
    transcript: string,
    detail: 'brief' | 'standard' | 'deep',
    apiKey: string
) {
    const prompts = {
        brief: `Provide a 2-3 sentence summary of this video transcript:\n\n${transcript}`,
        standard: `Provide a comprehensive paragraph summary (8-10 sentences) of this video transcript:\n\n${transcript}`,
        deep: `Provide a detailed structured summary with bullet points covering all major topics discussed in this video transcript:\n\n${transcript}`
    }

    const responses = await Promise.all([
        callGeminiAPI(prompts.brief, apiKey),
        callGeminiAPI(prompts.standard, apiKey),
        callGeminiAPI(prompts.deep, apiKey)
    ])

    return {
        brief: responses[0],
        standard: responses[1],
        deep: responses[2]
    }
}

async function generateChapters(
    transcriptData: TranscriptData,
    apiKey: string
): Promise<Array<{
    startSec: number
    endSec: number
    title: string
    summary: string
    keyQuotes: string[]
}>> {
    const fullTranscript = transcriptData.segments
        .map((segment, index) => `[${Math.floor(segment.start)}s] ${segment.text}`)
        .join('\n')

    const prompt = `
Analyze this timestamped transcript and create chapters with the following format:
- Each chapter should be 2-5 minutes long
- Provide a descriptive title for each chapter
- Include a brief summary of what's discussed
- Extract 1-2 key quotes from each chapter

Transcript:
${fullTranscript}

Return the response as a JSON array with this structure:
[
  {
    "startSec": 0,
    "endSec": 120,
    "title": "Chapter Title",
    "summary": "Brief summary of this chapter",
    "keyQuotes": ["Quote 1", "Quote 2"]
  }
]
`

    const response = await callGeminiAPI(prompt, apiKey)

    try {
        // Extract JSON from response
        const jsonMatch = response.match(/\[[\s\S]*\]/)
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0])
        }
    } catch (e) {
        console.warn('Failed to parse chapters JSON, using fallback')
    }

    // Fallback: create simple chapters based on time segments
    const chapters = []
    const segmentDuration = 300 // 5 minutes per chapter
    const totalDuration = transcriptData.segments[transcriptData.segments.length - 1]?.end || 0

    for (let start = 0; start < totalDuration; start += segmentDuration) {
        const end = Math.min(start + segmentDuration, totalDuration)
        chapters.push({
            startSec: start,
            endSec: end,
            title: `Chapter ${chapters.length + 1}`,
            summary: 'Content summary not available',
            keyQuotes: []
        })
    }

    return chapters
}

async function analyzeContent(
    transcript: string,
    apiKey: string
) {
    const prompt = `
Analyze this video transcript for the following:
1. Main topics (list 3-5 key topics)
2. Content type (lecture, podcast, tutorial, vlog, news, entertainment, etc.)
3. Safety scores (0-1 scale): NSFW likelihood, violence detection, toxicity level
4. Overall sentiment (-1 to 1, where -1 is very negative, 0 is neutral, 1 is very positive)
5. Named entities (people, places, organizations mentioned)

Transcript:
${transcript}

Return as JSON:
{
  "topics": ["topic1", "topic2", "topic3"],
  "contentType": "lecture",
  "safety": {
    "nsfw": 0.1,
    "violence": 0.0,
    "toxicity": 0.2
  },
  "sentiment": 0.3,
  "entities": ["entity1", "entity2"]
}
`

    const response = await callGeminiAPI(prompt, apiKey)

    try {
        const jsonMatch = response.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0])
        }
    } catch (e) {
        console.warn('Failed to parse classification JSON, using fallback')
    }

    // Fallback classification
    return {
        topics: ['General Discussion'],
        contentType: 'unknown',
        safety: {
            nsfw: 0.1,
            violence: 0.0,
            toxicity: 0.1
        },
        sentiment: 0.0,
        entities: []
    }
}

async function extractTags(
    transcript: string,
    apiKey: string
): Promise<string[]> {
    const prompt = `
Extract 5-10 relevant tags/keywords from this video transcript. 
Focus on the main subjects, themes, and important concepts discussed.
Return as a simple comma-separated list.

Transcript:
${transcript}
`

    const response = await callGeminiAPI(prompt, apiKey)

    // Parse tags from response
    const tags = response
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0 && tag.length < 30)
        .slice(0, 10)

    return tags.length > 0 ? tags : ['video', 'content']
}

async function callGeminiAPI(prompt: string, apiKey: string): Promise<string> {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            contents: [{
                parts: [{
                    text: prompt
                }]
            }],
            generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 2048
            }
        })
    })

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Gemini API error: ${response.status} - ${errorText}`)
    }

    const result = await response.json()

    if (!result.candidates?.[0]?.content?.parts?.[0]?.text) {
        throw new Error('Invalid response from Gemini API')
    }

    return result.candidates[0].content.parts[0].text
}