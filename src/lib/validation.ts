import { z } from 'zod'

// YouTube URL validation schema
export const youtubeUrlSchema = z.string().refine(
    (url) => {
        const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)[a-zA-Z0-9_-]{11}/
        return youtubeRegex.test(url)
    },
    {
        message: 'Please enter a valid YouTube URL'
    }
)

// File validation schema
export const videoFileSchema = z.object({
    name: z.string(),
    size: z.number().max(200 * 1024 * 1024, 'File size must be less than 200MB'),
    type: z.string().refine(
        (type) => type.startsWith('video/'),
        {
            message: 'Please upload a valid video file'
        }
    )
})

// Analysis options schema
export const analysisOptionsSchema = z.object({
    detail: z.enum(['brief', 'standard', 'deep']).default('standard'),
    language: z.string().default('auto'),
    includeVision: z.boolean().default(true)
})

// Analysis request schema
export const analysisRequestSchema = z.object({
    source: z.enum(['youtube', 'upload']),
    url: z.string().optional(),
    fileKey: z.string().optional(),
    options: analysisOptionsSchema
}).refine(
    (data) => {
        if (data.source === 'youtube') {
            return data.url && youtubeUrlSchema.safeParse(data.url).success
        }
        if (data.source === 'upload') {
            return data.fileKey
        }
        return false
    },
    {
        message: 'Invalid analysis request: missing required fields for source type'
    }
)

// Helper functions
export function validateYouTubeUrl(url: string): boolean {
    return youtubeUrlSchema.safeParse(url).success
}

export function validateVideoFile(file: File): { valid: boolean; error?: string } {
    const result = videoFileSchema.safeParse({
        name: file.name,
        size: file.size,
        type: file.type
    })

    return {
        valid: result.success,
        error: result.success ? undefined : result.error.issues[0]?.message
    }
}

export function extractYouTubeVideoId(url: string): string | null {
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
    ]

    for (const pattern of patterns) {
        const match = url.match(pattern)
        if (match) {
            return match[1]
        }
    }

    return null
}