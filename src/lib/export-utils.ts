import jsPDF from 'jspdf'
import JSZip from 'jszip'

interface TranscriptSegment {
    start: number
    end: number
    text: string
}

interface Chapter {
    startSec: number
    endSec: number
    title: string
    summary?: string
}

interface ExportData {
    title: string
    transcript: TranscriptSegment[]
    summary: {
        brief: string
        standard: string
        deep: string
    }
    chapters: Chapter[]
    tags: string[]
    thumbnails: Array<{ timeSec: number; url: string }>
}

export class ExportUtils {
    /**
     * Export transcript as plain text
     */
    static exportTranscriptTXT(data: ExportData): string {
        let content = `${data.title}\n`
        content += '='.repeat(data.title.length) + '\n\n'

        data.transcript.forEach(segment => {
            const timestamp = this.formatTimestamp(segment.start)
            content += `[${timestamp}] ${segment.text}\n`
        })

        return content
    }

    /**
     * Export transcript as SRT subtitle file
     */
    static exportTranscriptSRT(data: ExportData): string {
        let content = ''

        data.transcript.forEach((segment, index) => {
            const startTime = this.formatSRTTimestamp(segment.start)
            const endTime = this.formatSRTTimestamp(segment.end)

            content += `${index + 1}\n`
            content += `${startTime} --> ${endTime}\n`
            content += `${segment.text}\n\n`
        })

        return content
    }

    /**
     * Export complete analysis as JSON
     */
    static exportJSON(data: ExportData): string {
        return JSON.stringify(data, null, 2)
    }

    /**
     * Generate PDF report
     */
    static async exportPDF(data: ExportData): Promise<Blob> {
        const pdf = new jsPDF()
        const pageWidth = pdf.internal.pageSize.getWidth()
        const margin = 20
        const lineHeight = 7
        let yPosition = margin

        // Helper function to add text with word wrapping
        const addText = (text: string, fontSize = 12, isBold = false) => {
            pdf.setFontSize(fontSize)
            if (isBold) {
                pdf.setFont('helvetica', 'bold')
            } else {
                pdf.setFont('helvetica', 'normal')
            }

            const lines = pdf.splitTextToSize(text, pageWidth - 2 * margin)

            lines.forEach((line: string) => {
                if (yPosition > pdf.internal.pageSize.getHeight() - margin) {
                    pdf.addPage()
                    yPosition = margin
                }
                pdf.text(line, margin, yPosition)
                yPosition += lineHeight
            })

            yPosition += 5 // Extra spacing after sections
        }

        // Title
        addText(data.title, 18, true)
        yPosition += 10

        // Summary sections
        addText('BRIEF SUMMARY', 14, true)
        addText(data.summary.brief)

        addText('DETAILED SUMMARY', 14, true)
        addText(data.summary.standard)

        if (data.summary.deep) {
            addText('DEEP ANALYSIS', 14, true)
            addText(data.summary.deep)
        }

        // Tags
        if (data.tags.length > 0) {
            addText('TAGS', 14, true)
            addText(data.tags.join(', '))
        }

        // Chapters
        if (data.chapters.length > 0) {
            addText('CHAPTERS', 14, true)
            data.chapters.forEach((chapter, index) => {
                const timestamp = this.formatTimestamp(chapter.startSec)
                addText(`${index + 1}. [${timestamp}] ${chapter.title}`, 12, true)
                if (chapter.summary) {
                    addText(chapter.summary)
                }
            })
        }

        // Transcript
        addText('FULL TRANSCRIPT', 14, true)
        data.transcript.forEach(segment => {
            const timestamp = this.formatTimestamp(segment.start)
            addText(`[${timestamp}] ${segment.text}`, 10)
        })

        return pdf.output('blob')
    }

    /**
     * Create ZIP archive with thumbnails
     */
    static async exportThumbnailsZIP(thumbnails: Array<{ timeSec: number; url: string }>): Promise<Blob> {
        const zip = new JSZip()

        for (const thumbnail of thumbnails) {
            try {
                const response = await fetch(thumbnail.url)
                const blob = await response.blob()
                const timestamp = this.formatTimestamp(thumbnail.timeSec).replace(':', '-')
                zip.file(`thumbnail_${timestamp}.jpg`, blob)
            } catch (error) {
                console.error(`Failed to fetch thumbnail: ${thumbnail.url}`, error)
            }
        }

        return await zip.generateAsync({ type: 'blob' })
    }

    /**
     * Download file with given content and filename
     */
    static downloadFile(content: string | Blob, filename: string, mimeType = 'text/plain') {
        const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType })
        const url = URL.createObjectURL(blob)

        const link = document.createElement('a')
        link.href = url
        link.download = filename
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)

        URL.revokeObjectURL(url)
    }

    /**
     * Format seconds to MM:SS timestamp
     */
    private static formatTimestamp(seconds: number): string {
        const mins = Math.floor(seconds / 60)
        const secs = Math.floor(seconds % 60)
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }

    /**
     * Format seconds to SRT timestamp (HH:MM:SS,mmm)
     */
    private static formatSRTTimestamp(seconds: number): string {
        const hours = Math.floor(seconds / 3600)
        const mins = Math.floor((seconds % 3600) / 60)
        const secs = Math.floor(seconds % 60)
        const ms = Math.floor((seconds % 1) * 1000)

        return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`
    }
}