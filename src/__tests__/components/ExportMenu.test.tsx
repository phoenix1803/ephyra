import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Mock the ExportUtils before importing the component
const mockExportUtils = {
    exportTranscriptTXT: jest.fn(() => 'mocked txt content'),
    exportTranscriptSRT: jest.fn(() => 'mocked srt content'),
    exportJSON: jest.fn(() => 'mocked json content'),
    exportPDF: jest.fn(() => Promise.resolve(new Blob(['pdf'], { type: 'application/pdf' }))),
    exportThumbnailsZIP: jest.fn(() => Promise.resolve(new Blob(['zip'], { type: 'application/zip' }))),
    downloadFile: jest.fn()
}

jest.mock('@/lib/export-utils', () => ({
    ExportUtils: mockExportUtils
}))

import ExportMenu from '@/components/ExportMenu'

const mockData = {
    title: 'Test Video',
    transcript: [
        { start: 0, end: 5, text: 'Hello world' }
    ],
    summary: {
        brief: 'Brief summary',
        standard: 'Standard summary',
        deep: 'Deep analysis'
    },
    chapters: [
        { startSec: 0, endSec: 30, title: 'Introduction', summary: 'Intro chapter' }
    ],
    tags: ['test', 'video'],
    thumbnails: [
        { timeSec: 5, url: 'http://example.com/thumb1.jpg' }
    ]
}

describe('ExportMenu', () => {
    const user = userEvent.setup()

    beforeEach(() => {
        jest.clearAllMocks()
    })

    it('renders export button', () => {
        render(<ExportMenu data={mockData} />)
        expect(screen.getByText('Export')).toBeInTheDocument()
    })

    it('opens menu when export button is clicked', async () => {
        render(<ExportMenu data={mockData} />)

        await user.click(screen.getByText('Export'))

        expect(screen.getByText('Transcript (TXT)')).toBeInTheDocument()
        expect(screen.getByText('Subtitles (SRT)')).toBeInTheDocument()
        expect(screen.getByText('Full Report (PDF)')).toBeInTheDocument()
        expect(screen.getByText('Raw Data (JSON)')).toBeInTheDocument()
        expect(screen.getByText('Thumbnails (ZIP)')).toBeInTheDocument()
    })

    it('closes menu when clicking outside', async () => {
        render(<ExportMenu data={mockData} />)

        await user.click(screen.getByText('Export'))
        expect(screen.getByText('Transcript (TXT)')).toBeInTheDocument()

        // Click outside (on document body)
        fireEvent.click(document.body)

        await waitFor(() => {
            expect(screen.queryByText('Transcript (TXT)')).not.toBeInTheDocument()
        })
    })

    it('exports TXT when TXT option is clicked', async () => {
        render(<ExportMenu data={mockData} />)

        await user.click(screen.getByText('Export'))
        await user.click(screen.getByText('Transcript (TXT)'))

        expect(mockExportUtils.exportTranscriptTXT).toHaveBeenCalledWith(mockData)
        expect(mockExportUtils.downloadFile).toHaveBeenCalledWith(
            'mocked txt content',
            'Test_Video_transcript.txt',
            'text/plain'
        )
    })

    it('exports SRT when SRT option is clicked', async () => {
        render(<ExportMenu data={mockData} />)

        await user.click(screen.getByText('Export'))
        await user.click(screen.getByText('Subtitles (SRT)'))

        expect(mockExportUtils.exportTranscriptSRT).toHaveBeenCalledWith(mockData)
        expect(mockExportUtils.downloadFile).toHaveBeenCalledWith(
            'mocked srt content',
            'Test_Video_subtitles.srt',
            'text/plain'
        )
    })

    it('exports JSON when JSON option is clicked', async () => {
        render(<ExportMenu data={mockData} />)

        await user.click(screen.getByText('Export'))
        await user.click(screen.getByText('Raw Data (JSON)'))

        expect(mockExportUtils.exportJSON).toHaveBeenCalledWith(mockData)
        expect(mockExportUtils.downloadFile).toHaveBeenCalledWith(
            'mocked json content',
            'Test_Video_data.json',
            'application/json'
        )
    })

    it('exports PDF when PDF option is clicked', async () => {
        render(<ExportMenu data={mockData} />)

        await user.click(screen.getByText('Export'))
        await user.click(screen.getByText('Full Report (PDF)'))

        await waitFor(() => {
            expect(mockExportUtils.exportPDF).toHaveBeenCalledWith(mockData)
        })
    })

    it('exports thumbnails when ZIP option is clicked', async () => {
        render(<ExportMenu data={mockData} />)

        await user.click(screen.getByText('Export'))
        await user.click(screen.getByText('Thumbnails (ZIP)'))

        await waitFor(() => {
            expect(mockExportUtils.exportThumbnailsZIP).toHaveBeenCalledWith(mockData.thumbnails)
        })
    })

    it('handles export errors gracefully', async () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation()
        mockExportUtils.exportTranscriptTXT.mockImplementation(() => {
            throw new Error('Export failed')
        })

        render(<ExportMenu data={mockData} />)

        await user.click(screen.getByText('Export'))
        await user.click(screen.getByText('Transcript (TXT)'))

        expect(consoleSpy).toHaveBeenCalledWith('Export failed:', expect.any(Error))

        consoleSpy.mockRestore()
    })
})