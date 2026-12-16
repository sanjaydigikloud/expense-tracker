import { Capacitor } from "@capacitor/core";

// true inside the Android/iOS app, false in a normal browser
export const isNative = Capacitor.isNativePlatform();

export const APP_NAME = "Ex Tracker";
export const APP_VERSION = "3.0.0";
