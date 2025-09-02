'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Copy, Check } from 'lucide-react'
import ExportMenu from './ExportMenu'

interface SummaryData {
    brief: string
    standard: string
    deep: string
}

interface SummaryTabsProps {
    summary: SummaryData
    tags?: string[]
    classification?: {
        contentType: string
        safety?: {
            toxicity: number
            nsfw: number
            violence: number
        }
    }
    analysisId?: string
}

type TabType = 'brief' | 'standard' | 'deep'

export default function SummaryTabs({ summary, tags, classification, analysisId }: SummaryTabsProps) {
    const [activeTab, setActiveTab] = useState<TabType>('standard')
    const [copiedTab, setCopiedTab] = useState<TabType | null>(null)

    const tabs = [
        { id: 'brief' as TabType, label: 'Short', description: 'TL;DR' },
        { id: 'standard' as TabType, label: 'Medium', description: 'Paragraph' },
        { id: 'deep' as TabType, label: 'Detailed', description: 'Bullet Points' }
    ]

    const handleCopy = (content: string, tabId: TabType) => {
        navigator.clipboard.writeText(content)
        setCopiedTab(tabId)
        setTimeout(() => setCopiedTab(null), 2000)
    }

    const getSafetyColor = (score: number) => {
        if (score < 0.3) return 'text-green-600'
        if (score < 0.7) return 'text-yellow-600'
        return 'text-red-600'
    }

    const getContentRating = (safety?: { toxicity: number; nsfw: number; violence: number }) => {
        if (!safety) return 'G'
        const maxScore = Math.max(safety.toxicity, safety.nsfw, safety.violence)
        if (maxScore < 0.3) return 'G'
        if (maxScore < 0.7) return 'PG-13'
        return '18+'
    }

    return (
        <div className="bg-white border border-primary-gray rounded-2xl overflow-hidden">
            {/* Header with tabs */}
            <div className="border-b border-primary-gray">
                <div className="flex">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex-1 px-6 py-4 text-center transition-colors relative ${activeTab === tab.id
                                ? 'text-foreground bg-primary-gray/5'
                                : 'text-primary-gray hover:text-foreground hover:bg-primary-gray/5'
                                }`}
                        >
                            <div className="font-medium">{tab.label}</div>
                            <div className="text-xs opacity-70">{tab.description}</div>

                            {activeTab === tab.id && (
                                <motion.div
                                    layoutId="activeTab"
                                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground"
                                />
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* Content */}
            <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                    <h3 className="text-xl font-semibold text-foreground">Summary</h3>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => handleCopy(summary[activeTab], activeTab)}
                            className="p-2 text-primary-gray hover:text-foreground transition-colors"
                            title="Copy summary"
                        >
                            {copiedTab === activeTab ? (
                                <Check size={18} className="text-green-600" />
                            ) : (
                                <Copy size={18} />
                            )}
                        </button>
                        {analysisId && (
                            <ExportMenu
                                analysisId={analysisId}
                                availableTypes={['summary', 'complete']}
                            />
                        )}
                    </div>
                </div>

                {/* Summary content */}
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="prose prose-sm max-w-none"
                >
                    {activeTab === 'deep' ? (
                        <div
                            className="text-foreground leading-relaxed"
                            dangerouslySetInnerHTML={{
                                __html: summary[activeTab].replace(/\n/g, '<br>').replace(/•/g, '•')
                            }}
                        />
                    ) : (
                        <p className="text-foreground leading-relaxed">
                            {summary[activeTab]}
                        </p>
                    )}
                </motion.div>

                {/* Tags and classification */}
                {(tags || classification) && (
                    <div className="mt-6 pt-6 border-t border-primary-gray space-y-4">
                        {/* Tags */}
                        {tags && tags.length > 0 && (
                            <div>
                                <h4 className="text-sm font-medium text-foreground mb-2">Tags</h4>
                                <div className="flex flex-wrap gap-2">
                                    {tags.map((tag, index) => (
                                        <span
                                            key={index}
                                            className="px-3 py-1 bg-foreground text-background text-xs font-medium rounded-full"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Classification */}
                        {classification && (
                            <div className="flex items-center justify-between">
                                <div>
                                    <h4 className="text-sm font-medium text-foreground mb-1">Content Type</h4>
                                    <span className="px-2 py-1 bg-primary-gray/20 text-foreground text-xs rounded-full capitalize">
                                        {classification.contentType}
                                    </span>
                                </div>

                                {classification.safety && (
                                    <div className="text-right">
                                        <h4 className="text-sm font-medium text-foreground mb-1">Content Rating</h4>
                                        <div className="flex items-center gap-2">
                                            <span className="px-2 py-1 bg-primary-gray/20 text-foreground text-xs rounded-full font-mono">
                                                {getContentRating(classification.safety)}
                                            </span>
                                            <span className={`text-xs ${getSafetyColor(Math.max(
                                                classification.safety.toxicity,
                                                classification.safety.nsfw,
                                                classification.safety.violence
                                            ))}`}>
                                                {Math.round(Math.max(
                                                    classification.safety.toxicity,
                                                    classification.safety.nsfw,
                                                    classification.safety.violence
                                                ) * 100)}% risk
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}