import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'AuthorShelf',
        short_name: 'AuthorShelf',
        description: 'Author-first serial writing, beta testing, and publishing platform.',
        start_url: '/',
        display: 'standalone',
        background_color: '#EAE6DF',
        theme_color: '#2D4A3E',
        icons: [
            {
                src: '/icon-192x192.png',
                sizes: '192x192',
                type: 'image/png',
            },
            {
                src: '/icon-512x512.png',
                sizes: '512x512',
                type: 'image/png',
            },
        ],
    }
}