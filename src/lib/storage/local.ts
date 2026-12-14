import fs from "node:fs/promises";
import path from "node:path";
import { getServerEnv } from "@/config/env";
import { createId } from "@/lib/utils/id";
import { NotFoundError, ValidationError } from "@/lib/utils/errors";
import type { StorageProvider, StoredObjectResult } from "./types";

function sanitizeFileName(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base || "file";
}

export class LocalStorageProvider implements StorageProvider {
  private readonly rootDir: string;

  constructor(rootDir?: string) {
    this.rootDir = path.resolve(rootDir ?? getServerEnv().LOCAL_STORAGE_DIR);
  }

  private resolveSafePath(storageKey: string): string {
    const normalized = path.normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, "");
    const target = path.resolve(this.rootDir, normalized);
    if (!target.startsWith(this.rootDir + path.sep) && target !== this.rootDir) {
      throw new ValidationError("Storage key tidak valid.");
    }
    return target;
  }

  async putObject(params: {
    folder: string;
    fileName: string;
    buffer: Buffer;
  }): Promise<StoredObjectResult> {
    const safeFolder = params.folder.replace(/[^a-zA-Z0-9_-]/g, "");
    const safeName = `${createId()}-${sanitizeFileName(params.fileName)}`;
    const storageKey = path.join(safeFolder, safeName);
    const fullPath = this.resolveSafePath(storageKey);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, params.buffer);

    return {
      storageKey,
      sizeBytes: params.buffer.byteLength,
    };
  }

  async getObject(storageKey: string): Promise<Buffer> {
    const fullPath = this.resolveSafePath(storageKey);
    try {
      return await fs.readFile(fullPath);
    } catch {
      throw new NotFoundError("Berkas tidak ditemukan di penyimpanan.");
    }
  }

  async deleteObject(storageKey: string): Promise<void> {
    const fullPath = this.resolveSafePath(storageKey);
    try {
      await fs.unlink(fullPath);
    } catch {
      // Ignore if already deleted
    }
  }
}

let cachedProvider: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  if (cachedProvider) return cachedProvider;
  const env = getServerEnv();
  if (env.STORAGE_PROVIDER === "s3") {
    throw new Error(
      "S3 StorageProvider belum dikonfigurasi pada fase MVP. Gunakan STORAGE_PROVIDER=local.",
    );
  }
  cachedProvider = new LocalStorageProvider(env.LOCAL_STORAGE_DIR);
  return cachedProvider;
}
