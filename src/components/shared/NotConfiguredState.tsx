import { Database, ShieldAlert } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card'

export function NotConfiguredState() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <CardTitle>Supabase environment not configured</CardTitle>
          <CardDescription>
            ProofDesk requires a real Supabase project for authentication, multi-tenant RLS, and private evidence storage.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs text-slate-600">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-[11px] text-slate-800">
            <p className="font-sans text-xs font-semibold text-slate-900 mb-1.5">
              1. Create a local .env file from .env.example
            </p>
            <p>VITE_SUPABASE_URL=https://your-project-id.supabase.co</p>
            <p>VITE_SUPABASE_ANON_KEY=your-supabase-anon-key</p>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <p className="font-medium text-slate-900">
                2. Apply SQL migrations
              </p>
              <p className="mt-0.5 text-slate-500">
                Run the SQL files in <code className="font-mono text-slate-700">supabase/migrations/</code> against your Supabase PostgreSQL instance, then restart Vite.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
