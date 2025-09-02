import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: analysisId } = await params

        // Get analysis record
        const { data: analysis, error: analysisError } = await supabase
            .from('analyses')
            .select('*')
            .eq('id', analysisId)
            .single()

        if (analysisError || !analysis) {
            return NextResponse.json(
                { error: 'Analysis not found' },
                { status: 404 }
            )
        }

        // Get all artifacts for this analysis
        const { data: artifacts, error: artifactsError } = await supabase
            .from('artifacts')
            .select('*')
            .eq('analysis_id', analysisId)

        if (artifactsError) {
            console.error('Error fetching artifacts:', artifactsError)
            return NextResponse.json(
                { error: 'Failed to fetch analysis artifacts' },
                { status: 500 }
            )
        }

        // Organize artifacts by type
        const organizedArtifacts: any = {}
        artifacts?.forEach(artifact => {
            organizedArtifacts[artifact.type] = artifact.payload
        })

        // Construct response
        const response = {
            id: analysis.id,
            source: analysis.source,
            status: analysis.status,
            url: analysis.url,
            title: analysis.title,
            channel: analysis.channel,
            duration_sec: analysis.duration_sec,
            created_at: analysis.created_at,
            updated_at: analysis.updated_at,
            error_message: analysis.error_message,
            ...organizedArtifacts
        }

        return NextResponse.json(response)

    } catch (error) {
        console.error('Analysis retrieval error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}