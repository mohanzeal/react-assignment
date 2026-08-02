import { useEffect, useRef, useState } from "react"
import { useVirtualizer } from "@tanstack/react-virtual"
import {
  AlertCircle,
  Download,
  FileText,
  Loader2,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import type * as pdfjsLib from "pdfjs-dist"
import { useAppDispatch, useAppSelector } from "~/store"
import { closeDocumentModal } from "~/store/ui-slice"
import { useClaimDocumentsQuery } from "~/api/queries"
import { getDocumentStreamUrl, getDocumentPageStreamUrl } from "~/api/api-client"
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url"

// DOMMatrix Polyfill for SSR & environments where DOMMatrix is missing
if (typeof globalThis !== "undefined" && typeof (globalThis as any).DOMMatrix === "undefined") {
  class DOMMatrixPolyfill {
    a = 1; b = 0; c = 0; d = 1; e = 0; f = 0
    constructor(init?: any) {
      if (Array.isArray(init) && init.length >= 6) {
        this.a = init[0]
        this.b = init[1]
        this.c = init[2]
        this.d = init[3]
        this.e = init[4]
        this.f = init[5]
      }
    }
    transformPoint(p: any) {
      return p
    }
    multiply() {
      return this
    }
    inverse() {
      return this
    }
    translate() {
      return this
    }
    scale() {
      return this
    }
  }
  ;(globalThis as any).DOMMatrix = DOMMatrixPolyfill
}

interface PdfPageItemProps {
  documentId: string
  pageNumber: number
  scale: number
  pageHeight: number
  pageWidth: number
  isVisible: boolean
  token: string | null
}

// Global in-memory request cache for PDF page streams to prevent duplicate HTTP requests completely
const pageBufferCache = new Map<string, Promise<ArrayBuffer>>()

function getPageBuffer(url: string, headers: Record<string, string>): Promise<ArrayBuffer> {
  const cacheKey = `${url}:${headers.Authorization || ""}`
  if (pageBufferCache.has(cacheKey)) {
    return pageBufferCache.get(cacheKey)!
  }

  const promise = (async () => {
    const res = await fetch(url, { headers })
    if (!res.ok) {
      pageBufferCache.delete(cacheKey)
      throw new Error(`Failed to stream page (${res.status})`)
    }
    return res.arrayBuffer()
  })()

  pageBufferCache.set(cacheKey, promise)
  return promise
}

 

/**
 * Individual Page Renderer with On-Demand Page Streaming:
 * When this page component scrolls into the viewport, it requests page `pageNumber`
 * from the server endpoint GET /documents/:documentId/pages/:pageNumber.
 * When it unmounts (scrolled out of view), it cancels active tasks, destroys single-page PDF instances,
 * and clears canvas memory.
 */
function PdfPageItem({
  documentId,
  pageNumber,
  scale,
  pageHeight,
  pageWidth,
  isVisible,
  token,
}: PdfPageItemProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isRendering, setIsRendering] = useState(false)
  const [renderError, setRenderError] = useState(false)

  useEffect(() => {
    let renderTask: pdfjsLib.RenderTask | null = null
    let pdfPage: pdfjsLib.PDFPageProxy | null = null
    let pagePdfDoc: any = null
    let isCancelled = false

    async function renderPage() {
      if (!canvasRef.current || !isVisible) return

      try {
        setIsRendering(true)
        setRenderError(false)

        const canvas = canvasRef.current
        const pixelRatio = window.devicePixelRatio || 1
        const pageStreamUrl = getDocumentPageStreamUrl(documentId || "doc-00001", pageNumber)

        const headers: Record<string, string> = {}
        const authToken = token || (typeof window !== "undefined" ? sessionStorage.getItem("claims-token") : null)
        if (authToken) {
          headers["Authorization"] = `Bearer ${authToken}`
        }

        let isLoadedFromPdf = false

        try {
          const pdfjs = await import("pdfjs-dist")
          if (!pdfjs.GlobalWorkerOptions.workerSrc) {
            pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker
          }

          const arrayBuffer = await getPageBuffer(pageStreamUrl, headers)
          if (!isCancelled && canvasRef.current && arrayBuffer.byteLength > 0) {
            const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) } as any)
            pagePdfDoc = await loadingTask.promise
            pdfPage = await pagePdfDoc.getPage(1)

            if (!isCancelled && canvasRef.current && pdfPage) {
              const currentPage: pdfjsLib.PDFPageProxy = pdfPage
              const viewport = currentPage.getViewport({ scale: scale * pixelRatio })

              canvas.width = Math.floor(viewport.width)
              canvas.height = Math.floor(viewport.height)
              canvas.style.width = `${Math.floor(viewport.width / pixelRatio)}px`
              canvas.style.height = `${Math.floor(viewport.height / pixelRatio)}px`

              const context = canvas.getContext("2d", { alpha: false })
              if (context) {
                context.fillStyle = "#ffffff"
                context.fillRect(0, 0, canvas.width, canvas.height)

                const renderContext = {
                  canvasContext: context,
                  viewport: viewport,
                }

                renderTask = currentPage.render(renderContext as any)
                await renderTask.promise
                isLoadedFromPdf = true
              }
            }
          }
        } catch (pdfErr) {
          console.warn(`PDF.js stream parsing for page ${pageNumber} failed:`, pdfErr)
          if (!isCancelled) {
            setRenderError(true)
          }
        }

        

        if (!isCancelled) {
          setIsRendering(false)
        }
      } catch (err: any) {
        if (!isCancelled && err?.name !== "RenderingCancelledException") {
          console.error(`Error rendering page ${pageNumber}:`, err)
        }
        if (!isCancelled && canvasRef.current) {
          setIsRendering(false)
        }
      }
    }

    renderPage()

    return () => {
      isCancelled = true
      if (renderTask) {
        renderTask.cancel()
      }
      if (pdfPage) {
        pdfPage.cleanup()
      }
      if (pagePdfDoc) {
        pagePdfDoc.destroy?.()
      }
      if (canvasRef.current) {
        const canvas = canvasRef.current
        canvas.width = 0
        canvas.height = 0
      }
    }
  }, [documentId, pageNumber, scale, isVisible, token, pageWidth, pageHeight])

  return (
    <div
      className="relative flex items-center justify-center bg-card rounded-xl border border-border shadow-md overflow-hidden transition-shadow hover:shadow-lg"
      style={{
        width: pageWidth ? `${pageWidth}px` : "100%",
        height: pageHeight ? `${pageHeight}px` : "auto",
        minHeight: "400px",
      }}
    >
      <div className="absolute top-3 left-3 z-10 rounded-md bg-foreground/80 px-2 py-1 text-[11px] font-bold text-background backdrop-blur-xs shadow-xs">
        Page {pageNumber}
      </div>

      <canvas ref={canvasRef} className="block transition-opacity duration-200" />

      {isRendering && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/60 backdrop-blur-[2px] transition-opacity">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span className="mt-2 text-xs font-semibold text-muted-foreground">Rendering Page {pageNumber}...</span>
        </div>
      )}

      {renderError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-destructive/10 p-4 text-center">
          <AlertCircle className="size-8 text-destructive mb-2" />
          <span className="text-xs font-bold text-destructive">Failed to render Page {pageNumber}</span>
          <span className="text-[11px] text-muted-foreground mt-1">Check document or network connection</span>
        </div>
      )}
    </div>
  )
}

