/**
 * Component photos, keyed by component name ("brand model", exactly as the app shows it).
 * Files live in public/components/. A component's own `image_url` (set by an admin) takes priority.
 *
 * To add your own photo, copy it into public/components/ and add one line to PHOTOS:
 *   "NZXT H510": { src: "/components/nzxt-h510.jpg" },
 *
 * Someone else's photo: only use it if you are allowed to, fill in author, license and source
 * (most licences require the credit to stay visible), and add it to public/components/CREDITS.md.
 */
export type Photo = {
  src: string;
  author?: string;
  license?: keyof typeof LICENSE_URL;
  /** Page the photo came from. */
  source?: string;
  /** Shown when the photo is not exactly the listed product. */
  note?: string;
};

export const LICENSE_URL = {
  "CC0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "Free Art License": "https://artlibre.org/licence/lal/en/",
};

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const PHOTOS: Record<string, Photo> = {
  "AMD Ryzen 5 5600G": { src: "/components/amd-ryzen-5-5600g.jpg", author: "Fritzchens Fritz", license: "CC0",
    source: commons("AMD@7nm@Zen3@Cezanne@Ryzen_5_5600G@100-000000252_EF_2127SUS_9JP9827S10002_DSCx1.jpg") },
  "AMD Ryzen 7 5700X": { src: "/components/amd-ryzen-7-5700x.jpg", author: "Qurren", license: "CC BY-SA 4.0",
    source: commons("AMD_Ryzen_7_5700X_1.jpg") },
  "AMD Ryzen 5 7600": { src: "/components/amd-ryzen-5-7600.jpg", author: "Rainer Knäpper (Smial)", license: "Free Art License",
    source: commons("AMD_Ryzen_5_7600_top_IMGP6773_smial_wp.jpg") },
  "AMD Ryzen 7 7800X3D": { src: "/components/amd-ryzen-7-7800x3d.jpg", author: "Fritzchens Fritz", license: "CC0",
    source: commons("AMD@5nmCCD(6nmIOD)@Zen4@Raphael@Ryzen_7_7800X3D@100-000000910_BS_2312PGY_9LW3390030138_DSCx01.jpg") },
  "Intel Core i5-12400F": { src: "/components/intel-core-i5-12400f.jpg", author: "Fritzchens Fritz", license: "CC0",
    source: commons("Intel@intel7(10nmESF)@AlderLake@ADL-S(6P%2B0E)@i5-12400F@SRL5Z_DSCx01@VIS_(52402436460).jpg") },
  "Intel Core i5-14600K": { src: "/components/intel-core-i5-14600k.png", author: "INVADER PC", license: "CC BY 3.0",
    source: commons("Intel_Core_i5-14600K_(INVADERPC)_01.png") },
  "NVIDIA GeForce RTX 4060 (reference spec)": { src: "/components/nvidia-rtx-4060.png", author: "极客湾Geekerwan", license: "CC BY 3.0",
    source: commons("Video_%C3%BCber_die_GeForce_RTX_4060_(%E6%9E%81%E5%AE%A2%E6%B9%BEGeekerwan)_03.png"), note: "ASUS version shown" },
  "NVIDIA GeForce RTX 4070 SUPER Founders Edition": { src: "/components/nvidia-rtx-4070-super.png", author: "极客湾Geekerwan", license: "CC BY 3.0",
    source: commons("Video_%C3%BCber_die_RTX_4070_Super_und_Vergleichskarten_(%E6%9E%81%E5%AE%A2%E6%B9%BEGeekerwan)_05.png"), note: "Two cards shown" },
  "Kingston NV2 2TB NVMe": { src: "/components/kingston-nv2-2tb.jpg", author: "Jacek Halicki", license: "CC BY-SA 4.0",
    source: commons("2023_Dysk_SSD_Kingston_NV2_2TB.jpg") },
  "Crucial MX500 500GB SATA": { src: "/components/crucial-mx500.jpg", author: "Solomon203", license: "CC BY-SA 4.0",
    source: commons("CT1000MX500SSD1_rear_20210220.jpg"), note: "Back of the 1TB model shown" },
  "Corsair 4000D Airflow": { src: "/components/corsair-4000d-airflow.jpg", author: "PJ", license: "CC BY-SA 4.0",
    source: commons("Corsair_4000D_Airflow_mid-tower_ATX_case.tif") },
  "DeepCool AK400": { src: "/components/deepcool-ak400.jpg", author: "Qurren", license: "CC BY-SA 4.0",
    source: commons("DeepCool_AK400_1.jpg") },
};
