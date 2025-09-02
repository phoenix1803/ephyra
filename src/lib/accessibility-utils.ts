/**
 * Accessibility utilities for WCAG compliance
 */

/**
 * Generate unique IDs for ARIA relationships
 */
export function generateId(prefix: string = 'ephyra'): string {
    return `${prefix}-${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Announce text to screen readers
 */
export function announceToScreenReader(message: string, priority: 'polite' | 'assertive' = 'polite') {
    const announcement = document.createElement('div')
    announcement.setAttribute('aria-live', priority)
    announcement.setAttribute('aria-atomic', 'true')
    announcement.className = 'sr-only'
    announcement.textContent = message

    document.body.appendChild(announcement)

    // Remove after announcement
    setTimeout(() => {
        document.body.removeChild(announcement)
    }, 1000)
}

/**
 * Check if an element is visible to screen readers
 */
export function isVisibleToScreenReader(element: HTMLElement): boolean {
    const style = window.getComputedStyle(element)
    return !(
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        element.hasAttribute('aria-hidden') ||
        element.getAttribute('aria-hidden') === 'true'
    )
}

/**
 * Get all focusable elements within a container
 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
    const focusableSelectors = [
        'button:not([disabled])',
        '[href]',
        'input:not([disabled])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])',
        '[contenteditable="true"]'
    ].join(', ')

    return Array.from(container.querySelectorAll(focusableSelectors))
        .filter(element => isVisibleToScreenReader(element as HTMLElement)) as HTMLElement[]
}

/**
 * Manage focus restoration
 */
export class FocusManager {
    private previousFocus: HTMLElement | null = null

    saveFocus() {
        this.previousFocus = document.activeElement as HTMLElement
    }

    restoreFocus() {
        if (this.previousFocus && document.contains(this.previousFocus)) {
            this.previousFocus.focus()
        }
    }

    focusFirst(container: HTMLElement) {
        const focusableElements = getFocusableElements(container)
        if (focusableElements.length > 0) {
            focusableElements[0].focus()
        }
    }

    focusLast(container: HTMLElement) {
        const focusableElements = getFocusableElements(container)
        if (focusableElements.length > 0) {
            focusableElements[focusableElements.length - 1].focus()
        }
    }
}

/**
 * Color contrast utilities
 */
export class ColorContrast {
    /**
     * Calculate relative luminance of a color
     */
    static getLuminance(r: number, g: number, b: number): number {
        const [rs, gs, bs] = [r, g, b].map(c => {
            c = c / 255
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
        })
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
    }

    /**
     * Calculate contrast ratio between two colors
     */
    static getContrastRatio(color1: [number, number, number], color2: [number, number, number]): number {
        const lum1 = this.getLuminance(...color1)
        const lum2 = this.getLuminance(...color2)
        const brightest = Math.max(lum1, lum2)
        const darkest = Math.min(lum1, lum2)
        return (brightest + 0.05) / (darkest + 0.05)
    }

    /**
     * Check if contrast ratio meets WCAG standards
     */
    static meetsWCAG(
        color1: [number, number, number],
        color2: [number, number, number],
        level: 'AA' | 'AAA' = 'AA',
        size: 'normal' | 'large' = 'normal'
    ): boolean {
        const ratio = this.getContrastRatio(color1, color2)

        if (level === 'AAA') {
            return size === 'large' ? ratio >= 4.5 : ratio >= 7
        } else {
            return size === 'large' ? ratio >= 3 : ratio >= 4.5
        }
    }
}

/**
 * Reduced motion utilities
 */
export function prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * High contrast mode detection
 */
export function prefersHighContrast(): boolean {
    return window.matchMedia('(prefers-contrast: high)').matches
}

/**
 * Screen reader detection
 */
export function isScreenReaderActive(): boolean {
    // This is a heuristic - not 100% reliable
    return (
        navigator.userAgent.includes('NVDA') ||
        navigator.userAgent.includes('JAWS') ||
        navigator.userAgent.includes('VoiceOver') ||
        window.speechSynthesis?.speaking === true
    )
}

/**
 * ARIA live region manager
 */
export class LiveRegionManager {
    private static instance: LiveRegionManager
    private politeRegion: HTMLElement | null = null
    private assertiveRegion: HTMLElement | null = null

    static getInstance(): LiveRegionManager {
        if (!LiveRegionManager.instance) {
            LiveRegionManager.instance = new LiveRegionManager()
        }
        return LiveRegionManager.instance
    }

    private constructor() {
        this.createLiveRegions()
    }

    private createLiveRegions() {
        // Polite live region
        this.politeRegion = document.createElement('div')
        this.politeRegion.setAttribute('aria-live', 'polite')
        this.politeRegion.setAttribute('aria-atomic', 'true')
        this.politeRegion.className = 'sr-only'
        document.body.appendChild(this.politeRegion)

        // Assertive live region
        this.assertiveRegion = document.createElement('div')
        this.assertiveRegion.setAttribute('aria-live', 'assertive')
        this.assertiveRegion.setAttribute('aria-atomic', 'true')
        this.assertiveRegion.className = 'sr-only'
        document.body.appendChild(this.assertiveRegion)
    }

    announce(message: string, priority: 'polite' | 'assertive' = 'polite') {
        const region = priority === 'assertive' ? this.assertiveRegion : this.politeRegion
        if (region) {
            region.textContent = message
            // Clear after announcement
            setTimeout(() => {
                region.textContent = ''
            }, 1000)
        }
    }
}

/**
 * Keyboard navigation helpers
 */
export class KeyboardNavigation {
    /**
     * Handle arrow key navigation in a grid
     */
    static handleGridNavigation(
        event: KeyboardEvent,
        currentIndex: number,
        totalItems: number,
        columns: number,
        onNavigate: (newIndex: number) => void
    ) {
        const rows = Math.ceil(totalItems / columns)
        const currentRow = Math.floor(currentIndex / columns)
        const currentCol = currentIndex % columns

        let newIndex = currentIndex

        switch (event.key) {
            case 'ArrowUp':
                if (currentRow > 0) {
                    newIndex = Math.max(0, currentIndex - columns)
                }
                break
            case 'ArrowDown':
                if (currentRow < rows - 1) {
                    newIndex = Math.min(totalItems - 1, currentIndex + columns)
                }
                break
            case 'ArrowLeft':
                if (currentCol > 0) {
                    newIndex = currentIndex - 1
                }
                break
            case 'ArrowRight':
                if (currentCol < columns - 1 && currentIndex < totalItems - 1) {
                    newIndex = currentIndex + 1
                }
                break
            case 'Home':
                newIndex = currentRow * columns
                break
            case 'End':
                newIndex = Math.min(totalItems - 1, (currentRow + 1) * columns - 1)
                break
        }

        if (newIndex !== currentIndex) {
            event.preventDefault()
            onNavigate(newIndex)
        }
    }

    /**
     * Handle arrow key navigation in a list
     */
    static handleListNavigation(
        event: KeyboardEvent,
        currentIndex: number,
        totalItems: number,
        onNavigate: (newIndex: number) => void,
        wrap: boolean = false
    ) {
        let newIndex = currentIndex

        switch (event.key) {
            case 'ArrowUp':
                newIndex = currentIndex > 0 ? currentIndex - 1 : (wrap ? totalItems - 1 : 0)
                break
            case 'ArrowDown':
                newIndex = currentIndex < totalItems - 1 ? currentIndex + 1 : (wrap ? 0 : totalItems - 1)
                break
            case 'Home':
                newIndex = 0
                break
            case 'End':
                newIndex = totalItems - 1
                break
        }

        if (newIndex !== currentIndex) {
            event.preventDefault()
            onNavigate(newIndex)
        }
    }
}