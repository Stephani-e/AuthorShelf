import { NextResponse, type NextRequest } from 'next/server'

function getSafeRedirectPath(rawNext: string | null): string {
    if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
        return '/dashboard'
    }
    if (rawNext.includes('/reset-password/callback')) {
        return '/reset-password'
    }
    return rawNext
}

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url)
    const targetPath = getSafeRedirectPath(searchParams.get('next'))
    const errorParam = searchParams.get('error')
    const token = searchParams.get('token')

    if (errorParam) {
        return NextResponse.redirect(
            `${origin}/author-login?error=${encodeURIComponent(errorParam)}`
        )
    }

    if (token && targetPath === '/reset-password') {
        return NextResponse.redirect(
            `${origin}/reset-password?token=${encodeURIComponent(token)}`
        )
    }

    return NextResponse.redirect(`${origin}${targetPath}`)
}