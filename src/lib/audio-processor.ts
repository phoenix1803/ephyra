import { exec } from 'child_process'
import { promisify } from 'util'
import { supabase } from './supabase'
import path from 'path'
import fs from 'fs/promises'

const execAsync = promisify(exec)

interface AudioData {
    audioUrl: string
    duration: number
    metadata?: {
        title: string
        author: string
        thumbnail?: string
    }
}

export async function extractYouTubeAudio(url: string): Promise<AudioData> {
    try {
        // Create temporary directory for processing
        const tempDir = path.join(process.cwd(), 'temp')
        await fs.mkdir(tempDir, { recursive: true })

        const outputPath = path.join(tempDir, `audio_${Date.now()}.mp3`)

        // Use yt-dlp to extract audio and metadata
        const ytDlpCommand = `yt-dlp --extract-audio --audio-format mp3 --audio-quality 0 -o "${outputPath.replace('.mp3', '.%(ext)s')}" --print-json "${url}"`

        const { stdout } = await execAsync(ytDlpCommand)

        // Parse metadata from yt-dlp output
        const lines = stdout.trim().split('\n')
        const metadataLine = lines.find(line => line.startsWith('{'))
        let metadata = undefined

        if (metadataLine) {
            try {
                const videoInfo = JSON.parse(metadataLine)
                metadata = {
                    title: videoInfo.title || 'Unknown Title',
                    author: videoInfo.uploader || videoInfo.channel || 'Unknown Author',
                    thumbnail: videoInfo.thumbnail
                }
            } catch (e) {
                console.warn('Failed to parse video metadata:', e)
            }
        }

        // Get audio duration using ffprobe
        const durationCommand = `ffprobe -v quiet -show_entries format=duration -of csv=p=0 "${outputPath}"`
        const { stdout: durationOutput } = await execAsync(durationCommand)
        const duration = Math.round(parseFloat(durationOutput.trim()))

        // Upload audio file to Supabase Storage
        const audioBuffer = await fs.readFile(outputPath)
        const fileName = `audio/${Date.now()}_${Math.random().toString(36).substring(7)}.mp3`

        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('temp-files')
            .upload(fileName, audioBuffer, {
                contentType: 'audio/mpeg'
            })

        if (uploadError) {
            throw new Error(`Failed to upload audio: ${uploadError.message}`)
        }

        // Get public URL
        const { data: urlData } = supabase.storage
            .from('temp-files')
            .getPublicUrl(fileName)

        // Clean up temporary file
        await fs.unlink(outputPath).catch(console.warn)

        return {
            audioUrl: urlData.publicUrl,
            duration,
            metadata
        }

    } catch (error) {
        console.error('YouTube audio extraction error:', error)
        throw new Error(`Failed to extract audio from YouTube: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
}

export async function processVideoFile(fileKey: string): Promise<AudioData> {
    try {
        // Download file from Supabase Storage
        const { data: fileData, error: downloadError } = await supabase.storage
            .from('uploads')
            .download(fileKey)

        if (downloadError) {
            throw new Error(`Failed to download file: ${downloadError.message}`)
        }

        // Create temporary directory
        const tempDir = path.join(process.cwd(), 'temp')
        await fs.mkdir(tempDir, { recursive: true })

        const inputPath = path.join(tempDir, `input_${Date.now()}.mp4`)
        const outputPath = path.join(tempDir, `audio_${Date.now()}.mp3`)

        // Save uploaded file temporarily
        const buffer = Buffer.from(await fileData.arrayBuffer())
        await fs.writeFile(inputPath, buffer)

        // Extract audio using ffmpeg
        const ffmpegCommand = `ffmpeg -i "${inputPath}" -vn -acodec libmp3lame -ar 16000 -ac 1 -ab 128k "${outputPath}"`
        await execAsync(ffmpegCommand)

        // Get duration
        const durationCommand = `ffprobe -v quiet -show_entries format=duration -of csv=p=0 "${outputPath}"`
        const { stdout: durationOutput } = await execAsync(durationCommand)
        const duration = Math.round(parseFloat(durationOutput.trim()))

        // Upload processed audio to Supabase Storage
        const audioBuffer = await fs.readFile(outputPath)
        const fileName = `audio/${Date.now()}_${Math.random().toString(36).substring(7)}.mp3`

        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('temp-files')
            .upload(fileName, audioBuffer, {
                contentType: 'audio/mpeg'
            })

        if (uploadError) {
            throw new Error(`Failed to upload processed audio: ${uploadError.message}`)
        }

        // Get public URL
        const { data: urlData } = supabase.storage
            .from('temp-files')
            .getPublicUrl(fileName)

        // Clean up temporary files
        await Promise.all([
            fs.unlink(inputPath).catch(console.warn),
            fs.unlink(outputPath).catch(console.warn)
        ])

        return {
            audioUrl: urlData.publicUrl,
            duration
        }

    } catch (error) {
        console.error('Video file processing error:', error)
        throw new Error(`Failed to process video file: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
}