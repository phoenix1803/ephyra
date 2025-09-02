'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Share2, Copy, Check, X, ExternalLink } from 'lucide-react'

interface ShareDialogProps {
    analysisId: string
    isOpen: boolean
    onClose: () => void
}

export default function ShareDialog({ analysisId, isOpen, onClose }: ShareDialogProps) {
    const [shareUrl, setShareUrl] = useState<string | null>(null)
    const [isGenerating, setIsGenerating] = useState(false)
    const [copied, setCopied] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const generateShareLink = async () => {
        setIsGenerating(true)
        setError(null)

        try {
            const response = await fetch(`/api/share/${analysisId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            })

            if (!response.ok) {
                throw new Error('Failed to generate share link')
            }

            const data = await response.json()
            const fullUrl = `${window.location.origin}/shared/${data.shareToken}`
            setShareUrl(fullUrl)
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Failed to generate share link')
        } finally {
            setIsGenerating(false)
        }
    }

    const copyToClipboard = async () => {
        if (!shareUrl) return

        try {
            await navigator.clipboard.writeText(shareUrl)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        } catch (error) {
            console.error('Failed to copy to clipboard:', error)
        }
    }

    const openInNewTab = () => {
        if (shareUrl) {
            window.open(shareUrl, '_blank')
        }
    }

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/50 z-50"
                        onClick={onClose}
                    />

                    {/* Dialog */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-2xl shadow-xl z-50 overflow-hidden"
                    >
                        {/* Header */}
                        <div className="p-6 border-b border-primary-gray">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <Share2 size={20} className="text-foreground" />
                                    <h2 className="text-lg font-semibold text-foreground">Share Analysis</h2>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="p-1 text-primary-gray hover:text-foreground transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-6">
                            <p className="text-sm text-primary-gray mb-6">
                                Generate a public link to share this analysis. Anyone with the link can view the results.
                            </p>

                            {!shareUrl ? (
                                <button
                                    onClick={generateShareLink}
                                    disabled={isGenerating}
                                    className="w-full px-4 py-3 bg-foreground text-background rounded-lg hover:bg-foreground/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {isGenerating ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                                            Generating Link...
                                        </>
                                    ) : (
                                        <>
                                            <Share2 size={16} />
                                            Generate Share Link
                                        </>
                                    )}
                                </button>
                            ) : (
                                <div className="space-y-4">
                                    {/* Share URL */}
                                    <div className="p-3 bg-primary-gray/10 rounded-lg border">
                                        <p className="text-xs text-primary-gray mb-2">Share URL</p>
                                        <p className="text-sm text-foreground font-mono break-all">
                                            {shareUrl}
                                        </p>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex gap-2">
                                        <button
                                            onClick={copyToClipboard}
                                            className="flex-1 px-4 py-2 bg-foreground text-background rounded-lg hover:bg-foreground/90 transition-colors flex items-center justify-center gap-2"
                                        >
                                            {copied ? (
                                                <>
                                                    <Check size={16} />
                                                    Copied!
                                                </>
                                            ) : (
                                                <>
                                                    <Copy size={16} />
                                                    Copy Link
                                                </>
                                            )}
                                        </button>
                                        <button
                                            onClick={openInNewTab}
                                            className="px-4 py-2 border border-primary-gray text-foreground rounded-lg hover:bg-primary-gray/5 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <ExternalLink size={16} />
                                            Preview
                                        </button>
                                    </div>
                                </div>
                            )}

                            {error && (
                                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                                    <p className="text-sm text-red-600">{error}</p>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-4 bg-primary-gray/5 border-t border-primary-gray/20">
                            <p className="text-xs text-primary-gray text-center">
                                Shared links are public and don't require authentication
                            </p>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    )
}