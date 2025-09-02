'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronUp, Play, FileText, Hash, Image, Download } from 'lucide-react'
import MobileVideoPlayer from './MobileVideoPlayer'

interface MobileResultsViewProps {
    result: {
        id: string
        title: string
        videoUrl?: string
        youtubeId?: string
        transcript: Array<{ start: number; end: number; text: string }>
        summary: { brief: string; standard: string; deep: string }
        chapters: Array<{ startSec: number; endSec: number; title: string; summary?: string }>
        tags: string[]
        thumbnails: Array<{ timeSec: number; url: string }>
    }
    onSeek?: (time: number) => void
}

type TabType = 'summary' | 'transcript' | 'chapters' | 'thumbnails'

export default function MobileResultsView({ result, onSeek }: MobileResultsViewProps) {
    const [activeTab, setActiveTab] = useState<TabType>('summary')
    const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['brief']))
    const [currentTime, setCurrentTime] = useState(0)

    const toggleSection = (section: string) => {
        const newExpanded = new Set(expandedSections)
        if (newExpanded.has(section)) {
            newExpanded.delete(section)
        } else {
            newExpanded.add(section)
        }
        setExpandedSections(newExpanded)
    }

    const handleSeek = (time: number) => {
        setCurrentTime(time)
        onSeek?.(time)
    }

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = Math.floor(seconds % 60)
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    const tabs = [
        { id: 'summary' as TabType, label: 'Summary', icon: FileText },
        { id: 'transcript' as TabType, label: 'Transcript', icon: FileText },
        { id: 'chapters' as TabType, label: 'Chapters', icon: Hash },
        { id: 'thumbnails' as TabType, label: 'Scenes', icon: Image }
    ]

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Video Player */}
            <div className="bg-black">
                <MobileVideoPlayer
                    src={result.videoUrl}
                    youtubeId={result.youtubeId}
                    currentTime={currentTime}
                    onTimeUpdate={setCurrentTime}
                    onSeek={handleSeek}
                    className="aspect-video w-full"
                />
            </div>

            {/* Title */}
            <div className="bg-white border-b border-gray-200 p-4">
                <h1 className="text-lg font-semibold text-gray-900 line-clamp-2">
                    {result.title}
                </h1>
            </div>

            {/* Tab Navigation */}
            <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
                <div className="flex overflow-x-auto scrollbar-hide">
                    {tabs.map((tab) => {
                        const Icon = tab.icon
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`
                                    flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap
                                    border-b-2 transition-colors flex-shrink-0
                                    ${activeTab === tab.id
                                        ? 'border-blue-500 text-blue-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700'
                                    }
                                `}
                            >
                                <Icon size={16} />
                                {tab.label}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Tab Content */}
            <div className="p-4 space-y-4">
                <AnimatePresence mode="wait">
                    {activeTab === 'summary' && (
                        <motion.div
                            key="summary"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-4"
                        >
                            {/* Brief Summary */}
                            <div className="bg-white rounded-lg border border-gray-200">
                                <button
                                    onClick={() => toggleSection('brief')}
                                    className="w-full flex items-center justify-between p-4 text-left"
                                    aria-expanded={expandedSections.has('brief')}
                                    aria-controls="brief-summary"
                                >
                                    <h3 className="font-medium text-gray-900">Brief Summary</h3>
                                    {expandedSections.has('brief') ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                </button>
                                <AnimatePresence>
                                    {expandedSections.has('brief') && (
                                        <motion.div
                                            id="brief-summary"
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="px-4 pb-4 text-gray-700 text-sm leading-relaxed">
                                                {result.summary.brief}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Standard Summary */}
                            <div className="bg-white rounded-lg border border-gray-200">
                                <button
                                    onClick={() => toggleSection('standard')}
                                    className="w-full flex items-center justify-between p-4 text-left"
                                    aria-expanded={expandedSections.has('standard')}
                                    aria-controls="standard-summary"
                                >
                                    <h3 className="font-medium text-gray-900">Detailed Summary</h3>
                                    {expandedSections.has('standard') ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                </button>
                                <AnimatePresence>
                                    {expandedSections.has('standard') && (
                                        <motion.div
                                            id="standard-summary"
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="px-4 pb-4 text-gray-700 text-sm leading-relaxed">
                                                {result.summary.standard}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Tags */}
                            <div className="bg-white rounded-lg border border-gray-200 p-4">
                                <h3 className="font-medium text-gray-900 mb-3">Tags</h3>
                                <div className="flex flex-wrap gap-2">
                                    {result.tags.map((tag, index) => (
                                        <span
                                            key={index}
                                            className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'transcript' && (
                        <motion.div
                            key="transcript"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-2"
                        >
                            {result.transcript.map((segment, index) => (
                                <div
                                    key={index}
                                    className="bg-white rounded-lg border border-gray-200 p-4"
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs text-gray-500">
                                            {formatTime(segment.start)}
                                        </span>
                                        <button
                                            onClick={() => handleSeek(segment.start)}
                                            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                                            aria-label={`Jump to ${formatTime(segment.start)}`}
                                        >
                                            <Play size={12} />
                                        </button>
                                    </div>
                                    <p className="text-sm text-gray-900 leading-relaxed">
                                        {segment.text}
                                    </p>
                                </div>
                            ))}
                        </motion.div>
                    )}

                    {activeTab === 'chapters' && (
                        <motion.div
                            key="chapters"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-3"
                        >
                            {result.chapters.map((chapter, index) => (
                                <div
                                    key={index}
                                    className="bg-white rounded-lg border border-gray-200 p-4"
                                >
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="flex-1">
                                            <h4 className="font-medium text-gray-900 mb-1">
                                                {chapter.title}
                                            </h4>
                                            <span className="text-xs text-gray-500">
                                                {formatTime(chapter.startSec)} - {formatTime(chapter.endSec)}
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => handleSeek(chapter.startSec)}
                                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                                            aria-label={`Jump to chapter: ${chapter.title}`}
                                        >
                                            <Play size={16} />
                                        </button>
                                    </div>
                                    {chapter.summary && (
                                        <p className="text-sm text-gray-700 leading-relaxed">
                                            {chapter.summary}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </motion.div>
                    )}

                    {activeTab === 'thumbnails' && (
                        <motion.div
                            key="thumbnails"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="grid grid-cols-2 gap-3"
                        >
                            {result.thumbnails.map((thumbnail, index) => (
                                <button
                                    key={index}
                                    onClick={() => handleSeek(thumbnail.timeSec)}
                                    className="relative bg-white rounded-lg border border-gray-200 overflow-hidden hover:border-blue-300 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    aria-label={`Jump to ${formatTime(thumbnail.timeSec)}`}
                                >
                                    <div className="aspect-video bg-gray-100">
                                        <img
                                            src={thumbnail.url}
                                            alt={`Thumbnail at ${formatTime(thumbnail.timeSec)}`}
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                        />
                                    </div>
                                    <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white text-xs p-2">
                                        {formatTime(thumbnail.timeSec)}
                                    </div>
                                </button>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    )
}