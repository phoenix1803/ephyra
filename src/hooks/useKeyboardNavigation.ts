import { useEffect, useCallback } from 'react'

interface KeyboardNavigationOptions {
    onEscape?: () => void
    onEnter?: () => void
    onArrowUp?: () => void
    onArrowDown?: () => void
    onArrowLeft?: () => void
    onArrowRight?: () => void
    onSpace?: () => void
    onTab?: () => void
    onShiftTab?: () => void
    disabled?: boolean
}

export function useKeyboardNavigation(options: KeyboardNavigationOptions) {
    const {
        onEscape,
        onEnter,
        onArrowUp,
        onArrowDown,
        onArrowLeft,
        onArrowRight,
        onSpace,
        onTab,
        onShiftTab,
        disabled = false
    } = options

    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        if (disabled) return

        switch (event.key) {
            case 'Escape':
                onEscape?.()
                break
            case 'Enter':
                onEnter?.()
                break
            case 'ArrowUp':
                event.preventDefault()
                onArrowUp?.()
                break
            case 'ArrowDown':
                event.preventDefault()
                onArrowDown?.()
                break
            case 'ArrowLeft':
                event.preventDefault()
                onArrowLeft?.()
                break
            case 'ArrowRight':
                event.preventDefault()
                onArrowRight?.()
                break
            case ' ':
                event.preventDefault()
                onSpace?.()
                break
            case 'Tab':
                if (event.shiftKey) {
                    onShiftTab?.()
                } else {
                    onTab?.()
                }
                break
        }
    }, [disabled, onEscape, onEnter, onArrowUp, onArrowDown, onArrowLeft, onArrowRight, onSpace, onTab, onShiftTab])

    useEffect(() => {
        if (!disabled) {
            document.addEventListener('keydown', handleKeyDown)
            return () => document.removeEventListener('keydown', handleKeyDown)
        }
    }, [handleKeyDown, disabled])
}

/**
 * Hook for managing focus trap within a component
 */
export function useFocusTrap(isActive: boolean) {
    useEffect(() => {
        if (!isActive) return

        const focusableElements = document.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )

        const firstElement = focusableElements[0] as HTMLElement
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement

        const handleTabKey = (e: KeyboardEvent) => {
            if (e.key !== 'Tab') return

            if (e.shiftKey) {
                if (document.activeElement === firstElement) {
                    e.preventDefault()
                    lastElement?.focus()
                }
            } else {
                if (document.activeElement === lastElement) {
                    e.preventDefault()
                    firstElement?.focus()
                }
            }
        }

        document.addEventListener('keydown', handleTabKey)
        firstElement?.focus()

        return () => {
            document.removeEventListener('keydown', handleTabKey)
        }
    }, [isActive])
}

/**
 * Hook for managing roving tabindex in lists
 */
export function useRovingTabIndex(items: HTMLElement[], activeIndex: number) {
    useEffect(() => {
        items.forEach((item, index) => {
            if (item) {
                item.tabIndex = index === activeIndex ? 0 : -1
            }
        })
    }, [items, activeIndex])
}