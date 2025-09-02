import { NextRequest, NextResponse } from 'next/server'
import { DataRetention } from '@/lib/privacy-protection'

export async function POST(request: NextRequest) {
    try {
        // Verify this is an authorized cleanup request
        const authHeader = request.headers.get('authorization')
        const expectedToken = process.env.CLEANUP_TOKEN

        if (!expectedToken || authHeader !== `Bearer ${expectedToken}`) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Run the cleanup job
        const deletedCount = await DataRetention.runCleanupJob()

        return NextResponse.json({
            success: true,
            deletedAnalyses: deletedCount,
            timestamp: new Date().toISOString()
        })
    } catch (error) {
        console.error('Cleanup job failed:', error)
        return NextResponse.json(
            { error: 'Cleanup job failed' },
            { status: 500 }
        )
    }
}

// Manual cleanup endpoint for testing
export async function GET(request: NextRequest) {
    try {
        const analyses = await DataRetention.getAnalysesForDeletion()

        return NextResponse.json({
            analysesScheduledForDeletion: analyses.length,
            analyses: analyses.map(a => ({
                id: a.id,
                title: a.title,
                scheduledDeletion: a.scheduled_deletion
            }))
        })
    } catch (error) {
        console.error('Failed to get cleanup info:', error)
        return NextResponse.json(
            { error: 'Failed to get cleanup info' },
            { status: 500 }
        )
    }
}