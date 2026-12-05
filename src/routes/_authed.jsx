import { Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import Shell from "@/components/ops/Shell";
import { Skeleton } from "@/components/ops/ui";
import { WorkspaceProvider, useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  component: AppLayout,
});

function AppLayout() {
  return (
    <WorkspaceProvider>
      <AppFrame />
    </WorkspaceProvider>
  );
}

function AppFrame() {
  const { data, loading, error } = useWorkspace();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && data && !data.institute && pathname !== "/onboarding") {
      navigate({ to: "/onboarding", replace: true });
    }
  }, [loading, data, pathname, navigate]);

  const pending = (data?.approvals || []).filter((a) => a.status === "Pending").length;

  return (
    <Shell institute={data?.institute} approvalCount={pending}>
      {loading && !data ? (
        <div className="space-y-4">
          <Skeleton className="h-9 w-64" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[118px]" />
            ))}
          </div>
          <Skeleton className="h-72" />
        </div>
      ) : error && !data ? (
        <div className="rounded-xl border border-hairline bg-white p-6 text-center">
          <p className="text-[15px] font-medium text-ink">Could not load your workspace</p>
          <p className="mt-1 text-[13px] text-ink-secondary">{error}</p>
        </div>
      ) : (
        <Outlet />
      )}
    </Shell>
  );
}
