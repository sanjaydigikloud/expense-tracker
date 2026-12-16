// Fingerprint lock (phone app only).
// The phone's PIN/pattern is also allowed, so you can't get locked out
// if the fingerprint sensor fails.
import { BiometryType, NativeBiometric } from "@capgo/capacitor-native-biometric";
import { isNative } from "./platform.js";

export async function lockStatus() {
  if (!isNative) return { available: false, message: "Fingerprint lock works in the phone app only." };
  try {
    const r = await NativeBiometric.isAvailable({ useFallback: true });
    if (r.isAvailable) return { available: true };
    return {
      available: false,
      message: r.deviceIsSecure
        ? "No fingerprint is set up on this phone. Add one in your phone's Settings → Security."
        : "Set a screen lock (PIN, pattern or password) and a fingerprint in your phone's Settings first.",
    };
  } catch (err) {
    return { available: false, message: `Fingerprint isn't available: ${err?.message ?? err}` };
  }
}

// Shows the phone's fingerprint prompt. Resolves when it succeeds, throws otherwise.
export async function verify(reason) {
  await NativeBiometric.verifyIdentity({
    reason,
    title: "Ex Tracker",
    subtitle: reason,
    maxAttempts: 5,
    allowedBiometryTypes: [
      BiometryType.FINGERPRINT,
      BiometryType.FACE_AUTHENTICATION,
      BiometryType.IRIS_AUTHENTICATION,
      BiometryType.DEVICE_CREDENTIAL,
    ],
  });
}
