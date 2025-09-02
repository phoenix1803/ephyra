'use client'

import Link from 'next/link'

export default function Header() {
    return (
        <header className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-sm border-b border-red-900/20">
            <div className="max-w-4xl mx-auto px-6">
                <div className="flex items-center justify-center h-16">
                    <Link href="/" className="text-2xl font-bold text-white hover:text-red-500 transition-colors">
                        EPHYRA
                    </Link>
                </div>
            </div>
        </header>
    )
}