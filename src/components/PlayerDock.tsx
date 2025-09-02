'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    Play,
    Pause,
    SkipBack,
    SkipForward,
    Volume2,
    VolumeX,
    Maximize2,
    Minimize2,
    ChevronUp,
    ChevronDown
} from 'lucide-react'

interface Chapter {
    startSec: number
    endSec: number
    title: string
}

interface PlayerDockProps {
    videoUrl?: string
    youtubeId?: string
    chapters?: Chapter[]
    currentTime?: number
    onTimeUpdate?: (time: number) => void
    onSeek?: (time: number) => void
    className?: string
}

export default function PlayerDock({
    videoUrl,
    youtubeId,
    chapters = [],
    currentTime = 0,
    onTimeUpdate,
    onSeek,
    className = ''
}: PlayerDockProps) {
    const [isPlaying, setIsPlaying] = useState(false)
    const [duration, setDuration] = useState(0)
    const [volume, setVolume] = useState(1)
    const [isMuted, setIsMuted] = useState(false)
    const [playbackRate, setPlaybackRate] = useState(1)
    const [isExpanded, setIsExpanded] = useState(false)
    const [isFullscreen, setIsFullscreen] = useState(false)

    const videoRef = useRef<HTMLVideoElement>(null)
    const youtubeRef = useRef<HTMLIFrameElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    // Current chapter
    const currentChapter = chapters.find(chapter =>
        currentTime >= chapter.startSec && currentTime <= chapter.endSec
    )

    const currentChapterIndex = chapters.findIndex(chapter =>
        currentTime >= chapter.startSec && currentTime <= chapter.endSec
    )

    useEffect(() => {
        const video = videoRef.current
        if (!video) return

        const handleTimeUpdate = () => {
            const time = video.currentTime
            onTimeUpdate?.(time)
        }

        const handleLoadedMetadata = () => {
            setDuration(video.duration)
        }

        const handlePlay = () => setIsPlaying(true)
        const handlePause = () => setIsPlaying(false)

        video.addEventListener('timeupdate', handleTimeUpdate)
        video.addEventListener('loadedmetadata', handleLoadedMetadata)
        video.addEventListener('play', handlePlay)
        video.addEventListener('pause', handlePause)

        return () => {
            video.removeEventListener('timeupdate', handleTimeUpdate)
            video.removeEventListener('loadedmetadata', handleLoadedMetadata)
            video.removeEventListener('play', handlePlay)
            video.removeEventListener('pause', handlePause)
        }
    }, [onTimeUpdate])

    const togglePlayPause = () => {
        const video = videoRef.current
        if (!video) return

        if (isPlaying) {
            video.pause()
        } else {
            video.play()
        }
    }

    const handleSeek = (time: number) => {
        const video = videoRef.current
        if (video) {
            video.currentTime = time
        }
        onSeek?.(time)
    }

    const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const percent = (e.clientX - rect.left) / rect.width
        const time = percent * duration
        handleSeek(time)
    }

    const goToPreviousChapter = () => {
        if (currentChapterIndex > 0) {
            handleSeek(chapters[currentChapterIndex - 1].startSec)
        }
    }

    const goToNextChapter = () => {
        if (currentChapterIndex < chapters.length - 1) {
            handleSeek(chapters[currentChapterIndex + 1].startSec)
        }
    }

    const toggleMute = () => {
        const video = videoRef.current
        if (video) {
            video.muted = !isMuted
            setIsMuted(!isMuted)
        }
    }

    const handleVolumeChange = (newVolume: number) => {
        const video = videoRef.current
        if (video) {
            video.volume = newVolume
            setVolume(newVolume)
            setIsMuted(newVolume === 0)
        }
    }

    const changePlaybackRate = (rate: number) => {
        const video = videoRef.current
        if (video) {
            video.playbackRate = rate
            setPlaybackRate(rate)
        }
    }

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            containerRef.current?.requestFullscreen()
            setIsFullscreen(true)
        } else {
            document.exitFullscreen()
            setIsFullscreen(false)
        }
    }

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = Math.floor(seconds % 60)
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    if (!videoUrl && !youtubeId) {
        return null
    }

    return (
        <motion.div
            ref={containerRef}
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            className={`fixed bottom-0 left-0 right-0 bg-white border-t border-primary-gray shadow-lg z-50 ${className}`}
        >
            {/* Expand/Collapse Button */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-white border border-primary-gray rounded-t-lg px-3 py-1 text-primary-gray hover:text-foreground transition-colors"
            >
                {isExpanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>

            {/* Video Element */}
            {videoUrl && (
                <video
                    ref={videoRef}
                    src={videoUrl}
                    className={`w-full ${isExpanded ? 'h-64' : 'h-0'} bg-black`}
                    controls={isExpanded}
                />
            )}

            {/* YouTube Embed */}
            {youtubeId && (
                <div className={`w-full ${isExpanded ? 'h-64' : 'h-0'} bg-black`}>
                    <iframe
                        ref={youtubeRef}
                        src={`https://www.youtube.com/embed/${youtubeId}?enablejsapi=1`}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                </div>
            )}

            {/* Controls */}
            <div className="p-4">
                {/* Progress Bar */}
                <div className="mb-4">
                    <div
                        className="w-full h-2 bg-primary-gray/20 rounded-full cursor-pointer relative"
                        onClick={handleProgressClick}
                    >
                        {/* Progress */}
                        <div
                            className="h-full bg-foreground rounded-full transition-all"
                            style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                        />

                        {/* Chapter markers */}
                        {chapters.map((chapter, index) => (
                            <div
                                key={index}
                                className="absolute top-0 w-0.5 h-full bg-primary-gray/50"
                                style={{ left: `${(chapter.startSec / duration) * 100}%` }}
                                title={chapter.title}
                            />
                        ))}
                    </div>
                </div>

                {/* Main Controls */}
                <div className="flex items-center justify-between">
                    {/* Left Controls */}
                    <div className="flex items-center gap-4">
                        {/* Chapter Navigation */}
                        <div className="flex items-center gap-2">
                            <button
                                onClick={goToPreviousChapter}
                                disabled={currentChapterIndex <= 0}
                                className="p-2 text-primary-gray hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                title="Previous chapter"
                            >
                                <SkipBack size={18} />
                            </button>

                            {/* Play/Pause */}
                            <button
                                onClick={togglePlayPause}
                                className="p-3 bg-foreground text-background rounded-full hover:bg-foreground/90 transition-colors"
                            >
                                {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                            </button>

                            <button
                                onClick={goToNextChapter}
                                disabled={currentChapterIndex >= chapters.length - 1}
                                className="p-2 text-primary-gray hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                title="Next chapter"
                            >
                                <SkipForward size={18} />
                            </button>
                        </div>

                        {/* Time Display */}
                        <div className="text-sm text-primary-gray font-mono">
                            {formatTime(currentTime)} / {formatTime(duration)}
                        </div>

                        {/* Current Chapter */}
                        {currentChapter && (
                            <div className="text-sm text-foreground font-medium max-w-xs truncate">
                                {currentChapter.title}
                            </div>
                        )}
                    </div>

                    {/* Right Controls */}
                    <div className="flex items-center gap-4">
                        {/* Playback Speed */}
                        <select
                            value={playbackRate}
                            onChange={(e) => changePlaybackRate(Number(e.target.value))}
                            className="text-sm bg-transparent border border-primary-gray rounded px-2 py-1 text-foreground"
                        >
                            <option value={0.5}>0.5x</option>
                            <option value={0.75}>0.75x</option>
                            <option value={1}>1x</option>
                            <option value={1.25}>1.25x</option>
                            <option value={1.5}>1.5x</option>
                            <option value={2}>2x</option>
                        </select>

                        {/* Volume */}
                        <div className="flex items-center gap-2">
                            <button
                                onClick={toggleMute}
                                className="p-2 text-primary-gray hover:text-foreground transition-colors"
                            >
                                {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                            </button>

                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.1"
                                value={isMuted ? 0 : volume}
                                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                                className="w-20 h-1 bg-primary-gray/20 rounded-full appearance-none cursor-pointer"
                            />
                        </div>

                        {/* Fullscreen */}
                        <button
                            onClick={toggleFullscreen}
                            className="p-2 text-primary-gray hover:text-foreground transition-colors"
                            title="Toggle fullscreen"
                        >
                            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                        </button>
                    </div>
                </div>
            </div>
        </motion.div>
    )
}