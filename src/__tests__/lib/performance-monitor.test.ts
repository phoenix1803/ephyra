import { PerformanceMonitor, MemoryCache } from '@/lib/performance-monitor'

describe('PerformanceMonitor', () => {
    let monitor: PerformanceMonitor

    beforeEach(() => {
        monitor = PerformanceMonitor.getInstance()
    })

    afterEach(() => {
        monitor.cleanup()
    })

    describe('recordMetric', () => {
        it('should record performance metrics', () => {
            const metric = {
                name: 'test-metric',
                value: 100,
                timestamp: Date.now()
            }

            monitor.recordMetric(metric)
            const metrics = monitor.getMetrics()

            expect(metrics).toContainEqual(metric)
        })

        it('should limit metrics to 100 entries', () => {
            // Record 150 metrics
            for (let i = 0; i < 150; i++) {
                monitor.recordMetric({
                    name: `metric-${i}`,
                    value: i,
                    timestamp: Date.now()
                })
            }

            const metrics = monitor.getMetrics()
            expect(metrics).toHaveLength(100)
            expect(metrics[0].name).toBe('metric-50') // Should start from 50th metric
        })
    })

    describe('measureFunction', () => {
        it('should measure function execution time', () => {
            const testFn = () => {
                // Simulate some work
                let sum = 0
                for (let i = 0; i < 1000; i++) {
                    sum += i
                }
                return sum
            }

            const result = monitor.measureFunction('test-function', testFn)
            const metrics = monitor.getMetrics()

            expect(result).toBe(499500) // Sum of 0 to 999
            expect(metrics.some(m => m.name === 'function:test-function')).toBe(true)
        })
    })

    describe('measureAsyncFunction', () => {
        it('should measure async function execution time', async () => {
            const testFn = async () => {
                await new Promise(resolve => setTimeout(resolve, 10))
                return 'done'
            }

            const result = await monitor.measureAsyncFunction('test-async', testFn)
            const metrics = monitor.getMetrics()

            expect(result).toBe('done')
            expect(metrics.some(m => m.name === 'async-function:test-async')).toBe(true)
        })
    })
})

describe('MemoryCache', () => {
    let cache: MemoryCache<string>

    beforeEach(() => {
        cache = new MemoryCache<string>(1000) // 1 second TTL for testing
    })

    afterEach(() => {
        cache.destroy()
    })

    describe('set and get', () => {
        it('should store and retrieve values', () => {
            cache.set('key1', 'value1')
            expect(cache.get('key1')).toBe('value1')
        })

        it('should return null for non-existent keys', () => {
            expect(cache.get('non-existent')).toBeNull()
        })

        it('should respect TTL', async () => {
            cache.set('key1', 'value1', 50) // 50ms TTL
            expect(cache.get('key1')).toBe('value1')

            await new Promise(resolve => setTimeout(resolve, 100))
            expect(cache.get('key1')).toBeNull()
        })
    })

    describe('has', () => {
        it('should return true for existing keys', () => {
            cache.set('key1', 'value1')
            expect(cache.has('key1')).toBe(true)
        })

        it('should return false for expired keys', async () => {
            cache.set('key1', 'value1', 50)
            await new Promise(resolve => setTimeout(resolve, 100))
            expect(cache.has('key1')).toBe(false)
        })
    })

    describe('delete', () => {
        it('should delete existing keys', () => {
            cache.set('key1', 'value1')
            expect(cache.delete('key1')).toBe(true)
            expect(cache.get('key1')).toBeNull()
        })

        it('should return false for non-existent keys', () => {
            expect(cache.delete('non-existent')).toBe(false)
        })
    })

    describe('clear', () => {
        it('should clear all entries', () => {
            cache.set('key1', 'value1')
            cache.set('key2', 'value2')
            cache.clear()

            expect(cache.get('key1')).toBeNull()
            expect(cache.get('key2')).toBeNull()
        })
    })

    describe('getStats', () => {
        it('should return cache statistics', () => {
            cache.set('key1', 'value1')
            cache.set('key2', 'value2')

            const stats = cache.getStats()
            expect(stats.size).toBe(2)
            expect(stats.keys).toContain('key1')
            expect(stats.keys).toContain('key2')
        })
    })
})