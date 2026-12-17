import type { Session } from '@supabase/supabase-js'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  isSupabaseConfigured,
  requireSupabaseClient,
  supabase,
} from '../lib/supabase'
import { AuthContext, type AuthContextValue } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) {
      return
    }

    let mounted = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return
        setSession(data.session)
        setLoading(false)
      })
      .catch(() => {
        if (!mounted) return
        setSession(null)
        setLoading(false)
      })

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return
        setSession(nextSession)
        setLoading(false)
      },
    )

    return () => {
      mounted = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const client = requireSupabaseClient()
    const { error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) {
      throw new Error(error.message)
    }
  }, [])

  const signUp = useCallback(
    async (email: string, password: string, fullName: string) => {
      const client = requireSupabaseClient()
      const { data, error } = await client.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      })

      if (error) {
        throw new Error(error.message)
      }

      return {
        needsEmailConfirmation: !data.session,
      }
    },
    [],
  )

  const resendConfirmation = useCallback(async (email: string) => {
    const client = requireSupabaseClient()
    const { error } = await client.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })
    if (error) {
      throw new Error(error.message)
    }
  }, [])

  const signOut = useCallback(async () => {
    const client = requireSupabaseClient()
    const { error } = await client.auth.signOut()
    if (error) {
      throw new Error(error.message)
    }
  }, [])

  const requestPasswordReset = useCallback(async (email: string) => {
    const client = requireSupabaseClient()
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) {
      throw new Error(error.message)
    }
  }, [])

  const updatePassword = useCallback(async (newPassword: string) => {
    const client = requireSupabaseClient()
    const { error } = await client.auth.updateUser({ password: newPassword })
    if (error) {
      throw new Error(error.message)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      resendConfirmation,
      signOut,
      requestPasswordReset,
      updatePassword,
    }),
    [
      session,
      loading,
      signIn,
      signUp,
      resendConfirmation,
      signOut,
      requestPasswordReset,
      updatePassword,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
