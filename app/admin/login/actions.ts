'use server';

import { signIn } from '@/src/auth';

export async function signInWithGoogleAction() {
  await signIn('google', { redirectTo: '/admin' });
}
