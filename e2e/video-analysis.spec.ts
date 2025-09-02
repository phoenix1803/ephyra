import { test, expect } from '@playwright/test'

test.describe('Video Analysis Flow', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/')
    })

    test('should display the main interface', async ({ page }) => {
        // Check for main elements
        await expect(page.getByText('EPHYRA')).toBeVisible()
        await expect(page.getByPlaceholder('Paste YouTube URL or upload video file')).toBeVisible()
        await expect(page.getByText('Analyze')).toBeVisible()
    })

    test('should validate YouTube URL input', async ({ page }) => {
        const input = page.getByPlaceholder('Paste YouTube URL or upload video file')
        const analyzeButton = page.getByText('Analyze')

        // Test invalid URL
        await input.fill('invalid-url')
        await expect(analyzeButton).toBeDisabled()

        // Test valid YouTube URL
        await input.fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        await expect(analyzeButton).toBeEnabled()
    })

    test('should handle file upload', async ({ page }) => {
        // Create a mock video file
        const fileContent = Buffer.from('fake video content')

        // Set up file chooser handler
        page.on('filechooser', async (fileChooser) => {
            await fileChooser.setFiles({
                name: 'test-video.mp4',
                mimeType: 'video/mp4',
                buffer: fileContent,
            })
        })

        // Trigger file upload
        await page.getByText('Choose File').click()

        // Verify file is selected
        await expect(page.getByText('test-video.mp4')).toBeVisible()
        await expect(page.getByText('Analyze')).toBeEnabled()
    })

    test('should show progress during analysis', async ({ page }) => {
        // Mock the analysis API
        await page.route('/api/analyze', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ id: 'test-analysis-id' })
            })
        })

        await page.route('/api/progress/test-analysis-id', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'text/event-stream',
                body: 'data: {"status": "processing", "message": "Extracting audio..."}\n\n'
            })
        })

        // Start analysis
        const input = page.getByPlaceholder('Paste YouTube URL or upload video file')
        await input.fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        await page.getByText('Analyze').click()

        // Check for progress indicators
        await expect(page.getByText('Extracting audio...')).toBeVisible()
    })

    test('should display results after analysis', async ({ page }) => {
        const mockResult = {
            id: 'test-analysis',
            title: 'Test Video',
            transcript: [
                { start: 0, end: 5, text: 'Hello world' }
            ],
            summary: {
                brief: 'This is a test video',
                standard: 'A more detailed summary',
                deep: 'Deep analysis of the content'
            },
            chapters: [
                { startSec: 0, endSec: 30, title: 'Introduction' }
            ],
            tags: ['test', 'demo'],
            thumbnails: []
        }

        // Mock successful analysis
        await page.route('/api/analyze', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ id: 'test-analysis' })
            })
        })

        await page.route('/api/progress/test-analysis', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'text/event-stream',
                body: `data: {"status": "completed", "result": ${JSON.stringify(mockResult)}}\n\n`
            })
        })

        // Start and complete analysis
        const input = page.getByPlaceholder('Paste YouTube URL or upload video file')
        await input.fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        await page.getByText('Analyze').click()

        // Check for results
        await expect(page.getByText('Test Video')).toBeVisible()
        await expect(page.getByText('This is a test video')).toBeVisible()
        await expect(page.getByText('Hello world')).toBeVisible()
    })

    test('should handle analysis errors', async ({ page }) => {
        // Mock failed analysis
        await page.route('/api/analyze', async (route) => {
            await route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ error: 'Analysis failed' })
            })
        })

        // Start analysis
        const input = page.getByPlaceholder('Paste YouTube URL or upload video file')
        await input.fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        await page.getByText('Analyze').click()

        // Check for error message
        await expect(page.getByText(/error/i)).toBeVisible()
    })
})

test.describe('Mobile Responsiveness', () => {
    test.use({ viewport: { width: 375, height: 667 } }) // iPhone SE size

    test('should be responsive on mobile', async ({ page }) => {
        await page.goto('/')

        // Check mobile layout
        await expect(page.getByText('EPHYRA')).toBeVisible()

        // Input should be full width on mobile
        const input = page.getByPlaceholder('Paste YouTube URL or upload video file')
        const inputBox = await input.boundingBox()
        expect(inputBox?.width).toBeGreaterThan(300)
    })

    test('should handle touch interactions', async ({ page }) => {
        await page.goto('/')

        // Test touch on analyze button
        const analyzeButton = page.getByText('Analyze')
        await analyzeButton.tap()

        // Should show validation message for empty input
        await expect(page.getByText(/required/i)).toBeVisible()
    })
})

test.describe('Accessibility', () => {
    test('should have proper ARIA labels', async ({ page }) => {
        await page.goto('/')

        // Check for ARIA labels
        await expect(page.getByRole('textbox', { name: /url or upload/i })).toBeVisible()
        await expect(page.getByRole('button', { name: /analyze/i })).toBeVisible()
    })

    test('should be keyboard navigable', async ({ page }) => {
        await page.goto('/')

        // Tab through elements
        await page.keyboard.press('Tab')
        await expect(page.getByPlaceholder('Paste YouTube URL or upload video file')).toBeFocused()

        await page.keyboard.press('Tab')
        await expect(page.getByText('Analyze')).toBeFocused()
    })

    test('should have sufficient color contrast', async ({ page }) => {
        await page.goto('/')

        // This would require additional accessibility testing tools
        // For now, we'll just check that text is visible
        await expect(page.getByText('EPHYRA')).toBeVisible()
        await expect(page.getByText('Analyze')).toBeVisible()
    })
})