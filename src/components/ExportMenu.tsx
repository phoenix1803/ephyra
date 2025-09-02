'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Download, FileText, File, Image, Package } from 'lucide-react'
import { ExportUtils } from '@/lib/export-utils'

interface ExportMenuProps {
    data: {
        title: string
        transcript: Array<{ start: number; end: number; text: string }>
        summary: {
            brief: string
            standard: string
            deep: string
        }
        chapters: Array<{ startSec: number; endSec: number; title: string; summary?: string }>
        tags: string[]
        thumbnails: Array<{ timeSec: number; url: string }>
    }
    className?: string
}

export default function ExportMenu({ data, className = '' }: ExportMenuProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [isExporting, setIsExporting] = useState<string | null>(null)

    const exportOptions = [
        {
            id: 'txt',
            label: 'Transcript (TXT)',
            icon: FileText,
            description: 'Plain text with timestamps',
            action: () => exportTranscriptTXT()
        },
        {
            id: 'srt',
            label: 'Subtitles (SRT)',
            icon: FileText,
            description: 'Standard subtitle format',
            action: () => exportTranscriptSRT()
        },
        {
            id: 'pdf',
            label: 'Full Report (PDF)',
            icon: File,
            description: 'Complete analysis report',
            action: () => exportPDF()
        },
        {
            id: 'json',
            label: 'Raw Data (JSON)',
            icon: Package,
            description: 'Structured data export',
            action: () => exportJSON()
        },
        {
            id: 'thumbnails',
            label: 'Thumbnails (ZIP)',
            icon: Image,
            description: 'All video thumbnails',
            action: () => exportThumbnails()
        }
    ]

    const exportTranscriptTXT = async () => {
        setIsExporting('txt')
        try {
            const content = ExportUtils.exportTranscriptTXT(data)
            const filename = `${data.title.replace(/[^a-z0-9]/gi, '_')}_transcript.txt`
            ExportUtils.downloadFile(content, filename, 'text/plain')
        } catch (error) {
            console.error('Export failed:', error)
        } finally {
            setIsExporting(null)
        }
    }

    const exportTranscriptSRT = async () => {
        setIsExporting('srt')
        try {
            const content = ExportUtils.exportTranscriptSRT(data)
            const filename = `${data.title.replace(/[^a-z0-9]/gi, '_')}_subtitles.srt`
            ExportUtils.downloadFile(content, filename, 'text/plain')
        } catch (error) {
            console.error('Export failed:', error)
        } finally {
            setIsExporting(null)
        }
    }

    const exportPDF = async () => {
        setIsExporting('pdf')
        try {
            const blob = await ExportUtils.exportPDF(data)
            const filename = `${data.title.replace(/[^a-z0-9]/gi, '_')}_report.pdf`
            ExportUtils.downloadFile(blob, filename, 'application/pdf')
        } catch (error) {
            console.error('Export failed:', error)
        } finally {
            setIsExporting(null)
        }
    }

    const exportJSON = async () => {
        setIsExporting('json')
        try {
            const content = ExportUtils.exportJSON(data)
            const filename = `${data.title.replace(/[^a-z0-9]/gi, '_')}_data.json`
            ExportUtils.downloadFile(content, filename, 'application/json')
        } catch (error) {
            console.error('Export failed:', error)
        } finally {
            setIsExporting(null)
        }
    }

    const exportThumbnails = async () => {
        setIsExporting('thumbnails')
        try {
            const blob = await ExportUtils.exportThumbnailsZIP(data.thumbnails)
            const filename = `${data.title.replace(/[^a-z0-9]/gi, '_')}_thumbnails.zip`
            ExportUtils.downloadFile(blob, filename, 'application/zip')
        } catch (error) {
            console.error('Export failed:', error)
        } finally {
            setIsExporting(null)
        }
    }

    return (
        <div className={`relative ${className}`}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
            >
                <Download size={16} />
                Export
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Backdrop */}
                        <div
                            className="fixed inset-0 z-40"
                            onClick={() => setIsOpen(false)}
                        />

                        {/* Menu */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: -10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -10 }}
                            className="absolute right-0 top-full mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50"
                        >
                            <div className="p-2">
                                {exportOptions.map((option) => {
                                    const Icon = option.icon
                                    const isLoading = isExporting === option.id

                                    return (
                                        <button
                                            key={option.id}
                                            onClick={option.action}
                                            disabled={isLoading}
                                            className="w-full flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            <div className="flex-shrink-0 mt-0.5">
                                                {isLoading ? (
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900" />
                                                ) : (
                                                    <Icon size={16} className="text-gray-600" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="font-medium text-gray-900 text-sm">
                                                    {option.label}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-0.5">
                                                    {option.description}
                                                </div>
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    )
}