'use client'

import { useState, useCallback } from 'react'
import { Upload, Link as LinkIcon, Play } from 'lucide-react'

export default function HeroSection() {
    const [url, setUrl] = useState('')
    const [isValidUrl, setIsValidUrl] = useState(false)
    const [isDragOver, setIsDragOver] = useState(false)
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [isAnalyzing, setIsAnalyzing] = useState(false)

    // YouTube URL validation
    const validateYouTubeUrl = (url: string) => {
        const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)[a-zA-Z0-9_-]{11}/
        return youtubeRegex.test(url)
    }

    const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newUrl = e.target.value
        setUrl(newUrl)
        setIsValidUrl(validateYouTubeUrl(newUrl))
    }

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragOver(true)
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragOver(false)
    }, [])

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragOver(false)

        const files = Array.from(e.dataTransfer.files)
        const videoFile = files.find(file => file.type.startsWith('video/'))

        if (videoFile) {
            setSelectedFile(videoFile)
            setUrl('')
        }
    }, [])

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file && file.type.startsWith('video/')) {
            setSelectedFile(file)
            setUrl('')
        }
    }

    const handleAnalyze = async () => {
        if (!canAnalyze || isAnalyzing) return

        setIsAnalyzing(true)

        try {
            const analysisPayload: any = {
                options: {
                    detail: 'standard',
                    language: 'auto',
                    includeVision: true
                }
            }

            if (isValidUrl) {
                analysisPayload.source = 'youtube'
                analysisPayload.url = url
            } else if (selectedFile) {
                const formData = new FormData()
                formData.append('file', selectedFile)

                const uploadResponse = await fetch('/api/upload', {
                    method: 'POST',
                    body: formData
                })

                if (!uploadResponse.ok) {
                    const error = await uploadResponse.json()
                    throw new Error(error.error || 'Upload failed')
                }

                const uploadResult = await uploadResponse.json()
                analysisPayload.source = 'upload'
                analysisPayload.fileKey = uploadResult.fileKey
            }

            const analysisResponse = await fetch('/api/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(analysisPayload)
            })

            if (!analysisResponse.ok) {
                const error = await analysisResponse.json()
                throw new Error(error.error || 'Analysis failed')
            }

            const result = await analysisResponse.json()
            console.log('Analysis started:', result)
            alert(`Analysis started! ID: ${result.id}`)

        } catch (error) {
            console.error('Analysis error:', error)
            alert(`Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`)
        } finally {
            setIsAnalyzing(false)
        }
    }

    const canAnalyze = isValidUrl || selectedFile

    return (
        <section className="min-h-screen flex items-center justify-center px-6 pt-16">
            <div className="max-w-2xl mx-auto text-center space-y-12">
                {/* Headline */}
                <div className="space-y-6">
                    <h1 className="text-5xl md:text-6xl font-bold text-white">
                        Understand any video
                        <span className="text-red-500"> in minutes</span>
                    </h1>
                    <p className="text-xl text-gray-400 max-w-lg mx-auto">
                        AI-powered video analysis. Get chapters, summaries, and insights instantly.
                    </p>
                </div>

                {/* Input section */}
                <div className="space-y-8">
                    {/* URL Input */}
                    <div className="relative">
                        <div className="flex items-center bg-gray-900 border border-gray-700 rounded-lg px-4 py-4 focus-within:border-red-500 transition-colors">
                            <LinkIcon className="text-gray-500 mr-3" size={20} />
                            <input
                                type="url"
                                placeholder="Paste YouTube URL here..."
                                value={url}
                                onChange={handleUrlChange}
                                className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none"
                            />
                            {isValidUrl && (
                                <Play className="text-green-500 ml-3" size={20} />
                            )}
                        </div>
                    </div>

                    {/* OR divider */}
                    <div className="flex items-center justify-center space-x-4">
                        <div className="h-px bg-gray-700 flex-1"></div>
                        <span className="text-gray-500 text-sm">OR</span>
                        <div className="h-px bg-gray-700 flex-1"></div>
                    </div>

                    {/* File dropzone */}
                    <div
                        className={`border-2 border-dashed rounded-lg p-12 transition-all cursor-pointer ${isDragOver
                                ? 'border-red-500 bg-red-500/5'
                                : selectedFile
                                    ? 'border-green-500 bg-green-500/5'
                                    : 'border-gray-700 hover:border-gray-600'
                            }`}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={() => document.getElementById('file-input')?.click()}
                    >
                        <input
                            id="file-input"
                            type="file"
                            accept="video/*"
                            onChange={handleFileSelect}
                            className="hidden"
                        />

                        <div className="text-center">
                            <Upload className="mx-auto mb-4 text-gray-500" size={48} />
                            {selectedFile ? (
                                <div>
                                    <p className="text-lg font-medium text-white mb-2">
                                        {selectedFile.name}
                                    </p>
                                    <p className="text-sm text-green-500">
                                        {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                                    </p>
                                </div>
                            ) : (
                                <div>
                                    <p className="text-lg font-medium text-white mb-2">
                                        Drop a video file here
                                    </p>
                                    <p className="text-sm text-gray-500">
                                        or click to browse • Max 200 MB
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Analyze button */}
                    <button
                        onClick={handleAnalyze}
                        disabled={!canAnalyze || isAnalyzing}
                        className={`w-full py-4 rounded-lg font-semibold text-lg transition-all ${canAnalyze && !isAnalyzing
                                ? 'bg-red-600 hover:bg-red-700 text-white'
                                : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                            }`}
                    >
                        {isAnalyzing ? 'Analyzing...' : 'Analyze Video'}
                    </button>

                    {/* Helper text */}
                    <p className="text-sm text-gray-500">
                        Free for videos up to 30 minutes or 200 MB
                    </p>
                </div>
            </div>
        </section>
    )
}