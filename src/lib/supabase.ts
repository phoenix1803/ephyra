import { createClient as createSupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey)

// Server-side client with service role key
export const supabaseAdmin = createSupabaseClient(
    supabaseUrl,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Export createClient function for compatibility
export const createClient = () => supabase

// Database types
export interface Analysis {
    id: string
    source: 'youtube' | 'upload'
    status: 'queued' | 'processing' | 'completed' | 'error'
    url?: string
    title?: string
    channel?: string
    duration_sec?: number
    created_at: string
    updated_at: string
    user_id?: string
    options?: any
    error_message?: string
}

export interface Artifact {
    id: string
    analysis_id: string
    type: 'transcript' | 'summary' | 'chapters' | 'thumbnails' | 'classification'
    payload: any
    created_at: string
}

export interface SharedAnalysis {
    id: string
    analysis_id: string
    share_token: string
    created_at: string
    expires_at?: string
}