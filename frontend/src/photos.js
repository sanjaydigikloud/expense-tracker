// Receipt photos: take one with the camera or pick one from the album.
// Photos are shrunk (max 1400px, JPEG) and saved in the app's private storage.
import { Camera, MediaTypeSelection } from "@capacitor/camera";
import { Directory, Filesystem } from "@capacitor/filesystem";

const FOLDER = "receipts";
const MAX_SIZE = 1400;
const NAME_RE = /^receipts\/[\w.-]+\.jpg$/;

export const isPhotoName = (name) => typeof name === "string" && NAME_RE.test(name);

const isCancel = (err) => /cancel/i.test(String(err?.message ?? err));

// source: "camera" | "album". Returns the saved photo's name, or null if cancelled.
export async function capturePhoto(source) {
  let webPath;
  try {
    if (source === "camera") {
      const result = await Camera.takePhoto({ quality: 85, correctOrientation: true, webUseInput: true });
      webPath = result.webPath ?? (result.thumbnail && `data:image/jpeg;base64,${result.thumbnail}`);
    } else {
      const { results } = await Camera.chooseFromGallery({
        mediaType: MediaTypeSelection.Photo,
        allowMultipleSelection: false,
        limit: 1,
        quality: 85,
        correctOrientation: true,
        webUseInput: true,
      });
      const r = results?.[0];
      webPath = r?.webPath ?? (r?.thumbnail && `data:image/jpeg;base64,${r.thumbnail}`);
    }
  } catch (err) {
    if (isCancel(err)) return null;
    throw new Error(`Couldn't get the photo: ${err?.message ?? err}`);
  }
  if (!webPath) return null;

  const base64 = await shrink(webPath);
  const name = `${FOLDER}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  await writePhotoBase64(name, base64);
  return name;
}

// Load an image and redraw it smaller as JPEG. Returns base64 without the "data:" prefix.
function shrink(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIZE / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.72).split(",")[1]);
    };
    img.onerror = () => reject(new Error("Couldn't read that photo."));
    img.src = src;
  });
}

// ---------- reading / writing ----------

const urlCache = new Map();

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function readPhotoBase64(name) {
  const { data } = await Filesystem.readFile({ path: name, directory: Directory.Data });
  return typeof data === "string" ? data : blobToBase64(data);
}

// A URL an <img> can show.
export async function photoUrl(name) {
  if (!urlCache.has(name)) {
    urlCache.set(
      name,
      readPhotoBase64(name).then((b64) => `data:image/jpeg;base64,${b64}`)
    );
  }
  try {
    return await urlCache.get(name);
  } catch (err) {
    urlCache.delete(name);
    throw err;
  }
}

export async function writePhotoBase64(name, base64) {
  await Filesystem.writeFile({ path: name, data: base64, directory: Directory.Data, recursive: true });
  urlCache.delete(name);
}

export async function deletePhoto(name) {
  if (!isPhotoName(name)) return;
  urlCache.delete(name);
  try {
    await Filesystem.deleteFile({ path: name, directory: Directory.Data });
  } catch {
    /* already gone */
  }
}
