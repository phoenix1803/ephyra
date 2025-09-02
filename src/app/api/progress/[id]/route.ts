import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id: analysisId } = await params

    // Create a readable stream for Server-Sent Events
    const stream = new ReadableStream({
        start(controller) {
            const encoder = new TextEncoder()

            // Function to send SSE data
            const sendEvent = (data: any) => {
                const sseData = `data: ${JSON.stringify(data)}\n\n`
                controller.enqueue(encoder.encode(sseData))
            }

            // Function to check analysis status
            const checkStatus = async () => {
                try {
                    const { data: analysis, error } = await supabase
                        .from('analyses')
                        .select('*')
                        .eq('id', analysisId)
                        .single()

                    if (error) {
                        sendEvent({ error: 'Analysis not found' })
                        controller.close()
                        return
                    }

                    sendEvent({
                        id: analysis.id,
                        status: analysis.status,
                        progress: getProgressFromStatus(analysis.status),
                        error: analysis.error_message
                    })

                    // If completed or error, close the stream
                    if (analysis.status === 'completed' || analysis.status === 'error') {
                        controller.close()
                        return
                    }

                    // Continue polling every 2 seconds
                    setTimeout(checkStatus, 2000)
                } catch (error) {
                    sendEvent({ error: 'Failed to check status' })
                    controller.close()
                }
            }

            // Start checking status
            checkStatus()
        }
    })

    return new NextResponse(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET',
            'Access-Control-Allow-Headers': 'Cache-Control'
        }
    })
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