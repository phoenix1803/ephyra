import { createClient } from './supabase'

interface ThumbnailFrame {
    timeSec: number
    blob: Blob
    url?: string
}

export class ThumbnailProcessor {
    private supabase = createClient()
    private maxFrames = 300
    private sampleRate = 1 // 1 frame per second

    /**
     * Extract frames from video file using canvas
     */
    async extractFramesFromVideo(videoFile: File): Promise<ThumbnailFrame[]> {
        return new Promise((resolve, reject) => {
            const video = document.createElement('video')
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')

            if (!ctx) {
                reject(new Error('Could not get canvas context'))
                return
            }

            const frames: ThumbnailFrame[] = []
            let currentTime = 0

            video.onloadedmetadata = () => {
                const duration = video.duration
                const totalFrames = Math.min(Math.floor(duration / this.sampleRate), this.maxFrames)

                canvas.width = 320 // Standard thumbnail width
                canvas.height = Math.round((video.videoHeight / video.videoWidth) * 320)

                const extractFrame = () => {
                    if (currentTime >= duration || frames.length >= totalFrames) {
                        resolve(frames)
                        return
                    }

                    video.currentTime = currentTime

                    video.onseeked = () => {
                        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

                        canvas.toBlob((blob) => {
                            if (blob) {
                                frames.push({
                                    timeSec: currentTime,
                                    blob
                                })
                            }

                            currentTime += this.sampleRate
                            setTimeout(extractFrame, 100) // Small delay to ensure frame is ready
                        }, 'image/jpeg', 0.8)
                    }
                }

                extractFrame()
            }

            video.onerror = () => reject(new Error('Failed to load video'))
            video.src = URL.createObjectURL(videoFile)
        })
    }

    /**
     * Extract frames from YouTube video using video element
     */
    async extractFramesFromYouTube(videoElement: HTMLVideoElement): Promise<ThumbnailFrame[]> {
        return new Promise((resolve, reject) => {
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')

            if (!ctx) {
                reject(new Error('Could not get canvas context'))
                return
            }

            const frames: ThumbnailFrame[] = []
            const duration = videoElement.duration
            const totalFrames = Math.min(Math.floor(duration / this.sampleRate), this.maxFrames)

            canvas.width = 320
            canvas.height = Math.round((videoElement.videoHeight / videoElement.videoWidth) * 320)

            let frameIndex = 0

            const extractFrame = () => {
                if (frameIndex >= totalFrames) {
                    resolve(frames)
                    return
                }

                const currentTime = frameIndex * this.sampleRate
                videoElement.currentTime = currentTime

                videoElement.onseeked = () => {
                    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height)

                    canvas.toBlob((blob) => {
                        if (blob) {
                            frames.push({
                                timeSec: currentTime,
                                blob
                            })
                        }

                        frameIndex++
                        setTimeout(extractFrame, 100)
                    }, 'image/jpeg', 0.8)
                }
            }

            extractFrame()
        })
    }

    /**
     * Upload thumbnails to Supabase Storage
     */
    async uploadThumbnails(analysisId: string, frames: ThumbnailFrame[]): Promise<ThumbnailFrame[]> {
        const uploadPromises = frames.map(async (frame, index) => {
            const fileName = `${analysisId}/thumbnail_${frame.timeSec.toFixed(1)}s.jpg`

            const { data, error } = await this.supabase.storage
                .from('thumbnails')
                .upload(fileName, frame.blob, {
                    contentType: 'image/jpeg',
                    upsert: true
                })

            if (error) {
                console.error('Failed to upload thumbnail:', error)
                return frame
            }

            // Get public URL
            const { data: urlData } = this.supabase.storage
                .from('thumbnails')
                .getPublicUrl(fileName)

            return {
                ...frame,
                url: urlData.publicUrl
            }
        })

        return Promise.all(uploadPromises)
    }

    /**
     * Generate GIF preview for thumbnail hover
     */
    async generateGifPreview(videoElement: HTMLVideoElement, startTime: number): Promise<Blob | null> {
        try {
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')

            if (!ctx) return null

            canvas.width = 160 // Smaller for GIF
            canvas.height = Math.round((videoElement.videoHeight / videoElement.videoWidth) * 160)

            const frames: ImageData[] = []
            const frameCount = 10 // 1 second at 10fps
            const frameDuration = 0.1

            for (let i = 0; i < frameCount; i++) {
                videoElement.currentTime = startTime + (i * frameDuration)

                await new Promise(resolve => {
                    videoElement.onseeked = resolve
                })

                ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height)
                frames.push(ctx.getImageData(0, 0, canvas.width, canvas.height))
            }

            // For now, return the first frame as JPEG (GIF generation is complex)
            // In a real implementation, you'd use a library like gif.js
            return new Promise(resolve => {
                canvas.toBlob(resolve, 'image/jpeg', 0.6)
            })
        } catch (error) {
            console.error('Failed to generate GIF preview:', error)
            return null
        }
    }

    /**
     * Create ZIP archive of all thumbnails
     */
    async createThumbnailZip(frames: ThumbnailFrame[]): Promise<Blob> {
        // This would require a ZIP library like JSZip
        // For now, return a simple blob
        const { default: JSZip } = await import('jszip')
        const zip = new JSZip()

        frames.forEach((frame, index) => {
            const fileName = `thumbnail_${frame.timeSec.toFixed(1)}s.jpg`
            zip.file(fileName, frame.blob)
        })

        return zip.generateAsync({ type: 'blob' })
    }

    /**
     * Optimize thumbnail quality and size
     */
    optimizeThumbnail(blob: Blob, maxSize: number = 50000): Promise<Blob> {
        return new Promise((resolve) => {
            const img = new Image()
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')!

            img.onload = () => {
                // Calculate optimal dimensions
                let { width, height } = img
                const maxDimension = 320

                if (width > height && width > maxDimension) {
                    height = (height * maxDimension) / width
                    width = maxDimension
                } else if (height > maxDimension) {
                    width = (width * maxDimension) / height
                    height = maxDimension
                }

                canvas.width = width
                canvas.height = height
                ctx.drawImage(img, 0, 0, width, height)

                // Try different quality levels to meet size requirement
                const tryQuality = (quality: number) => {
                    canvas.toBlob((blob) => {
                        if (blob && (blob.size <= maxSize || quality <= 0.3)) {
                            resolve(blob)
                        } else {
                            tryQuality(quality - 0.1)
                        }
                    }, 'image/jpeg', quality)
                }

                tryQuality(0.8)
            }

            img.src = URL.createObjectURL(blob)
        })
    }
}