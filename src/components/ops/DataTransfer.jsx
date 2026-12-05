import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { Btn, Card, Modal, SectionTitle } from "@/components/ops/ui";
import { fmtDate } from "@/components/ops/statusMeta";
import { applyBackup, countRecords, downloadBackup, parseBackup } from "@/lib/local-backup";
import { useWorkspace } from "@/lib/workspace";

// Export the whole workspace as one file, and restore it from that file.
export default function DataTransfer() {
  const { data } = useWorkspace();
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  const counts = countRecords(data);

  function exportAll() {
    try {
      downloadBackup();
      toast.success("Backup downloaded");
    } catch {
      toast.error("Could not create the backup file");
    }
  }

  async function pickFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setReading(true);
    try {
      const parsed = parseBackup(await file.text());
      setPreview({ ...parsed, fileName: file.name });
    } catch (err) {
      setError(err?.message || "Could not read that file");
    } finally {
      setReading(false);
    }
  }

  function confirmImport() {
    try {
      const written = applyBackup(preview.data);
      setPreview(null);
      setError("");
      toast.success(`Imported ${written.total} records`);
    } catch (err) {
      setError(err?.message || "Could not import that file");
    }
  }

  return (
    <>
      <Card className="p-5">
        <SectionTitle>Your data</SectionTitle>
        <p className="mt-1 max-w-xl text-[13px] leading-[1.5] text-ink-secondary">
          Everything lives in this browser only. Export it to keep a copy, then import the same file to move your
          institute to another browser or machine. One file holds the whole workspace.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Btn onClick={exportAll}>
            <Download className="h-4 w-4" />
            Export data
          </Btn>
          <Btn variant="secondary" onClick={() => inputRef.current?.click()} disabled={reading}>
            <Upload className="h-4 w-4" />
            {reading ? "Reading…" : "Import data"}
          </Btn>
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={pickFile}
          />
        </div>

        {error ? <p className="mt-3 text-[13px] leading-[1.4] text-[#FF3B30]">{error}</p> : null}

        <div className="mt-5 rounded-xl bg-[#F5F5F7] p-4">
          <p className="text-[13px] font-medium text-ink">{counts.total} records in this browser</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-5 gap-y-1 text-[12px] text-ink-secondary sm:grid-cols-4">
            {counts.collections.map((item) => (
              <li key={item.key} className="flex items-center justify-between gap-2">
                <span>{item.label}</span>
                <span className="font-medium text-ink">{item.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Modal
        open={!!preview}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
        title="Replace everything with this file?"
        description={
          preview
            ? `${preview.fileName}${preview.exportedAt ? ` · exported ${fmtDate(preview.exportedAt, { year: "numeric" })}` : ""}`
            : ""
        }
      >
        {preview ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-hairline p-4">
              <p className="text-[15px] font-medium text-ink">
                {preview.data.institute?.name || "No institute profile in this file"}
              </p>
              <ul className="mt-2 space-y-1 text-[13px] text-ink-secondary">
                {preview.counts.collections.map((item) => (
                  <li key={item.key} className="flex items-center justify-between">
                    <span>{item.label}</span>
                    <span className="font-medium text-ink">{item.count}</span>
                  </li>
                ))}
              </ul>
            </div>

            {preview.skipped.length ? (
              <p className="text-[13px] leading-[1.4] text-[#9A6700]">
                {preview.skipped.length} unreadable entries will be left out.
              </p>
            ) : null}

            <p className="text-[13px] leading-[1.4] text-ink-secondary">
              The records in this browser are replaced by the ones in the file. Export first if you want to keep them.
            </p>

            <div className="flex justify-end gap-2 pt-1">
              <Btn variant="secondary" onClick={() => setPreview(null)}>
                Cancel
              </Btn>
              <Btn onClick={confirmImport}>Import and replace</Btn>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
