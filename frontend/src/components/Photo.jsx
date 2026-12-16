import { useEffect, useState } from "react";
import { photoUrl } from "../photos.js";

// Shows a saved receipt photo by name.
export function PhotoImg({ name, className, alt = "Receipt photo" }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setSrc(null);
    setFailed(false);
    photoUrl(name)
      .then((url) => alive && setSrc(url))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [name]);

  if (failed) return <span className={`${className} photo-missing`}>🖼️</span>;
  if (!src) return <span className={`${className} photo-loading`} />;
  return <img className={className} src={src} alt={alt} />;
}

// Full-screen photo view. Tap anywhere to close.
export function PhotoViewer({ name, onClose }) {
  return (
    <div className="viewer" onClick={onClose} role="dialog" aria-label="Receipt photo">
      <PhotoImg name={name} className="viewer-img" />
      <button className="viewer-close" aria-label="Close">✕</button>
    </div>
  );
}
