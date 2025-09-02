import Link from 'next/link'

export default function Footer() {
    return (
        <footer className="border-t border-gray-800 py-8">
            <div className="max-w-4xl mx-auto px-6">
                <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
                    <div className="text-sm text-gray-500">
                        © 2024 Ephyra. All rights reserved.
                    </div>

                    <div className="flex items-center space-x-6 text-sm">
                        <Link href="/privacy" className="text-gray-500 hover:text-white transition-colors">
                            Privacy
                        </Link>
                        <Link href="/terms" className="text-gray-500 hover:text-white transition-colors">
                            Terms
                        </Link>
                        <Link href="/contact" className="text-gray-500 hover:text-white transition-colors">
                            Contact
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    )
}