"use client";

import { useRef, type ChangeEvent } from "react";
import { Loader2, Paperclip } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { makeHttpRequest } from "@/helpers/makeHttpRequest";

type Props = {
  projectId: string;
  isUploading: boolean;
  onUploadingChange: (isUploading: boolean) => void;
  disabled?: boolean;
  onUploaded?: (attachment: { name: string; description?: string }) => void;
};

export default function AttachmentButton({ projectId, isUploading, onUploadingChange, disabled, onUploaded }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || isUploading || disabled) return;

    const form = new FormData();
    form.set("projectId", projectId);
    form.set("file", file);

    onUploadingChange(true);
    try {
      const { chunks, status, description } = await makeHttpRequest<{ chunks: number; status: "indexed" | "duplicate"; description?: string }>(
        "/api/rag/upload",
        { method: "POST", body: form },
      );
      toast.success(status === "indexed" ? `${file.name} added (${chunks} chunks)` : `${file.name} was already uploaded`);
      onUploaded?.({ name: file.name, description });
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      onUploadingChange(false);
    }
  }

  return (
    <>
      <input ref={fileInput} type="file" accept="application/pdf,.pdf,image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" className="hidden" onChange={handleFile} />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0 border border-transparent hover:border-[#8fb6aa] hover:bg-[#cde8df] focus:border-[#8fb6aa] focus:bg-[#cde8df] active:bg-[#cde8df]"
        aria-label={isUploading ? "Uploading attachment" : "Attach a file"}
        title="Attach a PDF (10 MB max) or PNG, JPEG, WebP (5 MB max)"
        disabled={disabled || isUploading}
        onClick={() => fileInput.current?.click()}
      >
        {isUploading ? <Loader2 className="animate-spin" /> : <Paperclip />}
      </Button>
    </>
  );
}
