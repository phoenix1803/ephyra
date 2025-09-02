import { createClient } from '@/lib/supabase'
import { processAnalysis } from '@/lib/analysis-processor'

interface Context {
    supabase: ReturnType<typeof createClient>
}

export const resolvers = {
    Query: {
        analysis: async (_: any, { id }: { id: string }, { supabase }: Context) => {
            // Get analysis record
            const { data: analysis, error: analysisError } = await supabase
                .from('analyses')
                .select('*')
                .eq('id', id)
                .single()

            if (analysisError || !analysis) {
                throw new Error('Analysis not found')
            }

            // Get artifacts
            const { data: artifacts, error: artifactsError } = await supabase
                .from('artifacts')
                .select('*')
                .eq('analysis_id', id)

            if (artifactsError) {
                throw new Error('Failed to fetch analysis artifacts')
            }

            // Organize artifacts by type
            const organizedArtifacts: any = {}
            artifacts?.forEach(artifact => {
                organizedArtifacts[artifact.type] = artifact.payload
            })

            return {
                id: analysis.id,
                source: analysis.source.toUpperCase(),
                status: analysis.status.toUpperCase(),
                meta: {
                    title: analysis.title,
                    author: analysis.channel,
                    durationSec: analysis.duration_sec,
                    url: analysis.url
                },
                tldr: organizedArtifacts.summary ? {
                    brief: organizedArtifacts.summary.brief || '',
                    standard: organizedArtifacts.summary.standard || '',
                    deep: organizedArtifacts.summary.deep || '',
                    tags: organizedArtifacts.classification?.tags || [],
                    rating: organizedArtifacts.classification?.contentType,
                    toxicityScore: organizedArtifacts.classification?.safety?.toxicity
                } : null,
                chapters: organizedArtifacts.chapters || [],
                transcript: organizedArtifacts.transcript?.segments || [],
                thumbnails: organizedArtifacts.thumbnails || [],
                classification: organizedArtifacts.classification ? {
                    topics: organizedArtifacts.classification.topics || [],
                    contentType: organizedArtifacts.classification.contentType || 'unknown',
                    safety: {
                        nsfw: organizedArtifacts.classification.safety?.nsfw || 0,
                        violence: organizedArtifacts.classification.safety?.violence || 0,
                        toxicity: organizedArtifacts.classification.safety?.toxicity || 0
                    },
                    sentiment: organizedArtifacts.classification.sentiment || 0,
                    entities: organizedArtifacts.classification.entities || []
                } : null,
                createdAt: analysis.created_at,
                updatedAt: analysis.updated_at,
                errorMessage: analysis.error_message
            }
        },

        analyses: async (_: any, { limit, offset }: { limit: number; offset: number }, { supabase }: Context) => {
            const { data: analyses, error } = await supabase
                .from('analyses')
                .select('*')
                .order('created_at', { ascending: false })
                .range(offset, offset + limit - 1)

            if (error) {
                throw new Error('Failed to fetch analyses')
            }

            return analyses.map(analysis => ({
                id: analysis.id,
                source: analysis.source.toUpperCase(),
                status: analysis.status.toUpperCase(),
                meta: {
                    title: analysis.title,
                    author: analysis.channel,
                    durationSec: analysis.duration_sec,
                    url: analysis.url
                },
                chapters: [],
                transcript: [],
                thumbnails: [],
                createdAt: analysis.created_at,
                updatedAt: analysis.updated_at,
                errorMessage: analysis.error_message
            }))
        }
    },

    Mutation: {
        analyzeYouTube: async (_: any, { input }: { input: any }, { supabase }: Context) => {
            // Create analysis record
            const { data: analysis, error } = await supabase
                .from('analyses')
                .insert({
                    source: 'youtube',
                    status: 'queued',
                    url: input.url,
                    options: input.options,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                })
                .select()
                .single()

            if (error) {
                throw new Error('Failed to create analysis')
            }

            // Start processing asynchronously
            processAnalysis(analysis.id, {
                source: 'youtube',
                url: input.url,
                options: input.options || {
                    detail: 'standard',
                    language: 'auto',
                    includeVision: true
                }
            }).catch(console.error)

            return {
                id: analysis.id,
                source: 'YOUTUBE',
                status: 'QUEUED',
                meta: {
                    url: input.url
                },
                chapters: [],
                transcript: [],
                thumbnails: [],
                createdAt: analysis.created_at,
                updatedAt: analysis.updated_at
            }
        },

        analyzeUpload: async (_: any, { input }: { input: any }, { supabase }: Context) => {
            // Create analysis record
            const { data: analysis, error } = await supabase
                .from('analyses')
                .insert({
                    source: 'upload',
                    status: 'queued',
                    options: input.options,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                })
                .select()
                .single()

            if (error) {
                throw new Error('Failed to create analysis')
            }

            // Start processing asynchronously
            processAnalysis(analysis.id, {
                source: 'upload',
                fileKey: input.fileKey,
                options: input.options || {
                    detail: 'standard',
                    language: 'auto',
                    includeVision: true
                }
            }).catch(console.error)

            return {
                id: analysis.id,
                source: 'UPLOAD',
                status: 'QUEUED',
                chapters: [],
                transcript: [],
                thumbnails: [],
                createdAt: analysis.created_at,
                updatedAt: analysis.updated_at
            }
        }
    },

    Subscription: {
        analysisProgress: {
            subscribe: async function* (_: any, { id }: { id: string }, { supabase }: Context) {
                // This is a simplified implementation
                // In a real app, you'd use a proper pub/sub system
                let lastStatus = ''

                while (true) {
                    const { data: analysis } = await supabase
                        .from('analyses')
                        .select('status, error_message')
                        .eq('id', id)
                        .single()

                    if (analysis && analysis.status !== lastStatus) {
                        lastStatus = analysis.status

                        const progress = getProgressFromStatus(analysis.status)

                        yield {
                            analysisProgress: {
                                id,
                                status: analysis.status.toUpperCase(),
                                stage: progress.stage,
                                percentage: progress.percentage,
                                error: analysis.error_message
                            }
                        }

                        if (analysis.status === 'completed' || analysis.status === 'error') {
                            break
                        }
                    }

                    // Wait 2 seconds before checking again
                    await new Promise(resolve => setTimeout(resolve, 2000))
                }
            }
        }
    }
}

function getProgressFromStatus(status: string): { stage: string; percentage: number } {
    switch (status) {
        case 'queued':
            return { stage: 'Queued', percentage: 0 }
        case 'processing':
            return { stage: 'Processing', percentage: 25 }
        case 'transcribing':
            return { stage: 'Transcribing', percentage: 50 }
        case 'enriching':
            return { stage: 'Enriching', percentage: 75 }
        case 'completed':
            return { stage: 'Completed', percentage: 100 }
        case 'error':
            return { stage: 'Error', percentage: 0 }
        default:
            return { stage: 'Unknown', percentage: 0 }
    }
}