'use client'

import { useState, useRef, useEffect } from 'react'
import YouTubePlayer, { useYouTubePlayer, YT_PLAYER_STATES } from './YouTubePlayer'
import PlayerDock from './PlayerDock'

interface Chapter {
    startSec: number
    endSec: number
    title: string
}

interface VideoPlayerProps {
    source: 'youtube' | 'upload'
    videoUrl?: string
    youtubeId?: string
    chapters?: Chapter[]
    transcript?: Array<{
        start: number
        end: number
        text: string
    }>
    onTranscriptHighlight?: (segmentIndex: number) => void
    className?: string
}

export default function VideoPlayer({
    source,
    videoUrl,
    youtubeId,
    chapters = [],
    transcript = [],
    onTranscriptHighlight,
    className = ''
}: VideoPlayerProps) {
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const [isPlaying, setIsPlaying] = useState(false)
    const [youtubePlayer, setYoutubePlayer] = useState<any>(null)

    const videoRef = useRef<HTMLVideoElement>(null)
    const playerControls = useYouTubePlayer(youtubePlayer)

    // Handle time updates
    const handleTimeUpdate = (time: number) => {
        setCurrentTime(time)

        // Find and highlight current transcript segment
        if (transcript.length > 0 && onTranscriptHighlight) {
            const currentSegmentIndex = transcript.findIndex(segment =>
                time >= segment.start && time <= segment.end
            )
            if (currentSegmentIndex !== -1) {
                onTranscriptHighlight(currentSegmentIndex)
            }
        }
    }

    // Handle seeking
    const handleSeek = (time: number) => {
        if (source === 'youtube' && youtubePlayer) {
            playerControls.seekTo(time)
        } else if (source === 'upload' && videoRef.current) {
            videoRef.current.currentTime = time
        }
        setCurrentTime(time)
    }

    // YouTube player ready handler
    const handleYouTubeReady = (player: any) => {
        setYoutubePlayer(player)
        setDuration(player.getDuration())
    }

    // YouTube state change handler
    const handleYouTubeStateChange = (state: number) => {
        setIsPlaying(state === YT_PLAYER_STATES.PLAYING)
    }

    // HTML5 video event handlers
    useEffect(() => {
        const video = videoRef.current
        if (!video || source !== 'upload') return

        const handleLoadedMetadata = () => {
            setDuration(video.duration)
        }

        const handleTimeUpdateEvent = () => {
            handleTimeUpdate(video.currentTime)
        }

        const handlePlay = () => setIsPlaying(true)
        const handlePause = () => setIsPlaying(false)

        video.addEventListener('loadedmetadata', handleLoadedMetadata)
        video.addEventListener('timeupdate', handleTimeUpdateEvent)
        video.addEventListener('play', handlePlay)
        video.addEventListener('pause', handlePause)

        return () => {
            video.removeEventListener('loadedmetadata', handleLoadedMetadata)
            video.removeEventListener('timeupdate', handleTimeUpdateEvent)
            video.removeEventListener('play', handlePlay)
            video.removeEventListener('pause', handlePause)
        }
    }, [source])

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Only handle shortcuts when not typing in an input
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
                return
            }

            switch (e.key) {
                case ' ':
                    e.preventDefault()
                    if (source === 'youtube' && youtubePlayer) {
                        const state = playerControls.getPlayerState()
                        if (state === YT_PLAYER_STATES.PLAYING) {
                            playerControls.pause()
                        } else {
                            playerControls.play()
                        }
                    } else if (source === 'upload' && videoRef.current) {
                        if (isPlaying) {
                            videoRef.current.pause()
                        } else {
                            videoRef.current.play()
                        }
                    }
                    break

                case 'ArrowLeft':
                    e.preventDefault()
                    handleSeek(Math.max(0, currentTime - 10))
                    break

                case 'ArrowRight':
                    e.preventDefault()
                    handleSeek(Math.min(duration, currentTime + 10))
                    break

                case 'ArrowUp':
                    e.preventDefault()
                    if (source === 'youtube' && youtubePlayer) {
                        // YouTube handles volume internally
                    } else if (source === 'upload' && videoRef.current) {
                        videoRef.current.volume = Math.min(1, videoRef.current.volume + 0.1)
                    }
                    break

                case 'ArrowDown':
                    e.preventDefault()
                    if (source === 'youtube' && youtubePlayer) {
                        // YouTube handles volume internally
                    } else if (source === 'upload' && videoRef.current) {
                        videoRef.current.volume = Math.max(0, videoRef.current.volume - 0.1)
                    }
                    break
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [source, youtubePlayer, isPlaying, currentTime, duration, playerControls])

    if (!videoUrl && !youtubeId) {
        return (
            <div className={`bg-primary-gray/10 rounded-lg p-8 text-center ${className}`}>
                <p className="text-primary-gray">No video available</p>
            </div>
        )
    }

    return (
        <div className={`relative ${className}`}>
            {/* Main Video Display */}
            <div className="bg-black rounded-lg overflow-hidden aspect-video">
                {source === 'youtube' && youtubeId ? (
                    <YouTubePlayer
                        videoId={youtubeId}
                        onTimeUpdate={handleTimeUpdate}
                        onReady={handleYouTubeReady}
                        onStateChange={handleYouTubeStateChange}
                        className="w-full h-full"
                    />
                ) : source === 'upload' && videoUrl ? (
                    <video
                        ref={videoRef}
                        src={videoUrl}
                        controls
                        className="w-full h-full"
                        preload="metadata"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-white">
                        <p>Loading video...</p>
                    </div>
                )}
            </div>

            {/* Player Dock */}
            <PlayerDock
                videoUrl={source === 'upload' ? videoUrl : undefined}
                youtubeId={source === 'youtube' ? youtubeId : undefined}
                chapters={chapters}
                currentTime={currentTime}
                onTimeUpdate={handleTimeUpdate}
                onSeek={handleSeek}
            />

            {/* Keyboard Shortcuts Help */}
            <div className="absolute top-4 right-4 bg-black/70 text-white text-xs p-2 rounded opacity-0 hover:opacity-100 transition-opacity">
                <div className="space-y-1">
                    <div>Space: Play/Pause</div>
                    <div>← →: Seek ±10s</div>
                    <div>↑ ↓: Volume ±10%</div>
                </div>
            </div>
        </div>
    )
}