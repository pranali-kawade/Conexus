import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { Document } from "@langchain/core/documents";
import { NextResponse } from "next/server";
import { describeImage } from "@/agent/tools/readImage";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { ingestDocuments } from "@/lib/rag/ingest";
import { ProjectService } from "@/services/ProjectService";

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function imageMime(header: Buffer) {
  if (header.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "image/png";
  if (header.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) return "image/jpeg";
  if (header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

// POST /api/rag/upload  (multipart/form-data: projectId, file) → { chunks }
export const POST = withHeaderHandler(
  withAuth(async (req, _ctx, user) => {
    const form = await req.formData().catch(() => null);
    if (!form) {
      return NextResponse.json({ error: "Expected multipart/form-data" }, { status: 400 });
    }

    const projectId = form.get("projectId");
    const file = form.get("file");
    if (typeof projectId !== "string" || !(file instanceof File)) {
      return NextResponse.json({ error: "Both projectId and file are required" }, { status: 400 });
    }
    const header = Buffer.from(await file.slice(0, 12).arrayBuffer());
    const isPdf = file.name.toLowerCase().endsWith(".pdf") && header.toString("ascii", 0, 5) === "%PDF-";
    const mime = imageMime(header);
    if (!isPdf && !mime) {
      return NextResponse.json({ error: "Choose a PDF, PNG, JPEG, or WebP file" }, { status: 400 });
    }
    if (file.size > (isPdf ? MAX_PDF_BYTES : MAX_IMAGE_BYTES)) {
      return NextResponse.json({ error: isPdf ? "The PDF is larger than 10 MB" : "The image is larger than 5 MB" }, { status: 413 });
    }

    const project = await ProjectService.getInstance().getProject(projectId, user.id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Store the image description as searchable text so later runs can retrieve it like a PDF.
    if (mime) {
      let description: string;
      try {
        description = await describeImage(Buffer.from(await file.arrayBuffer()), mime);
      } catch {
        return NextResponse.json({ error: "The vision model could not read this image" }, { status: 502 });
      }
      if (!description) return NextResponse.json({ error: "The vision model returned no image description" }, { status: 422 });
      const chunks = await ingestDocuments(project.id, [
        new Document({ pageContent: description, metadata: { source: file.name } }),
      ]);
      return NextResponse.json({ chunks, status: chunks ? "indexed" : "duplicate", description });
    }

    let pages: Document[];
    try {
      pages = await new PDFLoader(file).load();
    } catch (error) {
      return NextResponse.json({ error: `Could not read the PDF: ${(error as Error).message}` }, { status: 400 });
    }
    pages = pages.filter((page) => page.pageContent.trim());
    if (pages.length === 0) {
      return NextResponse.json({ error: "No text found in the PDF (is it a scanned image?)" }, { status: 400 });
    }

    // Keep only the file name as metadata; the loader's nested PDF info isn't needed.
    const docs = pages.map((page) => new Document({ pageContent: page.pageContent, metadata: { source: file.name } }));
    const chunks = await ingestDocuments(project.id, docs);
    return NextResponse.json({ chunks, status: chunks ? "indexed" : "duplicate" });
  })
);
