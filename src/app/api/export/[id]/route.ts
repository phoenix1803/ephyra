import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { ExportUtils } from '@/lib/export-utils'

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const supabase = createClient()
        const { id: analysisId } = await params
        const { format, type } = await request.json()

        // Validate format and type
        const validFormats = ['txt', 'srt', 'pdf', 'json', 'md', 'csv', 'zip']
        const validTypes = ['transcript', 'summary', 'chapters', 'thumbnails', 'complete']

        if (!validFormats.includes(format) || !validTypes.includes(type)) {
            return NextResponse.json(
                { error: 'Invalid format or type' },
                { status: 400 }
            )
        }

        // Get analysis data
        const { data: analysis, error: analysisError } = await supabase
            .from('analyses')
            .select('title, url')
            .eq('id', analysisId)
            .single()

        if (analysisError || !analysis) {
            return NextResponse.json(
                { error: 'Analysis not found' },
                { status: 404 }
            )
        }

        // Get artifacts
        const { data: artifacts, error: artifactsError } = await supabase
            .from('artifacts')
            .select('type, payload')
            .eq('analysis_id', analysisId)

        if (artifactsError) {
            return NextResponse.json(
                { error: 'Failed to fetch analysis data' },
                { status: 500 }
            )
        }

        // Organize artifacts by type
        const artifactMap = new Map()
        artifacts?.forEach(artifact => {
            artifactMap.set(artifact.type, artifact.payload)
        })

        const transcript = artifactMap.get('transcript')?.segments || []
        const summary = artifactMap.get('summary') || { brief: '', standard: '', deep: '' }
        const chapters = artifactMap.get('chapters') || []
        const thumbnails = artifactMap.get('thumbnails') || []
        const classification = artifactMap.get('classification') || {}

        // Generate export based on type and format
        let content: string | Blob
        let mimeType: string
        let filename: string

        switch (type) {
            case 'transcript':
                if (format === 'txt') {
                    content = ExportUtils.exportTranscriptTXT(transcript, analysis.title)
                    mimeType = 'text/plain'
                    filename = ExportUtils.generateFilename(analysis.title, 'transcript', 'txt')
                } else if (format === 'srt') {
                    content = ExportUtils.exportTranscriptSRT(transcript)
                    mimeType = 'application/x-subrip'
                    filename = ExportUtils.generateFilename(analysis.title, 'transcript', 'srt')
                } else {
                    return NextResponse.json(
                        { error: 'Invalid format for transcript' },
                        { status: 400 }
                    )
                }
                break

            case 'chapters':
                if (format === 'md') {
                    content = ExportUtils.exportChaptersMD(chapters, analysis.title)
                    mimeType = 'text/markdown'
                    filename = ExportUtils.generateFilename(analysis.title, 'chapters', 'md')
                } else if (format === 'csv') {
                    content = ExportUtils.exportChaptersCSV(chapters)
                    mimeType = 'text/csv'
                    filename = ExportUtils.generateFilename(analysis.title, 'chapters', 'csv')
                } else {
                    return NextResponse.json(
                        { error: 'Invalid format for chapters' },
                        { status: 400 }
                    )
                }
                break

            case 'summary':
                if (format === 'txt') {
                    content = `${analysis.title || 'Video Analysis'}\n${'='.repeat((analysis.title || 'Video Analysis').length)}\n\n${summary.standard}`
                    mimeType = 'text/plain'
                    filename = ExportUtils.generateFilename(analysis.title, 'summary', 'txt')
                } else {
                    return NextResponse.json(
                        { error: 'Invalid format for summary' },
                        { status: 400 }
                    )
                }
                break

            case 'thumbnails':
                if (format === 'zip') {
                    content = await ExportUtils.exportThumbnailsZip(thumbnails, analysis.title)
                    mimeType = 'application/zip'
                    filename = ExportUtils.generateFilename(analysis.title, 'thumbnails', 'zip')
                } else {
                    return NextResponse.json(
                        { error: 'Invalid format for thumbnails' },
                        { status: 400 }
                    )
                }
                break

            case 'complete':
                const analysisData = {
                    title: analysis.title,
                    transcript,
                    summary,
                    chapters,
                    thumbnails,
                    tags: classification.tags || [],
                    classification
                }

                if (format === 'pdf') {
                    content = await ExportUtils.exportAnalysisPDF(analysisData)
                    mimeType = 'application/pdf'
                    filename = ExportUtils.generateFilename(analysis.title, 'complete', 'pdf')
                } else if (format === 'json') {
                    content = ExportUtils.exportAnalysisJSON(analysisData)
                    mimeType = 'application/json'
                    filename = ExportUtils.generateFilename(analysis.title, 'complete', 'json')
                } else {
                    return NextResponse.json(
                        { error: 'Invalid format for complete export' },
                        { status: 400 }
                    )
                }
                break

            default:
                return NextResponse.json(
                    { error: 'Invalid export type' },
                    { status: 400 }
                )
        }

        // Convert content to buffer if it's a string
        const buffer = content instanceof Blob
            ? Buffer.from(await content.arrayBuffer())
            : Buffer.from(content, 'utf-8')

        // Return file
        return new NextResponse(buffer, {
            headers: {
                'Content-Type': mimeType,
                'Content-Disposition': `attachment; filename="${filename}"`,
                'Content-Length': buffer.length.toString()
            }
        })

    } catch (error) {
        console.error('Export error:', error)
        return NextResponse.json(
            { error: 'Failed to generate export' },
            { status: 500 }
        )
    }
}