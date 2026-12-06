import type { MetadataRoute } from "next";

/**
 * Web app manifest — lets players add the portal to their home screen, which is
 * also what enables training-reminder notifications on iPhone (iOS 16.4+).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "مارين مدى كلوب — بوابة اللاعب",
    short_name: "مارين مدى كلوب",
    description: "مارين مدى كلوب — تطوير لاعبي كرة القدم الناشئين",
    lang: "ar",
    dir: "rtl",
    start_url: "/portal",
    scope: "/",
    display: "standalone",
    background_color: "#ececee",
    theme_color: "#6b1424",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
