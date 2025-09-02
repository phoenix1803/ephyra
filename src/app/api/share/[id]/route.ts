import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { randomBytes } from 'crypto'

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const supabase = createClient()
        const { id: analysisId } = await params

        // Check if analysis exists
        const { data: analysis, error: analysisError } = await supabase
            .from('analyses')
            .select('id, status')
            .eq('id', analysisId)
            .single()

        if (analysisError || !analysis) {
            return NextResponse.json(
                { error: 'Analysis not found' },
                { status: 404 }
            )
        }

        if (analysis.status !== 'completed') {
            return NextResponse.json(
                { error: 'Analysis not completed yet' },
                { status: 400 }
            )
        }

        // Check if share link already exists
        const { data: existingShare } = await supabase
            .from('shared_analyses')
            .select('share_token')
            .eq('analysis_id', analysisId)
            .single()

        if (existingShare) {
            return NextResponse.json({
                shareToken: existingShare.share_token
            })
        }

        // Generate new share token
        const shareToken = randomBytes(32).toString('hex')

        // Create share record
        const { error: shareError } = await supabase
            .from('shared_analyses')
            .insert({
                analysis_id: analysisId,
                share_token: shareToken,
                created_at: new Date().toISOString()
            })

        if (shareError) {
            console.error('Failed to create share record:', shareError)
            return NextResponse.json(
                { error: 'Failed to create share link' },
                { status: 500 }
            )
        }

        return NextResponse.json({
            shareToken
        })

    } catch (error) {
        console.error('Share creation error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const supabase = createClient()
        const { id: analysisId } = await params

        // Get existing share token
        const { data: share, error } = await supabase
            .from('shared_analyses')
            .select('share_token')
            .eq('analysis_id', analysisId)
            .single()

        if (error || !share) {
            return NextResponse.json(
                { error: 'No share link found' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            shareToken: share.share_token
        })

    } catch (error) {
        console.error('Share retrieval error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}