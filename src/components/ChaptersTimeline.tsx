'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronRight, Play, Copy } from 'lucide-react'
import ExportMenu from './ExportMenu'

interface Chapter {
    startSec: number
    endSec: number
    title: string
    summary?: string
    keyQuotes?: string[]
}

interface ChaptersTimelineProps {
    chapters: Chapter[]
    onSeek?: (timestamp: number) => void
    currentTime?: number
    analysisId?: string
}

export default function ChaptersTimeline({ chapters, onSeek, currentTime = 0, analysisId }: ChaptersTimelineProps) {
    const [expandedChapter, setExpandedChapter] = useState<number | null>(null)

    const formatTimestamp = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = Math.floor(seconds % 60)
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    const formatDuration = (startSec: number, endSec: number) => {
        const duration = endSec - startSec
        const mins = Math.floor(duration / 60)
        const secs = Math.floor(duration % 60)
        return `${mins}m ${secs}s`
    }

    const isCurrentChapter = (chapter: Chapter) => {
        return currentTime >= chapter.startSec && currentTime <= chapter.endSec
    }

    const handleCopyChapter = (chapter: Chapter) => {
        const content = `${chapter.title}\n\n${chapter.summary || ''}\n\nKey Quotes:\n${chapter.keyQuotes?.map(quote => `• ${quote}`).join('\n') || 'None'}`
        navigator.clipboard.writeText(content)
    }

    const handleCopyTimestamps = () => {
        const timestamps = chapters.map(chapter =>
            `${formatTimestamp(chapter.startSec)} - ${chapter.title}`
        ).join('\n')
        navigator.clipboard.writeText(timestamps)
    }

    return (
        <div className="bg-white border border-primary-gray rounded-2xl overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-primary-gray">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-xl font-semibold text-foreground">Chapters</h3>
                        <p className="text-sm text-primary-gray mt-1">
                            {chapters.length} chapters • Click to jump to timestamp
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleCopyTimestamps}
                            className="p-2 text-primary-gray hover:text-foreground transition-colors"
                            title="Copy all timestamps"
                        >
                            <Copy size={18} />
                        </button>
                        {analysisId && (
                            <ExportMenu
                                analysisId={analysisId}
                                availableTypes={['chapters']}
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* Timeline */}
            <div className="p-6">
                <div className="space-y-4">
                    {chapters.map((chapter, index) => (
                        <div key={index} className="relative">
                            {/* Timeline line */}
                            {index < chapters.length - 1 && (
                                <div className="absolute left-6 top-12 w-px h-8 bg-primary-gray/30" />
                            )}

                            {/* Chapter item */}
                            <div className={`relative flex gap-4 p-4 rounded-xl transition-all cursor-pointer ${isCurrentChapter(chapter)
                                ? 'bg-foreground/5 border border-foreground/20'
                                : 'hover:bg-primary-gray/5'
                                }`}>
                                {/* Timeline dot */}
                                <div className={`flex-shrink-0 w-3 h-3 rounded-full mt-1 ${isCurrentChapter(chapter)
                                    ? 'bg-foreground'
                                    : 'bg-primary-gray/50'
                                    }`} />

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div
                                        className="flex items-start justify-between"
                                        onClick={() => onSeek?.(chapter.startSec)}
                                    >
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-sm font-mono text-primary-gray">
                                                    {formatTimestamp(chapter.startSec)}
                                                </span>
                                                <span className="text-xs text-primary-gray">
                                                    ({formatDuration(chapter.startSec, chapter.endSec)})
                                                </span>
                                                {isCurrentChapter(chapter) && (
                                                    <Play size={12} className="text-foreground" />
                                                )}
                                            </div>
                                            <h4 className="font-medium text-foreground hover:text-foreground/80 transition-colors">
                                                {chapter.title}
                                            </h4>
                                        </div>

                                        {/* Expand/collapse button */}
                                        {(chapter.summary || chapter.keyQuotes?.length) && (
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleCopyChapter(chapter)
                                                    }}
                                                    className="p-1 text-primary-gray hover:text-foreground transition-colors"
                                                    title="Copy chapter"
                                                >
                                                    <Copy size={14} />
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        setExpandedChapter(expandedChapter === index ? null : index)
                                                    }}
                                                    className="p-1 text-primary-gray hover:text-foreground transition-colors"
                                                >
                                                    {expandedChapter === index ? (
                                                        <ChevronDown size={16} />
                                                    ) : (
                                                        <ChevronRight size={16} />
                                                    )}
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Expanded content */}
                                    <AnimatePresence>
                                        {expandedChapter === index && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="mt-3 pt-3 border-t border-primary-gray/20"
                                            >
                                                {chapter.summary && (
                                                    <div className="mb-3">
                                                        <h5 className="text-sm font-medium text-foreground mb-1">Summary</h5>
                                                        <p className="text-sm text-primary-gray leading-relaxed">
                                                            {chapter.summary}
                                                        </p>
                                                    </div>
                                                )}

                                                {chapter.keyQuotes && chapter.keyQuotes.length > 0 && (
                                                    <div>
                                                        <h5 className="text-sm font-medium text-foreground mb-2">Key Quotes</h5>
                                                        <div className="space-y-2">
                                                            {chapter.keyQuotes.map((quote, quoteIndex) => (
                                                                <blockquote
                                                                    key={quoteIndex}
                                                                    className="text-sm text-primary-gray italic border-l-2 border-primary-gray/30 pl-3"
                                                                >
                                                                    "{quote}"
                                                                </blockquote>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {chapters.length === 0 && (
                    <div className="text-center py-8 text-primary-gray">
                        No chapters available
                    </div>
                )}
            </div>
        </div>
    )
}