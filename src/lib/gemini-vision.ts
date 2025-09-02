import { GoogleGenerativeAI } from '@google/generative-ai'

interface VisualAnalysis {
    sceneClassification: string[]
    textOverlays: string[]
    visualEntities: string[]
    safetyScores: {
        nsfw: number
        violence: number
        adult: number
    }
    description: string
    dominantColors: string[]
    objectsDetected: string[]
}

interface FrameAnalysis {
    timeSec: number
    analysis: VisualAnalysis
}

export class GeminiVisionAnalyzer {
    private genAI: GoogleGenerativeAI
    private model: any

    constructor() {
        if (!process.env.NEXT_PUBLIC_GEMINI_API_KEY) {
            throw new Error('Gemini API key not found')
        }

        this.genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY)
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
    }

    /**
     * Analyze a single frame for visual content
     */
    async analyzeFrame(imageBlob: Blob, timeSec: number): Promise<FrameAnalysis> {
        try {
            // Convert blob to base64
            const base64Image = await this.blobToBase64(imageBlob)

            const prompt = `Analyze this video frame and provide a detailed analysis in JSON format with the following structure:
            {
                "sceneClassification": ["indoor", "outdoor", "office", "nature", etc.],
                "textOverlays": ["any text visible in the image"],
                "visualEntities": ["person", "car", "building", "logo", etc.],
                "safetyScores": {
                    "nsfw": 0.0-1.0,
                    "violence": 0.0-1.0,
                    "adult": 0.0-1.0
                },
                "description": "Brief description of what's happening in the frame",
                "dominantColors": ["#color1", "#color2", "#color3"],
                "objectsDetected": ["specific objects visible"]
            }
            
            Focus on accuracy and be conservative with safety scores. Return only valid JSON.`

            const result = await this.model.generateContent([
                prompt,
                {
                    inlineData: {
                        data: base64Image.split(',')[1], // Remove data:image/jpeg;base64, prefix
                        mimeType: 'image/jpeg'
                    }
                }
            ])

            const response = await result.response
            const text = response.text()

            // Parse JSON response
            const analysis = JSON.parse(text) as VisualAnalysis

            return {
                timeSec,
                analysis
            }
        } catch (error) {
            console.error('Failed to analyze frame:', error)

            // Return default analysis on error
            return {
                timeSec,
                analysis: {
                    sceneClassification: ['unknown'],
                    textOverlays: [],
                    visualEntities: [],
                    safetyScores: {
                        nsfw: 0,
                        violence: 0,
                        adult: 0
                    },
                    description: 'Analysis failed',
                    dominantColors: [],
                    objectsDetected: []
                }
            }
        }
    }

    /**
     * Analyze multiple frames in batch
     */
    async analyzeFramesBatch(frames: { blob: Blob; timeSec: number }[]): Promise<FrameAnalysis[]> {
        // Process in smaller batches to avoid rate limits
        const batchSize = 5
        const results: FrameAnalysis[] = []

        for (let i = 0; i < frames.length; i += batchSize) {
            const batch = frames.slice(i, i + batchSize)

            const batchPromises = batch.map(frame =>
                this.analyzeFrame(frame.blob, frame.timeSec)
            )

            const batchResults = await Promise.all(batchPromises)
            results.push(...batchResults)

            // Add delay between batches to respect rate limits
            if (i + batchSize < frames.length) {
                await this.delay(1000) // 1 second delay
            }
        }

        return results
    }

    /**
     * Generate aggregate visual analysis from all frames
     */
    generateAggregateAnalysis(frameAnalyses: FrameAnalysis[]): {
        overallScenes: string[]
        commonObjects: string[]
        textContent: string[]
        safetyAssessment: {
            nsfw: number
            violence: number
            adult: number
            overall: 'safe' | 'moderate' | 'unsafe'
        }
        visualSummary: string
        timelineHighlights: Array<{
            timeSec: number
            description: string
            significance: 'high' | 'medium' | 'low'
        }>
    } {
        if (frameAnalyses.length === 0) {
            return {
                overallScenes: [],
                commonObjects: [],
                textContent: [],
                safetyAssessment: {
                    nsfw: 0,
                    violence: 0,
                    adult: 0,
                    overall: 'safe'
                },
                visualSummary: 'No visual analysis available',
                timelineHighlights: []
            }
        }

        // Aggregate scene classifications
        const sceneCount = new Map<string, number>()
        frameAnalyses.forEach(frame => {
            frame.analysis.sceneClassification.forEach(scene => {
                sceneCount.set(scene, (sceneCount.get(scene) || 0) + 1)
            })
        })

        const overallScenes = Array.from(sceneCount.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([scene]) => scene)

        // Aggregate objects
        const objectCount = new Map<string, number>()
        frameAnalyses.forEach(frame => {
            frame.analysis.objectsDetected.forEach(obj => {
                objectCount.set(obj, (objectCount.get(obj) || 0) + 1)
            })
        })

        const commonObjects = Array.from(objectCount.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([obj]) => obj)

        // Aggregate text content
        const allText = new Set<string>()
        frameAnalyses.forEach(frame => {
            frame.analysis.textOverlays.forEach(text => {
                if (text.trim()) allText.add(text.trim())
            })
        })

        // Calculate average safety scores
        const avgSafety = frameAnalyses.reduce(
            (acc, frame) => ({
                nsfw: acc.nsfw + frame.analysis.safetyScores.nsfw,
                violence: acc.violence + frame.analysis.safetyScores.violence,
                adult: acc.adult + frame.analysis.safetyScores.adult
            }),
            { nsfw: 0, violence: 0, adult: 0 }
        )

        const frameCount = frameAnalyses.length
        avgSafety.nsfw /= frameCount
        avgSafety.violence /= frameCount
        avgSafety.adult /= frameCount

        const maxSafetyScore = Math.max(avgSafety.nsfw, avgSafety.violence, avgSafety.adult)
        const overallSafety = maxSafetyScore < 0.3 ? 'safe' : maxSafetyScore < 0.7 ? 'moderate' : 'unsafe'

        // Generate timeline highlights
        const timelineHighlights = frameAnalyses
            .filter(frame => {
                // Highlight frames with significant content
                const hasText = frame.analysis.textOverlays.length > 0
                const hasMultipleObjects = frame.analysis.objectsDetected.length > 3
                const hasInterestingScene = !frame.analysis.sceneClassification.includes('unknown')

                return hasText || hasMultipleObjects || hasInterestingScene
            })
            .map(frame => ({
                timeSec: frame.timeSec,
                description: frame.analysis.description,
                significance: (
                    frame.analysis.textOverlays.length > 0 ? 'high' :
                        frame.analysis.objectsDetected.length > 3 ? 'medium' : 'low'
                ) as 'high' | 'medium' | 'low'
            }))
            .slice(0, 20) // Limit to top 20 highlights

        return {
            overallScenes,
            commonObjects,
            textContent: Array.from(allText),
            safetyAssessment: {
                ...avgSafety,
                overall: overallSafety
            },
            visualSummary: this.generateVisualSummary(overallScenes, commonObjects, Array.from(allText)),
            timelineHighlights
        }
    }

    /**
     * Generate a visual summary description
     */
    private generateVisualSummary(scenes: string[], objects: string[], textContent: string[]): string {
        const sceneText = scenes.length > 0 ? `The video primarily takes place in ${scenes.join(', ')} settings` : 'Various settings are shown'
        const objectText = objects.length > 0 ? ` featuring ${objects.slice(0, 5).join(', ')}` : ''
        const textText = textContent.length > 0 ? `. Text overlays include: ${textContent.slice(0, 3).join(', ')}` : ''

        return `${sceneText}${objectText}${textText}.`
    }

    /**
     * Convert blob to base64
     */
    private blobToBase64(blob: Blob): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result as string)
            reader.onerror = reject
            reader.readAsDataURL(blob)
        })
    }

    /**
     * Utility delay function
     */
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms))
    }
}