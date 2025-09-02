'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, AlertTriangle, Check, X } from 'lucide-react'

interface PrivacyConsentDialogProps {
    isOpen: boolean
    onClose: () => void
    onConsent: (consentType: 'allow_pii' | 'redact_pii' | 'delete_pii') => void
    detectedPII: string[]
    analysisTitle: string
}

export default function PrivacyConsentDialog({
    isOpen,
    onClose,
    onConsent,
    detectedPII,
    analysisTitle
}: PrivacyConsentDialogProps) {
    const [selectedOption, setSelectedOption] = useState<'allow_pii' | 'redact_pii' | 'delete_pii'>('redact_pii')

    const handleSubmit = () => {
        onConsent(selectedOption)
        onClose()
    }

    const piiTypeLabels = {
        email: 'Email addresses',
        phone: 'Phone numbers',
        name: 'Personal names',
        address: 'Addresses',
        ssn: 'Social Security numbers',
        credit_card: 'Credit card numbers'
    }

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black bg-opacity-50"
                        onClick={onClose}
                    />

                    {/* Dialog */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto"
                    >
                        <div className="p-6">
                            {/* Header */}
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-yellow-100 rounded-lg">
                                    <Shield className="text-yellow-600" size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">
                                        Privacy Notice
                                    </h3>
                                    <p className="text-sm text-gray-600">
                                        Personal information detected
                                    </p>
                                </div>
                            </div>

                            {/* Warning */}
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                                <div className="flex gap-3">
                                    <AlertTriangle className="text-yellow-600 flex-shrink-0 mt-0.5" size={16} />
                                    <div>
                                        <p className="text-sm text-yellow-800 font-medium mb-2">
                                            We detected the following personal information in "{analysisTitle}":
                                        </p>
                                        <ul className="text-sm text-yellow-700 space-y-1">
                                            {detectedPII.map(type => (
                                                <li key={type} className="flex items-center gap-2">
                                                    <div className="w-1 h-1 bg-yellow-600 rounded-full" />
                                                    {piiTypeLabels[type as keyof typeof piiTypeLabels] || type}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* Options */}
                            <div className="space-y-3 mb-6">
                                <p className="text-sm font-medium text-gray-900">
                                    How would you like us to handle this information?
                                </p>

                                {/* Redact PII (Recommended) */}
                                <label className="flex items-start gap-3 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                                    <input
                                        type="radio"
                                        name="privacy-option"
                                        value="redact_pii"
                                        checked={selectedOption === 'redact_pii'}
                                        onChange={(e) => setSelectedOption(e.target.value as any)}
                                        className="mt-1"
                                    />
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-medium text-gray-900">
                                                Redact personal information
                                            </span>
                                            <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">
                                                Recommended
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-600">
                                            Replace personal information with [REDACTED] placeholders.
                                            Analysis will continue with anonymized content.
                                        </p>
                                    </div>
                                </label>

                                {/* Allow PII */}
                                <label className="flex items-start gap-3 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                                    <input
                                        type="radio"
                                        name="privacy-option"
                                        value="allow_pii"
                                        checked={selectedOption === 'allow_pii'}
                                        onChange={(e) => setSelectedOption(e.target.value as any)}
                                        className="mt-1"
                                    />
                                    <div className="flex-1">
                                        <span className="font-medium text-gray-900 block mb-1">
                                            Keep personal information
                                        </span>
                                        <p className="text-sm text-gray-600">
                                            Proceed with analysis including personal information.
                                            Data will be automatically deleted after 7 days.
                                        </p>
                                    </div>
                                </label>

                                {/* Delete Analysis */}
                                <label className="flex items-start gap-3 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                                    <input
                                        type="radio"
                                        name="privacy-option"
                                        value="delete_pii"
                                        checked={selectedOption === 'delete_pii'}
                                        onChange={(e) => setSelectedOption(e.target.value as any)}
                                        className="mt-1"
                                    />
                                    <div className="flex-1">
                                        <span className="font-medium text-gray-900 block mb-1">
                                            Cancel analysis
                                        </span>
                                        <p className="text-sm text-gray-600">
                                            Stop processing and delete all uploaded content immediately.
                                        </p>
                                    </div>
                                </label>
                            </div>

                            {/* Privacy Notice */}
                            <div className="bg-gray-50 rounded-lg p-4 mb-6">
                                <p className="text-xs text-gray-600 leading-relaxed">
                                    <strong>Privacy Commitment:</strong> We never store source videos permanently.
                                    All analyses are automatically deleted after 7 days unless explicitly saved.
                                    You can export your data at any time and request immediate deletion.
                                </p>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3">
                                <button
                                    onClick={onClose}
                                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    className="flex-1 px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
                                >
                                    Continue
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    )
}