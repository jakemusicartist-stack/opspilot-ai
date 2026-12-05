import { createFileRoute } from "@tanstack/react-router";
import { GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ops/ConfirmDialog";
import CourseModal from "@/components/ops/CourseModal";
import { Btn, Card, EmptyState } from "@/components/ops/ui";
import { inr } from "@/components/ops/statusMeta";
import { deleteCourse } from "@/lib/local-ops";
import { useAction, useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authed/courses")({
  head: () => ({ meta: [{ title: "Courses · OpsPilot" }] }),
  component: Courses,
});

function Courses() {
  const { data } = useWorkspace();
  const { run, pending } = useAction(deleteCourse);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const courses = data?.courses || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[28px] font-bold tracking-[-0.03em] text-ink">Courses</h2>
          <p className="mt-1 text-[13px] text-ink-secondary">
            The agent quotes these fees word for word. Nothing else is ever mentioned.
          </p>
        </div>
        <Btn
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add course
        </Btn>
      </div>

      <Card className="overflow-hidden">
        {courses.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No courses yet"
            description="Add a course so the agent can quote its fees."
            action={<Btn onClick={() => setModalOpen(true)}>Add course</Btn>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-hairline text-[12px] text-ink-secondary">
                  <th className="px-4 py-2.5 font-medium">Course</th>
                  <th className="px-2 py-2.5 font-medium">Fees</th>
                  <th className="px-2 py-2.5 font-medium">Batches</th>
                  <th className="px-2 py-2.5 font-medium">Description</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => (
                  <tr key={course.id} className="border-b border-hairline text-[14px] last:border-0">
                    <td className="px-4 py-3 font-medium text-ink">{course.name}</td>
                    <td className="px-2 py-3 text-ink">{inr(course.fees)}</td>
                    <td className="px-2 py-3 text-ink-secondary">
                      {(course.batch_times || []).join(", ") || "—"}
                    </td>
                    <td className="max-w-[260px] truncate px-2 py-3 text-ink-secondary">{course.description || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Btn
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setEditing(course);
                            setModalOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Btn>
                        <Btn size="sm" variant="danger" onClick={() => setDeleting(course)}>
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </Btn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <CourseModal open={modalOpen} onOpenChange={setModalOpen} course={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={`Delete ${deleting?.name || "this course"}?`}
        description="Leads and invoices that mention it keep their history."
        confirmLabel="Delete"
        onConfirm={async () => {
          try {
            await run({ id: deleting.id });
            toast.success("Course deleted");
            setDeleting(null);
          } catch (err) {
            toast.error(err?.message || "Could not delete the course");
          }
        }}
      />
    </div>
  );
}
