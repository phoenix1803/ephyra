'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Download, Play, Grid, List } from 'lucide-react'

interface Thumbnail {
    timeSec: number
    url: string
    previewUrl?: string
}

interface ThumbnailGridProps {
    thumbnails: Thumbnail[]
    onSeek?: (timestamp: number) => void
    onDownloadZip?: () => void
    currentTime?: number
}

export default function ThumbnailGrid({
    thumbnails,
    onSeek,
    onDownloadZip,
    currentTime = 0
}: ThumbnailGridProps) {
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
    const [hoveredThumbnail, setHoveredThumbnail] = useState<number | null>(null)
    const [previewImage, setPreviewImage] = useState<string | null>(null)
    const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null)

    const formatTimestamp = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = Math.floor(seconds % 60)
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    const isCurrentThumbnail = (thumbnail: Thumbnail) => {
        const nextThumbnail = thumbnails.find(t => t.timeSec > thumbnail.timeSec)
        const endTime = nextThumbnail ? nextThumbnail.timeSec : thumbnail.timeSec + 5
        return currentTime >= thumbnail.timeSec && currentTime < endTime
    }

    const handleThumbnailHover = (index: number, thumbnail: Thumbnail) => {
        setHoveredThumbnail(index)

        // Clear existing timeout
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current)
        }

        // Set timeout for preview generation
        hoverTimeoutRef.current = setTimeout(() => {
            if (thumbnail.previewUrl) {
                setPreviewImage(thumbnail.previewUrl)
            }
        }, 500) // 500ms delay before showing preview
    }

    const handleThumbnailLeave = () => {
        setHoveredThumbnail(null)
        setPreviewImage(null)

        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current)
        }
    }

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.05
            }
        }
    }

    const itemVariants = {
        hidden: { opacity: 0, scale: 0.8 },
        visible: { opacity: 1, scale: 1 }
    }

    return (
        <div className="bg-white border border-primary-gray rounded-2xl overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-primary-gray">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-xl font-semibold text-foreground">Thumbnails & Scenes</h3>
                        <p className="text-sm text-primary-gray mt-1">
                            {thumbnails.length} keyframes • Click to jump to timestamp
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* View mode toggle */}
                        <div className="flex items-center bg-primary-gray/10 rounded-lg p-1">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`p-2 rounded transition-colors ${viewMode === 'grid'
                                    ? 'bg-white text-foreground shadow-sm'
                                    : 'text-primary-gray hover:text-foreground'
                                    }`}
                                title="Grid view"
                            >
                                <Grid size={16} />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`p-2 rounded transition-colors ${viewMode === 'list'
                                    ? 'bg-white text-foreground shadow-sm'
                                    : 'text-primary-gray hover:text-foreground'
                                    }`}
                                title="List view"
                            >
                                <List size={16} />
                            </button>
                        </div>

                        {/* Download ZIP */}
                        {onDownloadZip && (
                            <button
                                onClick={onDownloadZip}
                                className="p-2 text-primary-gray hover:text-foreground transition-colors"
                                title="Download all thumbnails"
                            >
                                <Download size={18} />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="p-6">
                {thumbnails.length > 0 ? (
                    <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        className={
                            viewMode === 'grid'
                                ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'
                                : 'space-y-3'
                        }
                    >
                        {thumbnails.map((thumbnail, index) => (
                            <motion.div
                                key={index}
                                variants={itemVariants}
                                className={`relative group cursor-pointer ${viewMode === 'list' ? 'flex items-center gap-4' : ''
                                    }`}
                                onMouseEnter={() => handleThumbnailHover(index, thumbnail)}
                                onMouseLeave={handleThumbnailLeave}
                                onClick={() => onSeek?.(thumbnail.timeSec)}
                            >
                                {/* Thumbnail image */}
                                <div className={`relative overflow-hidden rounded-lg ${viewMode === 'list' ? 'w-24 h-16 flex-shrink-0' : 'aspect-video'
                                    } ${isCurrentThumbnail(thumbnail)
                                        ? 'ring-2 ring-foreground ring-offset-2'
                                        : ''
                                    }`}>
                                    <img
                                        src={thumbnail.url}
                                        alt={`Frame at ${formatTimestamp(thumbnail.timeSec)}`}
                                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                    />

                                    {/* Overlay */}
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                                        <Play
                                            className="text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                            size={viewMode === 'list' ? 16 : 24}
                                        />
                                    </div>

                                    {/* Current indicator */}
                                    {isCurrentThumbnail(thumbnail) && (
                                        <div className="absolute top-2 right-2 w-2 h-2 bg-foreground rounded-full" />
                                    )}

                                    {/* Preview overlay */}
                                    {hoveredThumbnail === index && previewImage && (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            className="absolute -top-2 -left-2 w-32 h-20 bg-white border-2 border-white rounded-lg shadow-lg overflow-hidden z-10"
                                        >
                                            <img
                                                src={previewImage}
                                                alt="Preview"
                                                className="w-full h-full object-cover"
                                            />
                                        </motion.div>
                                    )}
                                </div>

                                {/* Timestamp */}
                                <div className={`${viewMode === 'list'
                                    ? 'flex-1'
                                    : 'absolute bottom-2 left-2'
                                    }`}>
                                    <span className={`${viewMode === 'list'
                                        ? 'text-sm text-foreground'
                                        : 'text-xs text-white bg-black/70 px-2 py-1 rounded font-mono'
                                        }`}>
                                        {formatTimestamp(thumbnail.timeSec)}
                                    </span>

                                    {viewMode === 'list' && (
                                        <p className="text-xs text-primary-gray mt-1">
                                            Scene {index + 1}
                                        </p>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                ) : (
                    <div className="text-center py-12 text-primary-gray">
                        <Grid className="mx-auto mb-4 opacity-50" size={48} />
                        <p>No thumbnails available</p>
                        <p className="text-sm mt-1">Thumbnails will be generated during video processing</p>
                    </div>
                )}
            </div>
        </div>
    )
}