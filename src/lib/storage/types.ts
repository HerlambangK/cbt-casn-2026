export interface StoredObjectResult {
  storageKey: string;
  sizeBytes: number;
}

export interface StorageProvider {
  putObject(params: {
    folder: string;
    fileName: string;
    buffer: Buffer;
  }): Promise<StoredObjectResult>;
  getObject(storageKey: string): Promise<Buffer>;
  deleteObject(storageKey: string): Promise<void>;
}
