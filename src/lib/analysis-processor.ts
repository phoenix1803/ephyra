import { supabaseAdmin } from './supabase'
import { extractYouTubeAudio, processVideoFile } from './audio-processor'
import { transcribeAudio } from './whisper-client'
import { enrichContent } from './gemini-client'
import { ThumbnailProcessor } from './thumbnail-processor'
import { GeminiVisionAnalyzer } from './gemini-vision'

interface ProcessingOptions {
    source: 'youtube' | 'upload'
    url?: string
    fileKey?: string
    options: {
        detail: 'brief' | 'standard' | 'deep'
        language: string
        includeVision: boolean
    }
}

export async function processAnalysis(analysisId: string, options: ProcessingOptions) {
    try {
        // Update status to processing
        await updateAnalysisStatus(analysisId, 'processing')

        let audioData: { audioUrl: string; duration: number; metadata?: any; videoFile?: File }
        let thumbnailData: any = null

        // Step 1: Extract audio based on source
        if (options.source === 'youtube' && options.url) {
            audioData = await extractYouTubeAudio(options.url)

            // Update analysis with video metadata
            if (audioData.metadata) {
                await supabaseAdmin
                    .from('analyses')
                    .update({
                        title: audioData.metadata.title,
                        channel: audioData.metadata.author,
                        duration_sec: audioData.duration,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', analysisId)
            }
        } else if (options.source === 'upload' && options.fileKey) {
            audioData = await processVideoFile(options.fileKey)
        } else {
            throw new Error('Invalid source or missing required parameters')
        }

        // Step 2: Generate thumbnails (if video file available)
        if (options.options.includeVision && audioData.videoFile) {
            await updateAnalysisStatus(analysisId, 'generating_thumbnails')

            const thumbnailProcessor = new ThumbnailProcessor()
            const frames = await thumbnailProcessor.extractFramesFromVideo(audioData.videoFile)
            const uploadedFrames = await thumbnailProcessor.uploadThumbnails(analysisId, frames)

            thumbnailData = {
                frames: uploadedFrames.map(frame => ({
                    timeSec: frame.timeSec,
                    url: frame.url
                })),
                totalFrames: uploadedFrames.length
            }

            // Save thumbnail artifact
            await saveArtifact(analysisId, 'thumbnails', thumbnailData)

            // Step 2.5: Visual content analysis
            if (uploadedFrames.length > 0) {
                await updateAnalysisStatus(analysisId, 'analyzing_visuals')

                const visionAnalyzer = new GeminiVisionAnalyzer()
                const frameAnalyses = await visionAnalyzer.analyzeFramesBatch(
                    uploadedFrames.slice(0, 20).map(frame => ({ // Limit to 20 frames for cost
                        blob: frame.blob,
                        timeSec: frame.timeSec
                    }))
                )

                const aggregateAnalysis = visionAnalyzer.generateAggregateAnalysis(frameAnalyses)

                // Save visual analysis artifact
                await saveArtifact(analysisId, 'visual_analysis', {
                    frameAnalyses,
                    aggregate: aggregateAnalysis
                })
            }
        }

        // Step 3: Transcribe audio
        await updateAnalysisStatus(analysisId, 'transcribing')
        const transcriptData = await transcribeAudio(audioData.audioUrl, {
            language: options.options.language
        })

        // Save transcript artifact
        await saveArtifact(analysisId, 'transcript', transcriptData)

        // Step 4: AI enrichment
        await updateAnalysisStatus(analysisId, 'enriching')
        const enrichedData = await enrichContent(transcriptData, {
            detail: options.options.detail,
            includeVision: options.options.includeVision
        })

        // Save enriched artifacts
        await saveArtifact(analysisId, 'summary', enrichedData.summary)
        await saveArtifact(analysisId, 'chapters', enrichedData.chapters)
        await saveArtifact(analysisId, 'classification', enrichedData.classification)

        // Step 5: Complete
        await updateAnalysisStatus(analysisId, 'completed')

    } catch (error) {
        console.error('Processing error:', error)
        await updateAnalysisStatus(analysisId, 'error', error instanceof Error ? error.message : 'Unknown error')
        throw error
    }
}

async function updateAnalysisStatus(
    analysisId: string,
    status: string,
    errorMessage?: string
) {
    const updateData: any = {
        status,
        updated_at: new Date().toISOString()
    }

    if (errorMessage) {
        updateData.error_message = errorMessage
    }

    const { error } = await supabaseAdmin
        .from('analyses')
        .update(updateData)
        .eq('id', analysisId)

    if (error) {
        console.error('Failed to update analysis status:', error)
    }
}

async function saveArtifact(
    analysisId: string,
    type: string,
    payload: any
) {
    const { error } = await supabaseAdmin
        .from('artifacts')
        .insert({
            analysis_id: analysisId,
            type,
            payload,
            created_at: new Date().toISOString()
        })

    if (error) {
        console.error('Failed to save artifact:', error)
        throw new Error(`Failed to save ${type} artifact`)
    }
}