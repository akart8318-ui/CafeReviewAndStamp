import { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, Upload, X } from 'lucide-react';

interface QrScannerPanelProps {
  onDecodedText: (decodedText: string) => void;
  onClose: () => void;
}

export function QrScannerPanel({ onDecodedText, onClose }: QrScannerPanelProps) {
  const readerId = useId().replace(/:/g, '_');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handledRef = useRef(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopScanner = async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Ignore cleanup errors
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const startCamera = async () => {
      try {
        const html5Qr = new Html5Qrcode(readerId);
        scannerRef.current = html5Qr;
        await html5Qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decoded) => {
            if (handledRef.current) return;
            handledRef.current = true;
            void stopScanner().then(() => onDecodedText(decoded));
          },
          () => {}
        );
        if (mounted) {
          setCameraActive(true);
          setError(null);
        }
      } catch (err) {
        if (mounted) {
          setCameraActive(false);
          setError(
            err instanceof Error
              ? `Camera unavailable (${err.message}). Allow camera permission or upload a QR photo below.`
              : 'Camera unavailable. Allow camera permission or upload a QR photo below.'
          );
        }
      }
    };

    void startCamera();

    return () => {
      mounted = false;
      void stopScanner();
    };
  }, [readerId, onDecodedText]);

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      await stopScanner();
      const fileScanner = new Html5Qrcode(readerId);
      const decoded = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      onDecodedText(decoded);
    } catch {
      setError('Could not read a valid customer QR code from that image.');
    }
  };

  return (
    <div className="no-print rounded-3xl border-2 border-gold bg-forest p-5 shadow-2xl sm:p-6">
      <div className="flex items-center justify-between gap-3 border-b border-cream/12 pb-3">
        <div className="flex items-center gap-2 text-gold-light">
          <Camera className="h-4 w-4" />
          <h3 className="font-mono text-xs uppercase tracking-[0.16em]">
            Live Customer QR Scanner
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            void stopScanner().then(onClose);
          }}
          aria-label="Close QR Scanner"
          className="rounded-full border border-cream/20 p-1.5 text-cream/75 transition hover:bg-cream/10 hover:text-cream"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-3 text-xs text-cream/75">
        Point the counter camera at the customer’s Stamp Pass QR code to load their card and mark{' '}
        <strong>+1 stamp</strong> (1 stamp/day limit applies automatically).
      </p>

      <div className="mt-4 overflow-hidden rounded-2xl border border-cream/20 bg-forest-deep p-2">
        <div id={readerId} className="mx-auto max-w-sm overflow-hidden rounded-xl" />
        {!cameraActive && !error && (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-cream/65">
            <CameraOff className="h-4 w-4" />
            <span>Starting camera...</span>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-xl border border-red-400/35 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-cream/20 bg-cream/10 px-4 py-2 text-xs font-medium text-cream transition hover:bg-cream/20">
          <Upload className="h-3.5 w-3.5 text-gold-light" />
          <span>Scan QR Image Instead</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              void handleFileUpload(e.target.files?.[0]);
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            void stopScanner().then(onClose);
          }}
          className="rounded-full border border-cream/20 px-4 py-2 text-xs text-cream/75 hover:bg-cream/10"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
