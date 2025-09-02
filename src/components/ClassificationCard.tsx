'use client'

import { AlertTriangle, Shield, TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface ClassificationData {
    topics: string[]
    contentType: string
    safety: {
        nsfw: number
        violence: number
        toxicity: number
    }
    sentiment: number
    entities: string[]
}

interface ClassificationCardProps {
    classification: ClassificationData
}

export default function ClassificationCard({ classification }: ClassificationCardProps) {


    const getSentimentIcon = (sentiment: number) => {
        if (sentiment > 0.2) return <TrendingUp className="text-green-600" size={16} />
        if (sentiment < -0.2) return <TrendingDown className="text-red-600" size={16} />
        return <Minus className="text-gray-600" size={16} />
    }

    const getSentimentLabel = (sentiment: number) => {
        if (sentiment > 0.5) return 'Very Positive'
        if (sentiment > 0.2) return 'Positive'
        if (sentiment > -0.2) return 'Neutral'
        if (sentiment > -0.5) return 'Negative'
        return 'Very Negative'
    }

    const getContentRating = () => {
        const maxScore = Math.max(classification.safety.toxicity, classification.safety.nsfw, classification.safety.violence)
        if (maxScore < 0.3) return { rating: 'G', color: 'text-green-600', bg: 'bg-green-50' }
        if (maxScore < 0.7) return { rating: 'PG-13', color: 'text-yellow-600', bg: 'bg-yellow-50' }
        return { rating: '18+', color: 'text-red-600', bg: 'bg-red-50' }
    }

    const contentRating = getContentRating()

    return (
        <div className="bg-white border border-primary-gray rounded-2xl overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-primary-gray">
                <div className="flex items-center justify-between">
                    <h3 className="text-xl font-semibold text-foreground">Content Analysis</h3>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${contentRating.bg} ${contentRating.color}`}>
                        {contentRating.rating}
                    </div>
                </div>
            </div>

            <div className="p-6 space-y-6">
                {/* Content Type */}
                <div>
                    <h4 className="text-sm font-medium text-foreground mb-2">Content Type</h4>
                    <span className="px-3 py-1 bg-foreground text-background text-sm rounded-full capitalize">
                        {classification.contentType}
                    </span>
                </div>

                {/* Topics */}
                {classification.topics.length > 0 && (
                    <div>
                        <h4 className="text-sm font-medium text-foreground mb-3">Main Topics</h4>
                        <div className="flex flex-wrap gap-2">
                            {classification.topics.map((topic, index) => (
                                <span
                                    key={index}
                                    className="px-3 py-1 bg-primary-gray/10 text-foreground text-sm rounded-full"
                                >
                                    {topic}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Safety Analysis */}
                <div>
                    <div className="flex items-center gap-2 mb-3">
                        <Shield size={16} className="text-foreground" />
                        <h4 className="text-sm font-medium text-foreground">Safety Analysis</h4>
                    </div>

                    <div className="space-y-3">
                        {/* Toxicity */}
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-primary-gray">Toxicity</span>
                            <div className="flex items-center gap-2">
                                <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all ${classification.safety.toxicity < 0.3 ? 'bg-green-500' :
                                            classification.safety.toxicity < 0.7 ? 'bg-yellow-500' : 'bg-red-500'
                                            }`}
                                        style={{ width: `${classification.safety.toxicity * 100}%` }}
                                    />
                                </div>
                                <span className="text-xs text-primary-gray font-mono w-8">
                                    {Math.round(classification.safety.toxicity * 100)}%
                                </span>
                            </div>
                        </div>

                        {/* NSFW */}
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-primary-gray">NSFW Content</span>
                            <div className="flex items-center gap-2">
                                <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all ${classification.safety.nsfw < 0.3 ? 'bg-green-500' :
                                            classification.safety.nsfw < 0.7 ? 'bg-yellow-500' : 'bg-red-500'
                                            }`}
                                        style={{ width: `${classification.safety.nsfw * 100}%` }}
                                    />
                                </div>
                                <span className="text-xs text-primary-gray font-mono w-8">
                                    {Math.round(classification.safety.nsfw * 100)}%
                                </span>
                            </div>
                        </div>

                        {/* Violence */}
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-primary-gray">Violence</span>
                            <div className="flex items-center gap-2">
                                <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all ${classification.safety.violence < 0.3 ? 'bg-green-500' :
                                            classification.safety.violence < 0.7 ? 'bg-yellow-500' : 'bg-red-500'
                                            }`}
                                        style={{ width: `${classification.safety.violence * 100}%` }}
                                    />
                                </div>
                                <span className="text-xs text-primary-gray font-mono w-8">
                                    {Math.round(classification.safety.violence * 100)}%
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Safety disclaimer */}
                    <div className="mt-3 p-3 bg-primary-gray/5 rounded-lg">
                        <div className="flex items-start gap-2">
                            <AlertTriangle size={14} className="text-yellow-600 mt-0.5 flex-shrink-0" />
                            <p className="text-xs text-primary-gray">
                                Safety classifications are probabilistic and may not be 100% accurate.
                                Use your own judgment when consuming content.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Sentiment Analysis */}
                <div>
                    <h4 className="text-sm font-medium text-foreground mb-3">Sentiment Analysis</h4>
                    <div className="flex items-center justify-between p-3 bg-primary-gray/5 rounded-lg">
                        <div className="flex items-center gap-2">
                            {getSentimentIcon(classification.sentiment)}
                            <span className="text-sm text-foreground">
                                {getSentimentLabel(classification.sentiment)}
                            </span>
                        </div>
                        <span className="text-xs text-primary-gray font-mono">
                            {classification.sentiment > 0 ? '+' : ''}{classification.sentiment.toFixed(2)}
                        </span>
                    </div>
                </div>

                {/* Named Entities */}
                {classification.entities.length > 0 && (
                    <div>
                        <h4 className="text-sm font-medium text-foreground mb-3">Named Entities</h4>
                        <div className="flex flex-wrap gap-2">
                            {classification.entities.slice(0, 8).map((entity, index) => (
                                <span
                                    key={index}
                                    className="px-2 py-1 bg-primary-gray/10 text-foreground text-xs rounded border"
                                >
                                    {entity}
                                </span>
                            ))}
                            {classification.entities.length > 8 && (
                                <span className="px-2 py-1 text-primary-gray text-xs">
                                    +{classification.entities.length - 8} more
                                </span>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}