import { auth } from '@/lib/auth/server'
import { sql } from '@/lib/db'
import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/session'

export interface CurrentAuthorSession {
    userId: string
    email: string | null
    displayName: string
}

type SyncedSessionUser = {
    id: string
    email: string
    name?: string | null
    provider?: 'email' | 'google'
}

export async function requireAuthorSession() {
    const session = await getServerSession()
    const userId = session?.user?.id

    if (!userId) {
        redirect('/author-login')
    }

    const rows = await sql`
        SELECT id, display_name, email
        FROM public.authors
        WHERE id = ${userId}
        LIMIT 1
    `

    const authorRow = rows[0]

    if (!authorRow) {
        redirect('/author-login')
    }

    return {
        userId: authorRow.id as string,
        displayName: (authorRow.display_name as string) || session.user.name || 'Author',
        email: (authorRow.email as string) || session.user.email,
    }
}

async function ensureAuthorRecord(user: SyncedSessionUser): Promise<string> {
    const normalizedEmail = user.email.trim().toLowerCase()
    const fallbackName =
        user.name?.trim() || normalizedEmail.split('@')[0] || 'Author'
    const provider = user.provider ?? 'google'

    // Strictly match ONLY this user's own normalized email
    const existingByEmail = await sql`
        SELECT id, display_name, email, login_methods
        FROM public.authors
        WHERE LOWER(email) = ${normalizedEmail}
            LIMIT 1
    `

    if (existingByEmail.length > 0) {
        const existing = existingByEmail[0] as { id: string }
        const updated = await sql`
            UPDATE public.authors
            SET
                display_name = COALESCE(
                        NULLIF(public.authors.display_name, ''),
                        ${fallbackName}
                               ),
                login_methods = CASE
                                    WHEN public.authors.login_methods IS NULL THEN ARRAY[${provider}]::text[]
                                    WHEN NOT (${provider} = ANY(public.authors.login_methods))
                                        THEN array_append(public.authors.login_methods, ${provider})
                                    ELSE public.authors.login_methods
                    END
            WHERE id = ${existing.id}::uuid
              AND LOWER(email) = ${normalizedEmail}
                RETURNING id
        `

        const authorId = String((updated[0] as { id?: string } | undefined)?.id ?? existing.id)

        await sql`
            INSERT INTO public.profiles (id, role, display_name)
            VALUES (${authorId}::uuid, 'author', ${fallbackName})
                ON CONFLICT (id) DO NOTHING
        `

        return authorId
    }

    const inserted = await sql`
        INSERT INTO public.authors (id, display_name, email, login_methods)
        VALUES (
                   ${user.id}::uuid,
                   ${fallbackName},
                   ${normalizedEmail},
                   ARRAY[${provider}]::text[]
               )
            ON CONFLICT (id) DO UPDATE
                                    SET
                                        display_name = COALESCE(
                                    NULLIF(public.authors.display_name, ''),
                                    EXCLUDED.display_name
                                    ),
                                    login_methods = CASE
                                    WHEN public.authors.login_methods IS NULL THEN ARRAY[${provider}]::text[]
                                    WHEN NOT (${provider} = ANY(public.authors.login_methods))
                                    THEN array_append(public.authors.login_methods, ${provider})
                                    ELSE public.authors.login_methods
        END
        RETURNING id
    `

    const createdId = String((inserted[0] as { id?: string } | undefined)?.id ?? user.id)

    await sql`
        INSERT INTO public.profiles (id, role, display_name)
        VALUES (${createdId}::uuid, 'author', ${fallbackName})
            ON CONFLICT (id) DO NOTHING
    `

    return createdId
}

export async function requireBookOwner(bookId: string, authorId: string) {
    const rows = await sql`
        SELECT id, author_id, title, status, genre, synopsis, updated_at
        FROM public.books
        WHERE id = ${bookId}::uuid
        LIMIT 1
    `

    const book = rows[0] as
        | {
        id: string
        author_id: string
        title: string
        status: 'draft' | 'beta' | 'published'
        genre: string | null
        synopsis: string | null
        updated_at: string
    }
        | undefined

    if (!book || book.author_id !== authorId) {
        return null
    }

    return book
}