export function ViewClaimDocumentModal() {
  const dispatch = useAppDispatch()
  const { selectedClaim, documentModalOpen } = useAppSelector((state) => state.ui)
  const auth = useAppSelector((state) => state.auth)

  const { data: documents } = useClaimDocumentsQuery(
    documentModalOpen && selectedClaim ? selectedClaim.id : undefined
  )

  const [numPages, setNumPages] = useState<number>(0)
  const [aspectRatio, setAspectRatio] = useState<number>(1.294) // Default Letter aspect ratio
  const [isLoadingPdf, setIsLoadingPdf] = useState(false)

  const [scale, setScale] = useState<number>(1.2)
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [jumpPageInput, setJumpPageInput] = useState<string>("1")
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const modalContainerRef = useRef<HTMLDivElement | null>(null)

  const activeDoc = documents && documents.length > 0 ? documents[0] : null
  const documentUrl = activeDoc ? getDocumentStreamUrl(activeDoc.id) : null

  // Fetch & Load PDF Document metadata on client side
  useEffect(() => {
    if (!documentModalOpen || !selectedClaim || typeof window === "undefined") {
      setNumPages(0)
      return
    }

    let isMounted = true
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null

    async function loadPdf() {
      setIsLoadingPdf(true)

      try {
        // Dynamically import pdfjs-dist on client side to prevent SSR/DOMMatrix errors
        const pdfjs = await import("pdfjs-dist")

        if (!pdfjs.GlobalWorkerOptions.workerSrc) {
          pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker
        }

        const headers: Record<string, string> = {}
        const authToken = auth.token || (typeof window !== "undefined" ? sessionStorage.getItem("claims-token") : null)
        if (authToken) {
          headers["Authorization"] = `Bearer ${authToken}`
        }

        const docId = activeDoc?.id || (selectedClaim ? `doc-${selectedClaim.id}` : "")
        const page1Url = getDocumentPageStreamUrl(docId, 1)

        const res = await fetch(page1Url, { headers })
        if (res.ok) {
          const totalFromHeader = res.headers.get("X-Total-Pages")
          const pageCountVal = totalFromHeader ? parseInt(totalFromHeader, 10) : undefined
          const arrayBuffer = await res.arrayBuffer()
          loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) } as any)
          const loadedPdf = await loadingTask.promise
          if (!isMounted) return

          setNumPages(pageCountVal || (loadedPdf.numPages > 1 ? loadedPdf.numPages : activeDoc?.pageCount || 24))

          const firstPage = await loadedPdf.getPage(1)
          const viewport = firstPage.getViewport({ scale: 1.0 })
          if (viewport.width && viewport.height) {
            setAspectRatio(viewport.height / viewport.width)
          }
          firstPage.cleanup()
        }
        setIsLoadingPdf(false)
      } catch (err: any) {
        console.warn("Could not load PDF document from server endpoint:", err?.message || err)
        if (isMounted) {
          setIsLoadingPdf(false)
        }
      }
    }

    loadPdf()

    return () => {
      isMounted = false
      if (loadingTask) {
        loadingTask.destroy()
      }
    }
  }, [documentModalOpen, selectedClaim?.id, documentUrl, auth.token])

  // Effective page count (fallback to document metadata page count if stream is loading/mock)
  const totalPagesCount = numPages || (activeDoc?.pageCount || 24)

  // Calculated page dimensions
  const pageWidth = Math.min(Math.floor(650 * scale), 1200)
  const pageHeight = Math.floor(pageWidth * aspectRatio)

  // Virtualizer for smooth viewport-only rendering
  const virtualizer = useVirtualizer({
    count: totalPagesCount,
    getScrollElement: () => containerRef.current,
    estimateSize: () => pageHeight + 24, // height + gap
    overscan: 2, // render only 2 pages above and 2 pages below viewport for maximum memory efficiency
  })

  // Sync scroll position with page indicator
  const handleScroll = () => {
    if (!containerRef.current) return
    const scrollTop = containerRef.current.scrollTop
    const estimatedPage = Math.min(
      totalPagesCount,
      Math.max(1, Math.floor(scrollTop / (pageHeight + 24)) + 1)
    )
    if (estimatedPage !== currentPage) {
      setCurrentPage(estimatedPage)
      setJumpPageInput(String(estimatedPage))
    }
  }

  const handleJumpToPage = (e: React.FormEvent) => {
    e.preventDefault()
    const target = parseInt(jumpPageInput, 10)
    if (!isNaN(target) && target >= 1 && target <= totalPagesCount) {
      virtualizer.scrollToIndex(target - 1, { align: "start" })
      setCurrentPage(target)
    }
  }

  const handleZoom = (delta: number) => {
    setScale((prev) => Math.min(Math.max(0.6, prev + delta), 2.5))
  }
 

  if (!documentModalOpen || !selectedClaim) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200">
      <div
        ref={modalContainerRef}
        className={`w-full flex flex-col bg-card border border-border shadow-2xl overflow-hidden transition-all duration-300 ${
          isFullscreen
            ? "fixed inset-0 z-50 rounded-none h-screen"
            : "max-w-6xl h-[92vh] rounded-2xl"
        }`}
      >
        {/* Modal Top Header Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3 shrink-0">
          {/* Document & Claim Info */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen((prev) => !prev)}
              title={sidebarOpen ? "Hide Page Navigation" : "Show Page Navigation"}
              className="flex size-8 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-accent transition cursor-pointer"
            >
              {sidebarOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileText className="size-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground line-clamp-1">
                  {activeDoc?.name || `Claim Evidence PDF - ${selectedClaim.claimNumber}`}
                </h3>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-medium">
                  <span className="font-mono">{selectedClaim.claimNumber}</span>
                  <span>•</span>
                  <span>{selectedClaim.claimant}</span>
                  <span>•</span>
                  <span className="uppercase text-[10px] font-bold text-primary px-1.5 py-0.2 rounded-md bg-primary/10">
                    {selectedClaim.status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Center Toolbar: Jump to Page & Zoom Controls */}
          <div className="flex items-center gap-2">
            {/* Page Jump */}
            <form onSubmit={handleJumpToPage} className="flex items-center gap-1.5 bg-background border border-border rounded-lg px-2 py-1">
              <span className="text-xs font-semibold text-muted-foreground">Page</span>
              <input
                type="text"
                value={jumpPageInput}
                onChange={(e) => setJumpPageInput(e.target.value)}
                className="w-10 h-6 text-center text-xs font-bold bg-muted/50 rounded text-foreground outline-none focus:ring-1 focus:ring-ring"
              />
              <span className="text-xs font-semibold text-muted-foreground">of {totalPagesCount}</span>
            </form>

            <div className="h-5 w-px bg-border mx-1" />

            {/* Zoom Controls */}
            <div className="flex items-center gap-1 bg-background border border-border rounded-lg p-0.5">
              <button
                onClick={() => handleZoom(-0.15)}
                title="Zoom Out"
                className="flex size-7 items-center justify-center rounded-md text-foreground hover:bg-accent transition cursor-pointer"
              >
                <ZoomOut className="size-3.5" />
              </button>

              <span className="text-xs font-bold text-foreground px-1.5 w-12 text-center">
                {Math.round(scale * 100)}%
              </span>

              <button
                onClick={() => handleZoom(0.15)}
                title="Zoom In"
                className="flex size-7 items-center justify-center rounded-md text-foreground hover:bg-accent transition cursor-pointer"
              >
                <ZoomIn className="size-3.5" />
              </button>

              <button
                onClick={() => setScale(1.0)}
                title="Reset Zoom (100%)"
                className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition cursor-pointer"
              >
                <RotateCcw className="size-3" />
              </button>
            </div>
          </div>

          {/* Right Toolbar Actions */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsFullscreen((prev) => !prev)}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              className="flex size-8 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-accent transition cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>

            <button
              onClick={() => dispatch(closeDocumentModal())}
              title="Close Modal"
              className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground hover:bg-destructive hover:text-destructive-foreground transition cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Modal Main Body */}
        <div className="flex flex-1 overflow-hidden relative">
          {/* Main PDF Scrollable Viewport Container */}
          <div
            ref={containerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto bg-muted/40 p-4 sm:p-6 relative scroll-smooth"
          >
            {/* Loading Indicator */}
            {isLoadingPdf && (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 className="size-10 animate-spin text-primary mb-3" />
                <p className="text-sm font-bold text-foreground">Loading PDF Document...</p>
              </div>
            )}

            {/* Virtualized Pages Stack */}
            {!isLoadingPdf && (
              <div
                className="relative mx-auto"
                style={{
                  height: `${virtualizer.getTotalSize()}px`,
                  width: `${pageWidth}px`,
                  maxWidth: "100%",
                }}
              >
                {virtualizer.getVirtualItems().map((virtualRow) => {
                  const pageNumber = virtualRow.index + 1
                  const docId = activeDoc?.id || (selectedClaim ? `doc-${selectedClaim.id}` : "")

                  return (
                    <div
                      key={virtualRow.key}
                      data-index={virtualRow.index}
                      className="absolute top-0 left-0 w-full flex justify-center"
                      style={{
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                    >
                      <PdfPageItem
                        documentId={docId}
                        pageNumber={pageNumber}
                        scale={scale}
                        pageHeight={pageHeight}
                        pageWidth={pageWidth}
                        isVisible={true}
                        token={auth.token}
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        
      </div>
    </div>
  )
}
