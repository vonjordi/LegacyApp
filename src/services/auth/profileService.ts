import { supabase } from '../supabase/client';
import { User } from '../../types';

// Row shape returned by the `profiles` table. Snake_case to match Postgres
// conventions; mapped into our camelCase `User` type at the boundary.
interface ProfileRow {
  id: string;
  name: string;
  avatar: string | null;
  bio: string | null;
  date_of_birth: string | null;
  is_premium: boolean;
  created_at: string;
  updated_at: string;
}

function rowToUser(row: ProfileRow, email: string): User {
  return {
    id: row.id,
    email,
    name: row.name,
    avatar: row.avatar ?? undefined,
    bio: row.bio ?? undefined,
    dateOfBirth: row.date_of_birth ? new Date(row.date_of_birth) : undefined,
    isPremium: row.is_premium,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export async function fetchProfile(userId: string, email: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return rowToUser(data as ProfileRow, email);
}

export async function createProfile(
  userId: string,
  email: string,
  name: string,
): Promise<User> {
  const { data, error } = await supabase
    .from('profiles')
    .insert({ id: userId, name })
    .select('*')
    .single();
  if (error) throw error;
  return rowToUser(data as ProfileRow, email);
}

export async function updateProfile(
  userId: string,
  email: string,
  updates: Partial<Pick<User, 'name' | 'avatar' | 'bio' | 'dateOfBirth' | 'isPremium'>>,
): Promise<User> {
  const patch: Partial<ProfileRow> = {};
  if (updates.name !== undefined) patch.name = updates.name;
  if (updates.avatar !== undefined) patch.avatar = updates.avatar ?? null;
  if (updates.bio !== undefined) patch.bio = updates.bio ?? null;
  if (updates.dateOfBirth !== undefined) {
    patch.date_of_birth = updates.dateOfBirth
      ? updates.dateOfBirth.toISOString().slice(0, 10)
      : null;
  }
  if (updates.isPremium !== undefined) patch.is_premium = updates.isPremium;

  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return rowToUser(data as ProfileRow, email);
}
