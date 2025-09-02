import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import JSZip from 'jszip'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const supabase = createClient()
        const { id: analysisId } = await params

        // Get thumbnail artifact
        const { data: artifact, error } = await supabase
            .from('artifacts')
            .select('payload')
            .eq('analysis_id', analysisId)
            .eq('type', 'thumbnails')
            .single()

        if (error || !artifact) {
            return NextResponse.json(
                { error: 'Thumbnails not found' },
                { status: 404 }
            )
        }

        const thumbnailData = artifact.payload as {
            frames: Array<{ timeSec: number; url: string }>
        }

        if (!thumbnailData.frames || thumbnailData.frames.length === 0) {
            return NextResponse.json(
                { error: 'No thumbnails available' },
                { status: 404 }
            )
        }

        // Create ZIP file
        const zip = new JSZip()

        // Download and add each thumbnail to ZIP
        const downloadPromises = thumbnailData.frames.map(async (frame) => {
            try {
                const response = await fetch(frame.url)
                if (!response.ok) throw new Error(`Failed to fetch ${frame.url}`)

                const blob = await response.blob()
                const fileName = `thumbnail_${frame.timeSec.toFixed(1)}s.jpg`

                zip.file(fileName, blob)
            } catch (error) {
                console.error(`Failed to download thumbnail at ${frame.timeSec}s:`, error)
            }
        })

        await Promise.all(downloadPromises)

        // Generate ZIP blob
        const zipBlob = await zip.generateAsync({ type: 'blob' })

        // Convert blob to buffer for response
        const buffer = Buffer.from(await zipBlob.arrayBuffer())

        // Return ZIP file
        return new NextResponse(buffer, {
            headers: {
                'Content-Type': 'application/zip',
                'Content-Disposition': `attachment; filename="ephyra-thumbnails-${analysisId}.zip"`,
                'Content-Length': buffer.length.toString()
            }
        })

    } catch (error) {
        console.error('Thumbnail download error:', error)
        return NextResponse.json(
            { error: 'Failed to generate thumbnail ZIP' },
            { status: 500 }
        )
    }
}