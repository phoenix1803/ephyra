import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { analysisRequestSchema } from '@/lib/validation'
import { v4 as uuidv4 } from 'uuid'
import { processAnalysis } from '@/lib/analysis-processor'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()

        // Validate request
        const validationResult = analysisRequestSchema.safeParse(body)
        if (!validationResult.success) {
            return NextResponse.json(
                { error: 'Invalid request', details: validationResult.error.issues },
                { status: 400 }
            )
        }

        const { source, url, fileKey, options } = validationResult.data

        // Generate unique analysis ID
        const analysisId = uuidv4()

        // Create analysis record in database
        const { data: analysis, error: dbError } = await supabaseAdmin
            .from('analyses')
            .insert({
                id: analysisId,
                source,
                status: 'queued',
                url: source === 'youtube' ? url : undefined,
                options,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            })
            .select()
            .single()

        if (dbError) {
            console.error('Database error:', dbError)
            return NextResponse.json(
                { error: 'Failed to create analysis record' },
                { status: 500 }
            )
        }

        // Start processing asynchronously (don't await)
        processAnalysis(analysisId, { source, url, fileKey, options })
            .catch(error => {
                console.error('Analysis processing error:', error)
                // Update status to error in database
                supabaseAdmin
                    .from('analyses')
                    .update({
                        status: 'error',
                        error_message: error.message,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', analysisId)
                    .then(() => console.log('Updated analysis status to error'))
            })

        return NextResponse.json({
            id: analysisId,
            status: 'queued',
            message: 'Analysis started successfully'
        })

    } catch (error) {
        console.error('API error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}