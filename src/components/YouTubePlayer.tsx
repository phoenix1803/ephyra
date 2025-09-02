'use client'

import { useEffect, useRef, useState } from 'react'

interface YouTubePlayerProps {
    videoId: string
    onTimeUpdate?: (time: number) => void
    onReady?: (player: any) => void
    onStateChange?: (state: number) => void
    className?: string
}

// YouTube Player States
export const YT_PLAYER_STATES = {
    UNSTARTED: -1,
    ENDED: 0,
    PLAYING: 1,
    PAUSED: 2,
    BUFFERING: 3,
    CUED: 5
}

declare global {
    interface Window {
        YT: any
        onYouTubeIframeAPIReady: () => void
    }
}

export default function YouTubePlayer({
    videoId,
    onTimeUpdate,
    onReady,
    onStateChange,
    className = ''
}: YouTubePlayerProps) {
    const playerRef = useRef<HTMLDivElement>(null)
    const [player, setPlayer] = useState<any>(null)
    const [isAPIReady, setIsAPIReady] = useState(false)
    const timeUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null)

    // Load YouTube API
    useEffect(() => {
        if (window.YT && window.YT.Player) {
            setIsAPIReady(true)
            return
        }

        // Load YouTube API script
        const script = document.createElement('script')
        script.src = 'https://www.youtube.com/iframe_api'
        script.async = true
        document.body.appendChild(script)

        // Set up API ready callback
        window.onYouTubeIframeAPIReady = () => {
            setIsAPIReady(true)
        }

        return () => {
            if (script.parentNode) {
                script.parentNode.removeChild(script)
            }
        }
    }, [])

    // Initialize player when API is ready
    useEffect(() => {
        if (!isAPIReady || !playerRef.current || player) return

        const newPlayer = new window.YT.Player(playerRef.current, {
            videoId,
            width: '100%',
            height: '100%',
            playerVars: {
                autoplay: 0,
                controls: 1,
                disablekb: 0,
                enablejsapi: 1,
                fs: 1,
                iv_load_policy: 3,
                modestbranding: 1,
                playsinline: 1,
                rel: 0
            },
            events: {
                onReady: (event: any) => {
                    setPlayer(event.target)
                    onReady?.(event.target)

                    // Start time update polling
                    if (onTimeUpdate) {
                        timeUpdateIntervalRef.current = setInterval(() => {
                            const currentTime = event.target.getCurrentTime()
                            if (currentTime !== undefined) {
                                onTimeUpdate(currentTime)
                            }
                        }, 1000)
                    }
                },
                onStateChange: (event: any) => {
                    onStateChange?.(event.data)

                    // Adjust polling frequency based on state
                    if (timeUpdateIntervalRef.current) {
                        clearInterval(timeUpdateIntervalRef.current)
                    }

                    if (event.data === YT_PLAYER_STATES.PLAYING && onTimeUpdate) {
                        timeUpdateIntervalRef.current = setInterval(() => {
                            const currentTime = event.target.getCurrentTime()
                            if (currentTime !== undefined) {
                                onTimeUpdate(currentTime)
                            }
                        }, 250) // More frequent updates when playing
                    }
                }
            }
        })

        return () => {
            if (timeUpdateIntervalRef.current) {
                clearInterval(timeUpdateIntervalRef.current)
            }
        }
    }, [isAPIReady, videoId, onReady, onStateChange, onTimeUpdate, player])

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (timeUpdateIntervalRef.current) {
                clearInterval(timeUpdateIntervalRef.current)
            }
            if (player && player.destroy) {
                player.destroy()
            }
        }
    }, [player])

    return (
        <div className={`w-full h-full ${className}`}>
            <div ref={playerRef} className="w-full h-full" />
        </div>
    )
}

// Hook for controlling YouTube player
export function useYouTubePlayer(player: any) {
    const seekTo = (seconds: number) => {
        if (player && player.seekTo) {
            player.seekTo(seconds, true)
        }
    }

    const play = () => {
        if (player && player.playVideo) {
            player.playVideo()
        }
    }

    const pause = () => {
        if (player && player.pauseVideo) {
            player.pauseVideo()
        }
    }

    const getCurrentTime = () => {
        if (player && player.getCurrentTime) {
            return player.getCurrentTime()
        }
        return 0
    }

    const getDuration = () => {
        if (player && player.getDuration) {
            return player.getDuration()
        }
        return 0
    }

    const getPlayerState = () => {
        if (player && player.getPlayerState) {
            return player.getPlayerState()
        }
        return YT_PLAYER_STATES.UNSTARTED
    }

    const setVolume = (volume: number) => {
        if (player && player.setVolume) {
            player.setVolume(Math.max(0, Math.min(100, volume * 100)))
        }
    }

    const setPlaybackRate = (rate: number) => {
        if (player && player.setPlaybackRate) {
            player.setPlaybackRate(rate)
        }
    }

    return {
        seekTo,
        play,
        pause,
        getCurrentTime,
        getDuration,
        getPlayerState,
        setVolume,
        setPlaybackRate
    }
}