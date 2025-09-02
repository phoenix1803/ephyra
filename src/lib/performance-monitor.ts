/**
 * Performance monitoring and optimization utilities
 */

interface PerformanceMetric {
    name: string
    value: number
    timestamp: number
    metadata?: Record<string, any>
}

interface CacheEntry<T> {
    data: T
    timestamp: number
    ttl: number
}

export class PerformanceMonitor {
    private static instance: PerformanceMonitor
    private metrics: PerformanceMetric[] = []
    private observers: PerformanceObserver[] = []

    static getInstance(): PerformanceMonitor {
        if (!PerformanceMonitor.instance) {
            PerformanceMonitor.instance = new PerformanceMonitor()
        }
        return PerformanceMonitor.instance
    }

    private constructor() {
        this.initializeObservers()
    }

    private initializeObservers() {
        // Core Web Vitals observer
        if ('PerformanceObserver' in window) {
            try {
                const observer = new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                        this.recordMetric({
                            name: entry.name,
                            value: entry.startTime,
                            timestamp: Date.now(),
                            metadata: {
                                entryType: entry.entryType,
                                duration: (entry as any).duration
                            }
                        })
                    }
                })

                observer.observe({ entryTypes: ['navigation', 'paint', 'largest-contentful-paint'] })
                this.observers.push(observer)
            } catch (error) {
                console.warn('Performance observer not supported:', error)
            }
        }
    }

    recordMetric(metric: PerformanceMetric) {
        this.metrics.push(metric)

        // Keep only last 100 metrics to prevent memory leaks
        if (this.metrics.length > 100) {
            this.metrics = this.metrics.slice(-100)
        }

        // Log critical performance issues
        if (metric.name === 'largest-contentful-paint' && metric.value > 2500) {
            console.warn('Poor LCP detected:', metric.value)
        }
    }

    getMetrics(): PerformanceMetric[] {
        return [...this.metrics]
    }

    measureFunction<T>(name: string, fn: () => T): T {
        const start = performance.now()
        const result = fn()
        const end = performance.now()

        this.recordMetric({
            name: `function:${name}`,
            value: end - start,
            timestamp: Date.now()
        })

        return result
    }

    async measureAsyncFunction<T>(name: string, fn: () => Promise<T>): Promise<T> {
        const start = performance.now()
        const result = await fn()
        const end = performance.now()

        this.recordMetric({
            name: `async-function:${name}`,
            value: end - start,
            timestamp: Date.now()
        })

        return result
    }

    cleanup() {
        this.observers.forEach(observer => observer.disconnect())
        this.observers = []
        this.metrics = []
    }
}

/**
 * Memory-efficient cache with TTL support
 */
export class MemoryCache<T> {
    private cache = new Map<string, CacheEntry<T>>()
    private cleanupInterval: NodeJS.Timeout

    constructor(private defaultTTL: number = 300000) { // 5 minutes default
        // Cleanup expired entries every minute
        this.cleanupInterval = setInterval(() => {
            this.cleanup()
        }, 60000)
    }

    set(key: string, data: T, ttl?: number): void {
        const entry: CacheEntry<T> = {
            data,
            timestamp: Date.now(),
            ttl: ttl || this.defaultTTL
        }
        this.cache.set(key, entry)
    }

    get(key: string): T | null {
        const entry = this.cache.get(key)
        if (!entry) return null

        const now = Date.now()
        if (now - entry.timestamp > entry.ttl) {
            this.cache.delete(key)
            return null
        }

        return entry.data
    }

    has(key: string): boolean {
        return this.get(key) !== null
    }

    delete(key: string): boolean {
        return this.cache.delete(key)
    }

    clear(): void {
        this.cache.clear()
    }

    private cleanup(): void {
        const now = Date.now()
        for (const [key, entry] of this.cache.entries()) {
            if (now - entry.timestamp > entry.ttl) {
                this.cache.delete(key)
            }
        }
    }

    destroy(): void {
        clearInterval(this.cleanupInterval)
        this.clear()
    }

    getStats() {
        return {
            size: this.cache.size,
            keys: Array.from(this.cache.keys())
        }
    }
}

