/**
 * Fiche institutionnelle IFT — indices fournis par le porteur de projet.
 * Tant que l'administration n'a pas confirmé officiellement, toutes ces
 * informations restent marquées UNVERIFIED et ne doivent pas être présentées
 * comme des données validées.
 */

export type VerificationStatus = "UNVERIFIED" | "OFFICIAL";

export const IFT_PRESENTATION = {
  name: "Institut français du Togo",
  shortName: "IFT",
  city: "Lomé",
  country: "Togo",
  verificationStatus: "UNVERIFIED" as VerificationStatus,
  verificationNote:
    "Informations indicatives en attente de confirmation officielle par l'administration de l'Institut.",
  address: {
    line: "Avenue du Général de Gaulle, Quartier Administratif, Lomé",
    status: "UNVERIFIED" as VerificationStatus,
  },
  gps: {
    latitude: 6.12433,
    longitude: 1.21612,
    label: "6.12433 N / 1.21612 E",
    status: "UNVERIFIED" as VerificationStatus,
  },
  phone: {
    display: "+228 22 53 58 00",
    tel: "+22822535800",
    status: "UNVERIFIED" as VerificationStatus,
  },
  website: {
    display: "institutfrancais-togo.com",
    href: "https://institutfrancais-togo.com",
    status: "UNVERIFIED" as VerificationStatus,
  },
  openingHours: {
    display: "Lun–Sam 09:00–13:00 & 14:30–17:30",
    status: "UNVERIFIED" as VerificationStatus,
  },
  mapUrl:
    "https://www.openstreetmap.org/?mlat=6.12433&mlon=1.21612#map=17/6.12433/1.21612",
} as const;

export function isIftDataOfficial(): boolean {
  return IFT_PRESENTATION.verificationStatus === "OFFICIAL";
}
