import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef, useCallback } from 'react'
import { Icon } from './Icon'

export interface SignatureCanvasHandle {
  clear: () => void
  isEmpty: () => boolean
  getFile: () => Promise<File | null>
}

interface SignatureCanvasProps {
  onChange?: (file: File | null) => void
  disabled?: boolean
}

export const SignatureCanvas = forwardRef<SignatureCanvasHandle, SignatureCanvasProps>(
  ({ onChange, disabled = false }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const [isDrawing, setIsDrawing] = useState(false)
    const [hasStrokes, setHasStrokes] = useState(false)
    const pointsCountRef = useRef(0)

    const initCanvas = useCallback(() => {
      const canvas = canvasRef.current
      if (!canvas) return

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // Ukuran display
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1

      // Set display buffer sesuai DPR untuk kejernihan di layar retina/ponsel
      canvas.width = Math.floor(rect.width * dpr)
      canvas.height = Math.floor(rect.height * dpr)

      ctx.scale(dpr, dpr)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 2.5
      ctx.strokeStyle = '#3a080c' // Tinta marun gelap kontras di atas kanvas terang

      // Background canvas transparan agar hasil PNG rapi
      ctx.clearRect(0, 0, rect.width, rect.height)
    }, [])

    useEffect(() => {
      initCanvas()
      const handleResize = () => {
        // Jangan hapus jika sudah ada coretan saat resize kecil, tapi perbarui jika kosong
        if (pointsCountRef.current === 0) {
          initCanvas()
        }
      }
      window.addEventListener('resize', handleResize)
      return () => window.removeEventListener('resize', handleResize)
    }, [initCanvas])

    const getCanvasPos = (clientX: number, clientY: number) => {
      const canvas = canvasRef.current
      if (!canvas) return { x: 0, y: 0 }
      const rect = canvas.getBoundingClientRect()
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      }
    }

    const startDrawing = (clientX: number, clientY: number) => {
      if (disabled) return
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      setIsDrawing(true)
      const { x, y } = getCanvasPos(clientX, clientY)
      ctx.beginPath()
      ctx.moveTo(x, y)
      pointsCountRef.current += 1
    }

    const draw = (clientX: number, clientY: number) => {
      if (!isDrawing || disabled) return
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const { x, y } = getCanvasPos(clientX, clientY)
      ctx.lineTo(x, y)
      ctx.stroke()
      pointsCountRef.current += 1

      if (!hasStrokes) {
        setHasStrokes(true)
      }
    }

    const stopDrawing = async () => {
      if (!isDrawing) return
      setIsDrawing(false)

      if (pointsCountRef.current > 5) {
        setHasStrokes(true)
        if (onChange) {
          const file = await exportToFile()
          onChange(file)
        }
      }
    }

    const clearCanvas = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const rect = canvas.getBoundingClientRect()
      ctx.clearRect(0, 0, rect.width, rect.height)
      pointsCountRef.current = 0
      setHasStrokes(false)
      if (onChange) {
        onChange(null)
      }
    }

    const exportToFile = (): Promise<File | null> => {
      return new Promise((resolve) => {
        const canvas = canvasRef.current
        if (!canvas || pointsCountRef.current < 5) {
          resolve(null)
          return
        }

        // Buat temporary canvas dengan latar belakang transparan atau putih jika perlu
        canvas.toBlob((blob) => {
          if (!blob) {
            resolve(null)
            return
          }
          const file = new File([blob], 'tanda_tangan.png', { type: 'image/png' })
          resolve(file)
        }, 'image/png')
      })
    }

    useImperativeHandle(ref, () => ({
      clear: clearCanvas,
      isEmpty: () => pointsCountRef.current < 5,
      getFile: exportToFile,
    }))

    // Mouse handlers
    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
      startDrawing(e.clientX, e.clientY)
    }

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      draw(e.clientX, e.clientY)
    }

    const handleMouseUp = () => {
      stopDrawing()
    }

    const handleMouseLeave = () => {
      stopDrawing()
    }

    // Touch handlers (Mobile friendly)
    const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0]
        startDrawing(touch.clientX, touch.clientY)
      }
    }

    const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0]
        draw(touch.clientX, touch.clientY)
      }
    }

    const handleTouchEnd = () => {
      stopDrawing()
    }

    return (
      <div className="space-y-3">
        <div className="relative rounded-xl border border-slate-300 bg-white p-1 transition focus-within:border-[#d4af37] focus-within:ring-2 focus-within:ring-[#d4af37]/30">
          {/* Garis panduan tanda tangan */}
          <div className="pointer-events-none absolute bottom-12 left-6 right-6 border-b border-dashed border-slate-300" />

          {/* Placeholder hint saat kosong */}
          {!hasStrokes && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-xs text-slate-500">
              <span className="mb-1 font-medium text-slate-600">Goreskan tanda tangan Anda di sini</span>
              <span className="text-[11px] text-slate-400">
                (Mendukung sentuhan jari di ponsel atau kursor di komputer)
              </span>
            </div>
          )}

          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="h-44 w-full touch-none cursor-crosshair rounded-lg bg-slate-50/70"
            aria-label="Area gambar tanda tangan digital"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs">
            {hasStrokes ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <Icon name="check" className="!h-3.5 !w-3.5" />
                Tanda tangan digital telah tercatat
              </span>
            ) : (
              <span className="text-slate-500">Wajib dibubuhkan sebelum mengirim berkas</span>
            )}
          </p>

          <button
            type="button"
            onClick={clearCanvas}
            disabled={!hasStrokes || disabled}
            className="flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#3a080c] transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
          >
            <Icon name="close" className="!h-3.5 !w-3.5" />
            HAPUS TANDA TANGAN
          </button>
        </div>
      </div>
    )
  }
)

SignatureCanvas.displayName = 'SignatureCanvas'