/**
 * Image optimization utilities
 */
export class ImageOptimizer {
    private static cache = new MemoryCache<string>(600000) // 10 minutes

    static async optimizeImage(
        file: File,
        maxWidth: number = 1920,
        maxHeight: number = 1080,
        quality: number = 0.8
    ): Promise<Blob> {
        return new Promise((resolve, reject) => {
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')
            const img = new Image()

            img.onload = () => {
                // Calculate new dimensions
                let { width, height } = img

                if (width > maxWidth) {
                    height = (height * maxWidth) / width
                    width = maxWidth
                }

                if (height > maxHeight) {
                    width = (width * maxHeight) / height
                    height = maxHeight
                }

                canvas.width = width
                canvas.height = height

                // Draw and compress
                ctx?.drawImage(img, 0, 0, width, height)
                canvas.toBlob(
                    (blob) => {
                        if (blob) {
                            resolve(blob)
                        } else {
                            reject(new Error('Failed to optimize image'))
                        }
                    },
                    'image/jpeg',
                    quality
                )
            }

            img.onerror = () => reject(new Error('Failed to load image'))
            img.src = URL.createObjectURL(file)
        })
    }

    static generateThumbnail(file: File, size: number = 200): Promise<Blob> {
        return this.optimizeImage(file, size, size, 0.7)
    }
}

/**
 * Lazy loading utilities
 */
export class LazyLoader {
    private static observer: IntersectionObserver | null = null
    private static callbacks = new Map<Element, () => void>()

    static initialize() {
        if (!this.observer && 'IntersectionObserver' in window) {
            this.observer = new IntersectionObserver(
                (entries) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) {
                            const callback = this.callbacks.get(entry.target)
                            if (callback) {
                                callback()
                                this.unobserve(entry.target)
                            }
                        }
                    })
                },
                {
                    rootMargin: '50px'
                }
            )
        }
    }

    static observe(element: Element, callback: () => void) {
        if (!this.observer) this.initialize()

        if (this.observer) {
            this.callbacks.set(element, callback)
            this.observer.observe(element)
        } else {
            // Fallback for browsers without IntersectionObserver
            callback()
        }
    }

    static unobserve(element: Element) {
        if (this.observer) {
            this.observer.unobserve(element)
            this.callbacks.delete(element)
        }
    }

    static cleanup() {
        if (this.observer) {
            this.observer.disconnect()
            this.callbacks.clear()
        }
    }
}

/**
 * Bundle size analyzer
 */
export class BundleAnalyzer {
    static analyzeChunks() {
        if (typeof window !== 'undefined' && 'performance' in window) {
            const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]

            const jsChunks = resources.filter(resource =>
                resource.name.includes('.js') &&
                resource.name.includes('/_next/')
            )

            const cssChunks = resources.filter(resource =>
                resource.name.includes('.css') &&
                resource.name.includes('/_next/')
            )

            return {
                javascript: {
                    count: jsChunks.length,
                    totalSize: jsChunks.reduce((sum, chunk) => sum + (chunk.transferSize || 0), 0),
                    chunks: jsChunks.map(chunk => ({
                        name: chunk.name.split('/').pop(),
                        size: chunk.transferSize,
                        loadTime: chunk.responseEnd - chunk.requestStart
                    }))
                },
                css: {
                    count: cssChunks.length,
                    totalSize: cssChunks.reduce((sum, chunk) => sum + (chunk.transferSize || 0), 0),
                    chunks: cssChunks.map(chunk => ({
                        name: chunk.name.split('/').pop(),
                        size: chunk.transferSize,
                        loadTime: chunk.responseEnd - chunk.requestStart
                    }))
                }
            }
        }

        return null
    }

    static logBundleStats() {
        const stats = this.analyzeChunks()
        if (stats) {
            console.group('Bundle Analysis')
            console.log('JavaScript:', stats.javascript)
            console.log('CSS:', stats.css)
            console.groupEnd()
        }
    }
}

// Initialize performance monitoring
if (typeof window !== 'undefined') {
    PerformanceMonitor.getInstance()
    LazyLoader.initialize()
}