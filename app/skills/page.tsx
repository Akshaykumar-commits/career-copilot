import { WorkspaceLayout } from "@/components/workspace-layout";
import { requireUser } from "@/lib/require-user";
import { SkillGapTool } from "./skill-gap-tool";

export default async function SkillsPage() {
  const { user } = await requireUser();
  return <WorkspaceLayout email={user.email ?? ""}><main className="container dashboard feature-page"><SkillGapTool/></main></WorkspaceLayout>;
}
