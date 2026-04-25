import { supabase } from '../supabase/client';
import { User } from '../../types';
import { assertEnvConfigured } from '../../config';
import { validateEmail, validateName, validatePassword } from './validation';
import { createProfile, fetchProfile, updateProfile } from './profileService';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

function assertValid(...errors: (string | null)[]): void {
  const first = errors.find(e => e !== null);
  if (first) throw new ValidationError(first);
}

export async function signupWithEmail(
  name: string,
  email: string,
  password: string,
): Promise<User> {
  assertEnvConfigured();
  assertValid(validateName(name), validateEmail(email), validatePassword(password));

  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: { name: trimmedName },
    },
  });
  if (error) throw error;
  if (!data.user) throw new Error('Signup did not return a user.');

  // Try to create the profile row. If the project has email confirmation
  // enabled there is no session yet, so RLS will reject the insert from the
  // anon key — in that case the profile is created on first authenticated
  // login (see ensureProfile). When confirmation is off, this succeeds.
  try {
    return await createProfile(data.user.id, normalizedEmail, trimmedName);
  } catch {
    return {
      id: data.user.id,
      email: normalizedEmail,
      name: trimmedName,
      isPremium: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  assertEnvConfigured();
  assertValid(validateEmail(email), validatePassword(password));

  const normalizedEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });
  if (error) throw error;
  if (!data.user) throw new Error('Login did not return a user.');

  return ensureProfile(data.user.id, normalizedEmail, fallbackName(data.user));
}

export async function logout(): Promise<void> {
  await supabase.auth.signOut();
}

export async function getCurrentUser(): Promise<User | null> {
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session?.user) return null;
  const email = session.user.email ?? '';
  return ensureProfile(session.user.id, email, fallbackName(session.user));
}

export async function patchCurrentUser(
  updates: Partial<Pick<User, 'name' | 'avatar' | 'bio' | 'dateOfBirth' | 'isPremium'>>,
): Promise<User> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error('Not signed in.');
  const email = data.user.email ?? '';
  return updateProfile(data.user.id, email, updates);
}

// A signed-in user without a profile row (e.g. signup completed but the
// row insert failed because of pending email confirmation) gets one created
// here on first authenticated read.
async function ensureProfile(userId: string, email: string, name: string): Promise<User> {
  const existing = await fetchProfile(userId, email);
  if (existing) return existing;
  return createProfile(userId, email, name);
}

function fallbackName(user: { user_metadata?: Record<string, unknown>; email?: string | null }): string {
  const meta = user.user_metadata ?? {};
  const fromMeta = typeof meta.name === 'string' ? meta.name.trim() : '';
  if (fromMeta) return fromMeta;
  const email = user.email ?? '';
  return email.includes('@') ? email.split('@')[0] : 'Friend';
}

export function onAuthChange(handler: (user: User | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange(async (_event, session) => {
    if (!session?.user) {
      handler(null);
      return;
    }
    try {
      const user = await ensureProfile(
        session.user.id,
        session.user.email ?? '',
        fallbackName(session.user),
      );
      handler(user);
    } catch {
      handler(null);
    }
  });
  return () => data.subscription.unsubscribe();
}
