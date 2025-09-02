'use client'

import { motion } from 'framer-motion'
import { useState } from 'react'
import TranscriptPanel from './TranscriptPanel'
import SummaryTabs from './SummaryTabs'
import ChaptersTimeline from './ChaptersTimeline'
import ClassificationCard from './ClassificationCard'
import ThumbnailGrid from './ThumbnailGrid'
import VideoPlayer from './VideoPlayer'
import ExportMenu from './ExportMenu'
import ShareDialog from './ShareDialog'

interface AnalysisResult {
    id: string
    source: 'youtube' | 'upload'
    videoUrl?: string
    youtubeId?: string
    transcript: Array<{
        start: number
        end: number
        text: string
        confidence?: number
    }>
    summary: {
        brief: string
        standard: string
        deep: string
    }
    chapters: Array<{
        startSec: number
        endSec: number
        title: string
        summary?: string
        keyQuotes?: string[]
    }>
    tags: string[]
    classification: {
        topics: string[]
        contentType: string
        safety: {
            nsfw: number
            violence: number
            toxicity: number
        }
        sentiment: number
        entities: string[]
    }
    thumbnails?: Array<{
        timeSec: number
        url: string
        previewUrl?: string
    }>
}

interface ResultsAreaProps {
    result: AnalysisResult
}

export default function ResultsArea({ result }: ResultsAreaProps) {
    const [currentTime, setCurrentTime] = useState(0)
    const [highlightedSegment, setHighlightedSegment] = useState<number | undefined>()
    const [showShareDialog, setShowShareDialog] = useState(false)

    const handleSeek = (timestamp: number) => {
        setCurrentTime(timestamp)
        // The VideoPlayer component will handle the actual seeking
    }

    const handleTranscriptHighlight = (segmentIndex: number) => {
        setHighlightedSegment(segmentIndex)
    }
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    }

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
    }

    const handleDownloadThumbnails = async () => {
        try {
            const response = await fetch(`/api/export/${result.id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    type: 'thumbnails',
                    format: 'zip'
                })
            })

            if (!response.ok) throw new Error('Download failed')

            const blob = await response.blob()
            const url = URL.createObjectURL(blob)

            // Extract filename from Content-Disposition header
            const contentDisposition = response.headers.get('Content-Disposition')
            const filenameMatch = contentDisposition?.match(/filename="(.+)"/)
            const filename = filenameMatch?.[1] || `ephyra-thumbnails-${result.id}.zip`

            const a = document.createElement('a')
            a.href = url
            a.download = filename
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)

            URL.revokeObjectURL(url)
        } catch (error) {
            console.error('Failed to download thumbnails:', error)
        }
    }

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-6"
        >
            {/* Video Player */}
            <motion.div variants={itemVariants}>
                <VideoPlayer
                    source={result.source}
                    videoUrl={result.videoUrl}
                    youtubeId={result.youtubeId}
                    chapters={result.chapters}
                    transcript={result.transcript}
                    onTranscriptHighlight={handleTranscriptHighlight}
                />
            </motion.div>

            {/* Summary */}
            <motion.div variants={itemVariants}>
                <SummaryTabs
                    summary={result.summary}
                    tags={result.tags}
                    classification={{
                        contentType: result.classification.contentType,
                        safety: result.classification.safety
                    }}
                    analysisId={result.id}
                />
            </motion.div>

            {/* Global Export and Share Menu */}
            <motion.div variants={itemVariants} className="flex justify-center">
                <div className="bg-white border border-primary-gray rounded-2xl p-6">
                    <div className="text-center mb-4">
                        <h3 className="text-lg font-semibold text-foreground mb-2">Export & Share</h3>
                        <p className="text-sm text-primary-gray">Download or share your complete analysis</p>
                    </div>
                    <div className="flex items-center justify-center gap-4">
                        <ExportMenu
                            analysisId={result.id}
                            availableTypes={[
                                'transcript',
                                'summary',
                                'chapters',
                                ...(result.thumbnails && result.thumbnails.length > 0 ? ['thumbnails' as const] : []),
                                'complete'
                            ]}
                        />
                        <button
                            onClick={() => setShowShareDialog(true)}
                            className="flex items-center gap-2 px-4 py-2 border border-primary-gray text-foreground rounded-lg hover:bg-primary-gray/5 transition-colors"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                                <polyline points="16,6 12,2 8,6" />
                                <line x1="12" y1="2" x2="12" y2="15" />
                            </svg>
                            Share
                        </button>
                    </div>
                </div>
            </motion.div>

            {/* Chapters */}
            {result.chapters.length > 0 && (
                <motion.div variants={itemVariants}>
                    <ChaptersTimeline
                        chapters={result.chapters}
                        onSeek={handleSeek}
                        currentTime={currentTime}
                        analysisId={result.id}
                    />
                </motion.div>
            )}

            {/* Thumbnails */}
            {result.thumbnails && result.thumbnails.length > 0 && (
                <motion.div variants={itemVariants}>
                    <ThumbnailGrid
                        thumbnails={result.thumbnails}
                        onSeek={handleSeek}
                        onDownloadZip={handleDownloadThumbnails}
                        currentTime={currentTime}
                    />
                </motion.div>
            )}

            {/* Transcript */}
            <motion.div variants={itemVariants}>
                <TranscriptPanel
                    segments={result.transcript}
                    onSeek={handleSeek}
                    chapters={result.chapters}
                    currentTime={currentTime}
                    highlightedSegment={highlightedSegment}
                    analysisId={result.id}
                />
            </motion.div>

            {/* Classification */}
            <motion.div variants={itemVariants}>
                <ClassificationCard classification={result.classification} />
            </motion.div>

            {/* Share Dialog */}
            <ShareDialog
                analysisId={result.id}
                isOpen={showShareDialog}
                onClose={() => setShowShareDialog(false)}
            />
        </motion.div>
    )
}