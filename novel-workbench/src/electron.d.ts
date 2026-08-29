export {}

type DocumentPayload = {
  filePath: string | null
  fileName: string
  content: string
}

type DocumentResult = {
  filePath: string
  fileName: string
  content?: string
}

declare global {
  interface Window {
    novelDesktop?: {
      openDocument: () => Promise<DocumentResult | null>
      saveDocument: (payload: DocumentPayload) => Promise<DocumentResult | null>
      saveDocumentAs: (payload: DocumentPayload) => Promise<DocumentResult | null>
      importStyleSamples: () => Promise<Array<{ fileName: string; content: string }>>
      platform: string
    }
  }
}
