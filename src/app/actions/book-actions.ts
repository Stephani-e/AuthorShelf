'use server'

import { requireAuthorSession } from '@/lib/auth-guards'
import { sql } from '@/lib/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const ALLOWED_GENRES = [
    'Fantasy',
    'Sci-Fi',
    'Romance',
    'Mystery / Thriller',
    'LitRPG / Progression',
    'Slice of Life',
    'Horror',
    'Non-Fiction',
    'Other',
] as const

const CreateBookSchema = z.object({
    title: z
        .string()
        .trim()
        .min(1, 'Book title is required.')
        .max(160, 'Book title cannot exceed 160 characters.'),
    genre: z.enum(ALLOWED_GENRES).default('Fantasy'),
    synopsis: z
        .string()
        .trim()
        .max(2000, 'Synopsis cannot exceed 2,000 characters.')
        .optional()
        .nullable(),
})

export async function createBookAction(input: {
    title: string
    genre: string
    synopsis?: string | null
}) {
    const validation = CreateBookSchema.safeParse({
        title: input.title,
        genre: input.genre,
        synopsis: input.synopsis ?? null,
    })

    if (!validation.success) {
        return { error: validation.error.issues[0].message }
    }

    const author = await requireAuthorSession()
    const cleanSynopsis = validation.data.synopsis && validation.data.synopsis.length > 0
        ? validation.data.synopsis
        : null

    const rows = await sql`
        INSERT INTO public.books (author_id, title, genre, synopsis, status)
        VALUES (
                   ${author.userId},
                   ${validation.data.title},
                   ${validation.data.genre},
                   ${cleanSynopsis},
                   'draft'
               )
            RETURNING id
    `

    const created = rows[0] as { id?: string } | undefined
    if (!created?.id) {
        return { error: 'Failed to initialize book in database.' }
    }

    revalidatePath('/dashboard')
    revalidatePath('/author-works')

    return { bookId: created.id }
}