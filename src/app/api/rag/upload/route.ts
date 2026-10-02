import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { Document } from "@langchain/core/documents";
import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/withAuth";
import { withHeaderHandler } from "@/lib/api/withHeaderHandler";
import { ingestDocuments } from "@/lib/rag/ingest";
import { ProjectService } from "@/services/ProjectService";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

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
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "The PDF is larger than 10 MB" }, { status: 413 });
    }
    // Every PDF starts with "%PDF-"; this is more reliable than the browser-supplied MIME type.
    const header = await file.slice(0, 5).text();
    if (!file.name.toLowerCase().endsWith(".pdf") || header !== "%PDF-") {
      return NextResponse.json({ error: "Only PDF files can be uploaded" }, { status: 400 });
    }

    const project = await ProjectService.getInstance().getProject(projectId, user.id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    let pages: Document[];
    try {
      pages = await new PDFLoader(file).load();
    } catch (error) {
      console.error("[upload] PDF could not be read:", error);
      return NextResponse.json({ error: "We couldn't read this PDF. Please try another file." }, { status: 400 });
    }
    if (pages.length === 0) {
      return NextResponse.json(
        { error: "This PDF has no selectable text (it may be a scanned image). Please try another file." },
        { status: 400 }
      );
    }

    // Keep only the file name as metadata; the loader's nested PDF info isn't needed.
    const docs = pages.map((page) => new Document({ pageContent: page.pageContent, metadata: { source: file.name } }));
    const chunks = await ingestDocuments(project.id, docs);
    return NextResponse.json({ chunks });
  })
);
