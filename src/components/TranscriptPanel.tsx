'use client'

import { useState } from 'react'
import { Search, ChevronDown, ChevronUp, Copy } from 'lucide-react'
import ExportMenu from './ExportMenu'
import { motion, AnimatePresence } from 'framer-motion'

interface TranscriptSegment {
    start: number
    end: number
    text: string
    confidence?: number
}

interface TranscriptPanelProps {
    segments: TranscriptSegment[]
    onSeek?: (timestamp: number) => void
    chapters?: Array<{ startSec: number; endSec: number; title: string }>
    currentTime?: number
    highlightedSegment?: number
    analysisId?: string
}

export default function TranscriptPanel({
    segments,
    onSeek,
    chapters,
    currentTime = 0,
    highlightedSegment,
    analysisId
}: TranscriptPanelProps) {
    const [isExpanded, setIsExpanded] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedChapter, setSelectedChapter] = useState<string>('all')

    // Filter segments based on search and chapter
    const filteredSegments = segments.filter(segment => {
        const matchesSearch = searchQuery === '' ||
            segment.text.toLowerCase().includes(searchQuery.toLowerCase())

        const matchesChapter = selectedChapter === 'all' ||
            (chapters && chapters.some(chapter =>
                chapter.title === selectedChapter &&
                segment.start >= chapter.startSec &&
                segment.start <= chapter.endSec
            ))

        return matchesSearch && matchesChapter
    })

    const handleCopyTranscript = () => {
        const fullTranscript = segments.map(segment => segment.text).join(' ')
        navigator.clipboard.writeText(fullTranscript)
    }

    const formatTimestamp = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = Math.floor(seconds % 60)
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    const highlightText = (text: string, query: string) => {
        if (!query) return text

        const regex = new RegExp(`(${query})`, 'gi')
        const parts = text.split(regex)

        return parts.map((part, index) =>
            regex.test(part) ? (
                <mark key={index} className="bg-foreground text-background px-1 rounded">
                    {part}
                </mark>
            ) : part
        )
    }

    return (
        <div className="bg-white border border-primary-gray rounded-2xl overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-primary-gray">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <h3 className="text-xl font-semibold text-foreground">Transcript</h3>
                        <span className="text-sm text-primary-gray">
                            {segments.length} segments
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleCopyTranscript}
                            className="p-2 text-primary-gray hover:text-foreground transition-colors"
                            title="Copy full transcript"
                        >
                            <Copy size={18} />
                        </button>
                        {analysisId && (
                            <ExportMenu
                                analysisId={analysisId}
                                availableTypes={['transcript']}
                            />
                        )}
                        <button
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="p-2 text-primary-gray hover:text-foreground transition-colors"
                        >
                            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                        </button>
                    </div>
                </div>

                {/* Search and filters */}
                <AnimatePresence>
                    {isExpanded && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 space-y-4"
                        >
                            {/* Search bar */}
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-primary-gray" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search transcript..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 border border-primary-gray rounded-lg focus:border-foreground outline-none"
                                />
                            </div>

                            {/* Chapter filter */}
                            {chapters && chapters.length > 0 && (
                                <select
                                    value={selectedChapter}
                                    onChange={(e) => setSelectedChapter(e.target.value)}
                                    className="w-full px-3 py-2 border border-primary-gray rounded-lg focus:border-foreground outline-none"
                                >
                                    <option value="all">All chapters</option>
                                    {chapters.map((chapter, index) => (
                                        <option key={index} value={chapter.title}>
                                            {chapter.title}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Content */}
            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="max-h-96 overflow-y-auto"
                    >
                        {filteredSegments.length > 0 ? (
                            <div className="p-4 space-y-2">
                                {filteredSegments.map((segment, index) => {
                                    const originalIndex = segments.indexOf(segment)
                                    const isCurrentSegment = currentTime >= segment.start && currentTime <= segment.end
                                    const isHighlighted = highlightedSegment === originalIndex

                                    return (
                                        <div
                                            key={index}
                                            className={`flex gap-4 p-3 rounded-lg cursor-pointer transition-all ${isCurrentSegment || isHighlighted
                                                ? 'bg-foreground/10 border-l-2 border-foreground'
                                                : 'hover:bg-primary-gray/10'
                                                }`}
                                            onClick={() => onSeek?.(segment.start)}
                                        >
                                            <span className={`text-sm font-mono min-w-[60px] ${isCurrentSegment || isHighlighted
                                                ? 'text-foreground font-medium'
                                                : 'text-primary-gray'
                                                }`}>
                                                {formatTimestamp(segment.start)}
                                            </span>
                                            <p className={`text-sm leading-relaxed ${isCurrentSegment || isHighlighted
                                                ? 'text-foreground font-medium'
                                                : 'text-foreground'
                                                }`}>
                                                {highlightText(segment.text, searchQuery)}
                                            </p>
                                        </div>
                                    )
                                })}
                            </div>
                        ) : (
                            <div className="p-8 text-center text-primary-gray">
                                {searchQuery ? 'No matches found' : 'No transcript available'}
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Collapsed preview */}
            {!isExpanded && segments.length > 0 && (
                <div className="p-4">
                    <p className="text-sm text-primary-gray line-clamp-2">
                        {segments.slice(0, 3).map(s => s.text).join(' ')}...
                    </p>
                </div>
            )}
        </div>
    )
}