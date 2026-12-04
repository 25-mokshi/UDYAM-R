import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUdyamStore } from "@/components/store-provider";

export default function EntryPage() {
  const navigate = useNavigate();
  const { state, ready } = useUdyamStore();
  useEffect(() => {
    if (ready) navigate(state.profile ? "/dashboard" : "/login", { replace: true });
  }, [ready, state.profile, navigate]);
  return <main className="entry-loading">Opening your workspace…</main>;
}
