// Save a text file: on the phone, open the Share menu (Drive, WhatsApp, Files, email...);
// in a browser, download it.
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { isNative } from "./platform.js";

export async function shareTextFile(filename, text, mime) {
  if (isNative) {
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: text,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    try {
      await Share.share({ title: filename, files: [uri], dialogTitle: "Save or send" });
    } catch (err) {
      if (!/cancel/i.test(String(err?.message ?? err))) throw err;
      return false;
    }
    return true;
  }

  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
