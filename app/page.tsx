"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUdyamStore } from "@/components/store-provider";

export default function EntryPage() {
  const router = useRouter();
  const { state, ready } = useUdyamStore();
  useEffect(() => {
    if (ready) router.replace(state.profile ? "/dashboard" : "/login");
  }, [ready, state.profile, router]);
  return <main className="entry-loading">Opening your workspace…</main>;
}
