// Asks the browser to keep the data even under storage pressure (NFR-08).
// Returns false when the browser refuses or does not offer the function.
export async function requestPersistentStorage(): Promise<boolean> {
  // Older browsers and insecure contexts may lack the storage manager at runtime.
  const storage = navigator.storage as Partial<StorageManager> | undefined
  if (!storage?.persist) {
    return false
  }
  try {
    return await storage.persist()
  } catch {
    return false
  }
}
