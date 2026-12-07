import { WorkspaceLayout } from "@/components/workspace-layout";
import { requireUser } from "@/lib/require-user";
import { RoadmapTool } from "./roadmap-tool";

export default async function RoadmapPage() {
  const { user } = await requireUser();
  return <WorkspaceLayout email={user.email ?? ""}><main className="container dashboard feature-page"><RoadmapTool/></main></WorkspaceLayout>;
}
