// Mock jsPDF to avoid TextEncoder issues
jest.mock('jspdf', () => ({
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
        setFontSize: jest.fn(),
        setFont: jest.fn(),
        splitTextToSize: jest.fn(() => ['line1', 'line2']),
        text: jest.fn(),
        addPage: jest.fn(),
        output: jest.fn(() => new Blob(['pdf'], { type: 'application/pdf' })),
        internal: {
            pageSize: {
                getWidth: jest.fn(() => 210),
                getHeight: jest.fn(() => 297)
            }
        }
    }))
}))

// Mock JSZip
jest.mock('jszip', () => ({
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
        file: jest.fn(),
        generateAsync: jest.fn(() => Promise.resolve(new Blob(['zip'], { type: 'application/zip' })))
    }))
}))

import { ExportUtils } from '@/lib/export-utils'

describe('ExportUtils', () => {
    const mockData = {
        title: 'Test Video',
        transcript: [
            { start: 0, end: 5, text: 'Hello world' },
            { start: 5, end: 10, text: 'This is a test' }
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

    describe('exportTranscriptTXT', () => {
        it('should export transcript as plain text with timestamps', () => {
            const result = ExportUtils.exportTranscriptTXT(mockData)

            expect(result).toContain('Test Video')
            expect(result).toContain('[00:00] Hello world')
            expect(result).toContain('[00:05] This is a test')
        })
    })

    describe('exportTranscriptSRT', () => {
        it('should export transcript as SRT format', () => {
            const result = ExportUtils.exportTranscriptSRT(mockData)

            expect(result).toContain('1')
            expect(result).toContain('00:00:00,000 --> 00:00:05,000')
            expect(result).toContain('Hello world')
            expect(result).toContain('2')
            expect(result).toContain('00:00:05,000 --> 00:00:10,000')
            expect(result).toContain('This is a test')
        })
    })

    describe('exportJSON', () => {
        it('should export data as formatted JSON', () => {
            const result = ExportUtils.exportJSON(mockData)
            const parsed = JSON.parse(result)

            expect(parsed.title).toBe('Test Video')
            expect(parsed.transcript).toHaveLength(2)
            expect(parsed.summary.brief).toBe('Brief summary')
        })
    })
})