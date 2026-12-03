'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { CheckCircle2, X, Sparkles } from 'lucide-react'

interface GoogleWelcomeModalProps {
    displayName: string
}

export function GoogleWelcomeModal({ displayName }: GoogleWelcomeModalProps) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const isGoogleWelcome = searchParams.get('welcome') === 'google'

    const [visible, setVisible] = useState(isGoogleWelcome)

    useEffect(() => {
        if (!isGoogleWelcome) return

        setVisible(true)
        // Clean the query parameter from the URL without reloading
        router.replace('/dashboard', { scroll: false })

        const timer = setTimeout(() => {
            setVisible(false)
        }, 5000)

        return () => clearTimeout(timer)
    }, [isGoogleWelcome, router])

    if (!visible) return null

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="google-welcome-title"
            className="fixed top-0 left-0 z-50 flex h-screen w-screen items-center justify-center bg-zinc-950/45 backdrop-blur-[2px] p-4"
        >
            <div className="relative w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl border border-zinc-200 text-center space-y-4">
                <button
                    type="button"
                    onClick={() => setVisible(false)}
                    aria-label="Close welcome message"
                    className="absolute right-4 top-4 rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors cursor-pointer"
                >
                    <X size={18} />
                </button>

                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200">
                    <CheckCircle2 size={24} />
                </div>

                <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D4A3E]">
                        <Sparkles size={13} />
                        <span>Google Sign-In Confirmed</span>
                    </div>
                    <h2 id="google-welcome-title" className="font-serif text-2xl font-bold text-zinc-900">
                        Welcome, {displayName}!
                    </h2>
                    <p className="text-sm text-zinc-600 leading-relaxed">
                        You&apos;re signed in to your AuthorShelf Creator Studio with Google.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setVisible(false)}
                    className="w-full rounded-full bg-gradient-to-r from-[#2D4A3E] to-[#436D5A] py-3 text-sm font-bold text-white shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                    Enter Creator Studio
                </button>
            </div>
        </div>
    )
}