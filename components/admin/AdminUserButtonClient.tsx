"use client";

import { ClerkLoaded, Show, UserButton } from "@clerk/nextjs";

export default function AdminUserButtonClient() {
  return (
    <ClerkLoaded>
      <Show when="signed-in">
        <UserButton />
      </Show>
    </ClerkLoaded>
  );
}
