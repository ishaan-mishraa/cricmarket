import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import SubmitButton from '@/components/SubmitButton';

export const metadata: Metadata = { title: 'Sign in' };

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ message: string }>;
}) {
  const resolvedParams = await searchParams;
  const message = resolvedParams?.message;

  const signIn = async (formData: FormData) => {
    'use server';
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return redirect('/login?message=Wrong+email+or+password');
    return redirect('/draft');
  };

  const signUp = async (formData: FormData) => {
    'use server';
    const origin = (await headers()).get('origin');
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const supabase = await createClient();

    const { error, data } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${origin}/auth/callback` },
    });

    if (error) return redirect(`/login?message=${encodeURIComponent(error.message)}`);
    
    // Automatically create the manager profile after signup
    if (data.user) {
      await supabase.from('manager_profiles').insert({
        id: data.user.id,
        email: data.user.email,
        display_name: email.split('@')[0], // Default display name
      });
    }

    return redirect('/draft');
  };

  const field = 'mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-zinc-100 placeholder-zinc-400 transition-colors hover:border-zinc-500';

  return (
    <div className="mx-auto max-w-sm py-10 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight">Sign in</h1>
      <p className="mt-2 text-zinc-400">An account lets you draft a squad within an IPL purse and use the AI notes.</p>

      <form className="mt-8 space-y-5">
        <label className="block font-medium">
          Email
          <input type="email" name="email" autoComplete="email" required className={field} />
        </label>
        <label className="block font-medium">
          Password
          <input type="password" name="password" autoComplete="current-password" minLength={6} required className={field} />
        </label>

        {message && <p role="alert" className="rounded-lg bg-rose-500/15 px-4 py-3 text-rose-300">{message}</p>}

        <SubmitButton formAction={signIn} pendingText="Signing in..." className="w-full rounded-lg bg-zinc-100 px-4 py-3 font-semibold text-zinc-900 transition-colors hover:bg-white disabled:opacity-60">
          Sign in
        </SubmitButton>
        <div className="border-t border-zinc-800 pt-5">
          <p className="text-pretty text-zinc-400">New here? Enter your email and the password you want, then create your account.</p>
          <SubmitButton formAction={signUp} pendingText="Creating account..." className="mt-3 w-full rounded-lg border border-zinc-700 px-4 py-3 font-semibold transition-colors hover:bg-zinc-900 disabled:opacity-60">
            Create account
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
