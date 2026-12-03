import { useEffect, useState } from 'react';

// Ukuran layar Vivo Y55s (Vivo 1610): 720 x 1280 (9:16)
const PHONE_WIDTH = 720;
const PHONE_HEIGHT = 1280;

// Menampilkan /tv di TV sebagai bingkai portrait seukuran HP Vivo Y55s.
// iframe dipakai supaya media query & layout di dalamnya sama persis seperti di HP.
export default function TvFramePage() {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / PHONE_WIDTH, window.innerHeight / PHONE_HEIGHT));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return (
    <div className="tv-frame-stage">
      <iframe
        title="AbsenSI Kiosk TV"
        src="/tv?embed=1"
        className="tv-frame-phone"
        style={{ width: PHONE_WIDTH, height: PHONE_HEIGHT, transform: `scale(${scale})` }}
        allow="camera; microphone; autoplay; fullscreen"
      />
    </div>
  );
}
