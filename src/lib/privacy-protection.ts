import { GoogleGenerativeAI } from '@google/generative-ai'

interface PIIDetectionResult {
    hasPII: boolean
    detectedTypes: string[]
    redactedText: string
    confidence: number
}

interface PIIEntity {
    type: 'email' | 'phone' | 'name' | 'address' | 'ssn' | 'credit_card'
    text: string
    start: number
    end: number
    confidence: number
}

export class PrivacyProtection {
    private genAI: any
    private model: any

    constructor() {
        const apiKey = process.env.GEMINI_API_KEY
        if (!apiKey) {
            throw new Error('GEMINI_API_KEY environment variable is required')
        }
        this.genAI = new GoogleGenerativeAI(apiKey)
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
    }

    /**
     * Detect and redact PII from text using Gemini AI
     */
    async detectAndRedactPII(text: string): Promise<PIIDetectionResult> {
        try {
            const prompt = `Analyze the following text for personally identifiable information (PII) and return a JSON response with:
1. Whether PII was detected
2. Types of PII found (email, phone, name, address, ssn, credit_card)
3. The text with PII redacted using [REDACTED_TYPE] format
4. Confidence score (0-1)

Text to analyze:
"${text}"

Respond only with valid JSON in this format:
{
  "hasPII": boolean,
  "detectedTypes": ["type1", "type2"],
  "redactedText": "text with [REDACTED_EMAIL] etc",
  "confidence": 0.95
}`

            const result = await this.model.generateContent(prompt)
            const responseText = result.response.text()

            try {
                const parsed = JSON.parse(responseText)
                return {
                    hasPII: parsed.hasPII || false,
                    detectedTypes: parsed.detectedTypes || [],
                    redactedText: parsed.redactedText || text,
                    confidence: parsed.confidence || 0
                }
            } catch {
                // Fallback to regex-based detection if AI fails
                return this.regexBasedPIIDetection(text)
            }
        } catch (error) {
            console.error('PII detection error:', error)
            return this.regexBasedPIIDetection(text)
        }
    }

    /**
     * Fallback regex-based PII detection
     */
    private regexBasedPIIDetection(text: string): PIIDetectionResult {
        const patterns = {
            email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
            phone: /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/g,
            ssn: /\b\d{3}-?\d{2}-?\d{4}\b/g,
            credit_card: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g
        }

        let redactedText = text
        const detectedTypes: string[] = []
        let hasPII = false

        Object.entries(patterns).forEach(([type, pattern]) => {
            if (pattern.test(text)) {
                hasPII = true
                detectedTypes.push(type)
                redactedText = redactedText.replace(pattern, `[REDACTED_${type.toUpperCase()}]`)
            }
        })

        return {
            hasPII,
            detectedTypes,
            redactedText,
            confidence: hasPII ? 0.8 : 0.9
        }
    }

    /**
     * Process transcript segments for PII
     */
    async processTranscriptForPII(transcript: Array<{ start: number; end: number; text: string }>) {
        const processedSegments = []
        let hasPIIDetected = false
        const allDetectedTypes = new Set<string>()

        for (const segment of transcript) {
            const piiResult = await this.detectAndRedactPII(segment.text)

            if (piiResult.hasPII) {
                hasPIIDetected = true
                piiResult.detectedTypes.forEach(type => allDetectedTypes.add(type))
            }

            processedSegments.push({
                ...segment,
                originalText: segment.text,
                text: piiResult.redactedText,
                hasPII: piiResult.hasPII,
                piiTypes: piiResult.detectedTypes
            })
        }

        return {
            segments: processedSegments,
            hasPII: hasPIIDetected,
            detectedTypes: Array.from(allDetectedTypes)
        }
    }
}

/**
 * Data retention and cleanup utilities
 */
export class DataRetention {
    /**
     * Mark analysis for deletion after 7 days
     */
    static async scheduleAnalysisDeletion(analysisId: string) {
        const deletionDate = new Date()
        deletionDate.setDate(deletionDate.getDate() + 7)

        // This would typically be handled by a background job
        // For now, we'll store the deletion date in the database
        const { supabaseAdmin } = await import('./supabase')

        await supabaseAdmin
            .from('analyses')
            .update({
                scheduled_deletion: deletionDate.toISOString(),
                updated_at: new Date().toISOString()
            })
            .eq('id', analysisId)
    }

    /**
     * Delete analysis and all associated data
     */
    static async deleteAnalysisCompletely(analysisId: string) {
        const { supabaseAdmin } = await import('./supabase')

        try {
            // Delete artifacts
            await supabaseAdmin
                .from('artifacts')
                .delete()
                .eq('analysis_id', analysisId)

            // Delete shared analyses
            await supabaseAdmin
                .from('shared_analyses')
                .delete()
                .eq('analysis_id', analysisId)

            // Delete files from storage
            const { data: files } = await supabaseAdmin.storage
                .from('analysis-files')
                .list(`${analysisId}/`)

            if (files && files.length > 0) {
                const filePaths = files.map(file => `${analysisId}/${file.name}`)
                await supabaseAdmin.storage
                    .from('analysis-files')
                    .remove(filePaths)
            }

            // Delete thumbnails from storage
            const { data: thumbnails } = await supabaseAdmin.storage
                .from('thumbnails')
                .list(`${analysisId}/`)

            if (thumbnails && thumbnails.length > 0) {
                const thumbnailPaths = thumbnails.map(thumb => `${analysisId}/${thumb.name}`)
                await supabaseAdmin.storage
                    .from('thumbnails')
                    .remove(thumbnailPaths)
            }

            // Finally delete the analysis record
            await supabaseAdmin
                .from('analyses')
                .delete()
                .eq('id', analysisId)

            console.log(`Analysis ${analysisId} completely deleted`)
            return true
        } catch (error) {
            console.error(`Failed to delete analysis ${analysisId}:`, error)
            return false
        }
    }

    /**
     * Get analyses scheduled for deletion
     */
    static async getAnalysesForDeletion() {
        const { supabaseAdmin } = await import('./supabase')

        const { data, error } = await supabaseAdmin
            .from('analyses')
            .select('id, title, scheduled_deletion')
            .lt('scheduled_deletion', new Date().toISOString())
            .is('user_saved', false)

        if (error) {
            console.error('Error fetching analyses for deletion:', error)
            return []
        }

        return data || []
    }

    /**
     * Background job to clean up expired analyses
     */
    static async runCleanupJob() {
        const analysesToDelete = await this.getAnalysesForDeletion()

        for (const analysis of analysesToDelete) {
            console.log(`Deleting expired analysis: ${analysis.id}`)
            await this.deleteAnalysisCompletely(analysis.id)
        }

        return analysesToDelete.length
    }
}

/**
 * User consent and privacy controls
 */
export class PrivacyConsent {
    /**
     * Record user consent for PII processing
     */
    static async recordConsent(analysisId: string, consentType: 'allow_pii' | 'redact_pii' | 'delete_pii') {
        const { supabaseAdmin } = await import('./supabase')

        await supabaseAdmin
            .from('analyses')
            .update({
                privacy_consent: consentType,
                consent_timestamp: new Date().toISOString(),
                updated_at: new Date().toISOString()
            })
            .eq('id', analysisId)
    }

    /**
     * Check if user has consented to PII processing
     */
    static async hasValidConsent(analysisId: string): Promise<boolean> {
        const { supabaseAdmin } = await import('./supabase')

        const { data } = await supabaseAdmin
            .from('analyses')
            .select('privacy_consent, consent_timestamp')
            .eq('id', analysisId)
            .single()

        return data?.privacy_consent === 'allow_pii'
    }
}