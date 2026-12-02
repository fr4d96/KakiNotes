"use client";

import { signOutAction } from "@/app/(auth)/actions";
import { noteSignedOut } from "@/lib/auth/viewer-identity";

/**
 * The action every Sign out form uses. It forgets the viewer in the browser
 * first, so the header and bottom bar switch to the signed-out view at once,
 * then runs the server action that clears the session and redirects home.
 */
export async function signOut() {
  noteSignedOut();
  await signOutAction();
}
