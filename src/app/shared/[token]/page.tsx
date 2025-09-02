import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import ResultsArea from '@/components/ResultsArea'

interface SharedPageProps {
    params: Promise<{ token: string }>
}

async function getSharedAnalysis(token: string) {
    const supabase = createClient()

    // Get analysis ID from share token
    const { data: share, error: shareError } = await supabase
        .from('shared_analyses')
        .select('analysis_id')
        .eq('share_token', token)
        .single()

    if (shareError || !share) {
        return null
    }

    // Get analysis data
    const { data: analysis, error: analysisError } = await supabase
        .from('analyses')
        .select('*')
        .eq('id', share.analysis_id)
        .single()

    if (analysisError || !analysis || analysis.status !== 'completed') {
        return null
    }

    // Get artifacts
    const { data: artifacts, error: artifactsError } = await supabase
        .from('artifacts')
        .select('*')
        .eq('analysis_id', share.analysis_id)

    if (artifactsError) {
        return null
    }

    // Organize artifacts by type
    const organizedArtifacts: any = {}
    artifacts?.forEach(artifact => {
        organizedArtifacts[artifact.type] = artifact.payload
    })

    return {
        id: analysis.id,
        source: analysis.source,
        status: analysis.status,
        url: analysis.url,
        title: analysis.title,
        channel: analysis.channel,
        duration_sec: analysis.duration_sec,
        created_at: analysis.created_at,
        updated_at: analysis.updated_at,
        ...organizedArtifacts
    }
}

export default async function SharedPage({ params }: SharedPageProps) {
    const { token } = await params
    const analysisData = await getSharedAnalysis(token)

    if (!analysisData) {
        notFound()
    }

    // Transform data to match ResultsArea interface
    const result = {
        id: analysisData.id,
        source: analysisData.source as 'youtube' | 'upload',
        videoUrl: analysisData.source === 'upload' ? analysisData.url : undefined,
        youtubeId: analysisData.source === 'youtube' ? extractYouTubeId(analysisData.url) : undefined,
        transcript: analysisData.transcript?.segments || [],
        summary: analysisData.summary || { brief: '', standard: '', deep: '' },
        chapters: analysisData.chapters || [],
        tags: analysisData.classification?.tags || [],
        classification: {
            topics: analysisData.classification?.topics || [],
            contentType: analysisData.classification?.contentType || 'unknown',
            safety: {
                nsfw: analysisData.classification?.safety?.nsfw || 0,
                violence: analysisData.classification?.safety?.violence || 0,
                toxicity: analysisData.classification?.safety?.toxicity || 0
            },
            sentiment: analysisData.classification?.sentiment || 0,
            entities: analysisData.classification?.entities || []
        },
        thumbnails: analysisData.thumbnails || []
    }

    return (
        <div className="min-h-screen bg-background">
            {/* Header */}
            <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-primary-gray">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-4">
                            <h1 className="text-2xl font-bold text-foreground">EPHYRA</h1>
                            <div className="h-6 w-px bg-primary-gray" />
                            <span className="text-sm text-primary-gray">Shared Analysis</span>
                        </div>
                        <div className="text-sm text-primary-gray">
                            {analysisData.title && (
                                <span className="font-medium">{analysisData.title}</span>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {/* Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <ResultsArea result={result} />
            </main>

            {/* Footer */}
            <footer className="border-t border-primary-gray mt-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="text-center text-sm text-primary-gray">
                        <p>Made with Gemini 1.5 Flash • Powered by EPHYRA</p>
                    </div>
                </div>
            </footer>
        </div>
    )
}

function extractYouTubeId(url?: string): string | undefined {
    if (!url) return undefined

    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/)
    return match?.[1]
}