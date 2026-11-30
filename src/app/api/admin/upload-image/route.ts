/**
 * POST /api/admin/upload-image
 *
 * Accepts a multipart/form-data body with a single field "file"
 * (jpg / jpeg / png, max 5 MB).
 *
 * Commits the image to public/uploads/<timestamp>-<originalname> in the
 * GitHub repository using the same GITHUB_TOKEN already in use for data files.
 *
 * Returns:
 *   { url: string }   — the public URL of the uploaded image
 *
 * Protected by the same admin session cookie check as other admin routes.
 */

import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/auth";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  // ── Auth check ──────────────────────────────────────────────────────────
  const isAuth = await isAuthenticatedAdmin();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── Env vars ─────────────────────────────────────────────────────────────
  const ghToken = process.env.GITHUB_TOKEN;
  const ghOwner = process.env.GITHUB_OWNER;
  const ghRepo  = process.env.GITHUB_REPO;
  const ghBranch = process.env.GITHUB_BRANCH ?? "main";

  if (!ghToken || !ghOwner || !ghRepo) {
    return NextResponse.json(
      { error: "GitHub credentials not configured on server." },
      { status: 500 }
    );
  }

  // ── Parse multipart body ─────────────────────────────────────────────────
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json(
      { error: "Only JPG and PNG files are allowed." },
      { status: 400 }
    );
  }

  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File exceeds 5 MB limit." },
      { status: 400 }
    );
  }

  // ── Encode to base64 ─────────────────────────────────────────────────────
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const base64Content = buffer.toString("base64");

  // ── Build a safe filename ─────────────────────────────────────────────────
  const safeName = file.name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .toLowerCase();
  const filename = `${Date.now()}-${safeName}`;
  const repoPath = `public/uploads/${filename}`;

  const apiUrl = `https://api.github.com/repos/${ghOwner}/${ghRepo}/contents/${repoPath}`;

  // ── Check if file already exists (get SHA for update) ───────────────────
  let existingSha: string | undefined;
  try {
    const checkRes = await fetch(`${apiUrl}?ref=${ghBranch}`, {
      headers: {
        Authorization: `Bearer ${ghToken}`,
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "tours-and-travels-admin/1.0",
      },
      cache: "no-store",
    });
    if (checkRes.ok) {
      const checkData = await checkRes.json();
      existingSha = checkData.sha;
    }
  } catch {
    // File doesn't exist yet — that's fine.
  }

  // ── Commit to GitHub ─────────────────────────────────────────────────────
  const body: Record<string, unknown> = {
    message: `upload: add image ${filename} via admin portal`,
    content: base64Content,
    branch: ghBranch,
  };
  if (existingSha) body.sha = existingSha;

  const uploadRes = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${ghToken}`,
      Accept: "application/vnd.github.v3+json",
      "Content-Type": "application/json",
      "User-Agent": "tours-and-travels-admin/1.0",
    },
    body: JSON.stringify(body),
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    console.error("[upload-image] GitHub PUT failed:", errText);
    return NextResponse.json(
      { error: `GitHub upload failed (${uploadRes.status}).` },
      { status: 500 }
    );
  }

  // ── Return the raw GitHub content URL ────────────────────────────────────
  // Using the githubusercontent CDN so the image is immediately accessible.
  const rawUrl = `https://raw.githubusercontent.com/${ghOwner}/${ghRepo}/${ghBranch}/${repoPath}`;

  return NextResponse.json({ url: rawUrl });
}
