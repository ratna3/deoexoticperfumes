'use server';

import { signIn, signOut } from '@/src/auth';

export async function signInWithGoogleAction() {
  await signIn('google', { redirectTo: '/account' });
}

export async function signOutAction() {
  await signOut({ redirectTo: '/' });
}
