import { useEffect, useRef, useState } from 'react';
import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import { VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';

// Served by the app itself instead of the library's default CDN, so scanning also starts offline.
prepareZXingModule({
  overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
});

function cameraError(e: unknown): string {
  const name = (e as Error)?.name;
  if (name === 'NotAllowedError') return 'Kein Zugriff auf die Kamera. Erlaube ihn in den Browser-Einstellungen oder tippe die Nummer ein.';
  if (name === 'NotFoundError') return 'Keine Kamera gefunden. Tippe die Nummer unter dem Barcode ein.';
  return 'Die Kamera lässt sich nicht starten. Tippe die Nummer unter dem Barcode ein.';
}

/** Camera preview that reports the first food barcode it sees. Loaded on demand (WebAssembly). */
export default function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCodeRef = useRef(onCode);
  const [error, setError] = useState<string>();
  useEffect(() => {
    onCodeRef.current = onCode;
  });

  useEffect(() => {
    let isStopped = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;
    const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });

    const scan = async () => {
      const video = videoRef.current;
      if (isStopped || !video) return;
      // Frames without a picture yet make detect() throw; the next round tries again.
      const codes = video.readyState >= 2 ? await detector.detect(video).catch(() => []) : [];
      if (isStopped) return;
      if (codes[0]) {
        navigator.vibrate?.(80);
        onCodeRef.current(codes[0].rawValue);
        return;
      }
      timer = setTimeout(() => void scan(), 150);
    };

    void (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
        stream = s;
        if (isStopped || !videoRef.current) return s.getTracks().forEach((t) => t.stop());
        videoRef.current.srcObject = s;
        await videoRef.current.play();
        await scan();
      } catch (e) {
        if (!isStopped) setError(cameraError(e));
      }
    })();
    return () => {
      isStopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  if (error) return <Text>{error}</Text>;
  return (
    <VStack gap={2}>
      <video ref={videoRef} className="scanner" muted playsInline />
      <Text type="supporting" size="sm" justify="center">Halte den Barcode ruhig ins Bild.</Text>
    </VStack>
  );
}
