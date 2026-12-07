import { WorkspaceLayout } from "@/components/workspace-layout";
import { requireUser } from "@/lib/require-user";
import { ResumeChecker } from "./resume-checker";

export default async function ResumePage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("activities").select("type, data, created_at").eq("user_id", user.id).eq("type", "resume_check").order("created_at", { ascending: false }).limit(5);
  return <WorkspaceLayout email={user.email ?? ""}><main className="container dashboard feature-page"><ResumeChecker history={(data ?? [])}/></main></WorkspaceLayout>;
}
