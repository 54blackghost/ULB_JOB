import { jsPDF } from "jspdf";
import { contactLine, sections } from "./content";

// Les polices intégrées au PDF couvrent le français, mais pas toutes les lettres
// africaines : celles-ci sont remplacées par la lettre latine la plus proche.
const closest = {
  ŋ: "n", Ŋ: "N", ɲ: "n", Ɲ: "N", ɔ: "o", Ɔ: "O", ɛ: "e", Ɛ: "E", ə: "e", Ə: "E",
  ɓ: "b", Ɓ: "B", ɗ: "d", Ɗ: "D", ʉ: "u", Ʉ: "U", ɨ: "i", Ɨ: "I", ƙ: "k", Ƙ: "K", ƴ: "y", Ƴ: "Y",
};
// Caractères de la table Windows-1252, utilisée par ces polices.
const supported = /[\n\x20-\x7e\xa1-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/;

export const toPdfText = (text) =>
  [...(text ?? "").normalize("NFC").replace(/[^\S\n]/g, " ")]
    .map((c) => {
      if (supported.test(c)) return c;
      const [first] = c.normalize("NFD");
      const base = closest[first] ?? first;
      return supported.test(base) ? base : "";
    })
    .join("");

const PAGE = { width: 210, height: 297, margin: 18 };
const navy = [19, 36, 58];
const gray = [95, 105, 120];
const black = [40, 48, 60];

/** Construit le PDF (A4, texte sélectionnable) et renvoie le document jsPDF. */
export const makePdf = (cv) => {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const width = PAGE.width - 2 * PAGE.margin;
  let y = PAGE.margin;
  const room = (height) => {
    if (y + height <= PAGE.height - PAGE.margin) return;
    doc.addPage();
    y = PAGE.margin;
  };
  const write = (text, { size = 10, bold = false, color = black, after = 0 } = {}) => {
    const clean = toPdfText(text).trim();
    if (!clean) return;
    const style = () =>
      doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size).setTextColor(...color);
    style();
    const height = size * 0.5;
    for (const line of doc.splitTextToSize(clean, width)) {
      room(height);
      doc.text(line, PAGE.margin, y + size * 0.35);
      y += height;
    }
    y += after;
  };

  write(cv.full_name, { size: 24, bold: true, color: navy, after: 1 });
  write(cv.headline, { size: 13, color: gray, after: 2 });
  write(contactLine(cv), { size: 9.5, color: gray, after: 2 });

  for (const { title, items } of sections(cv)) {
    // Un titre n'est jamais laissé seul en bas de page.
    room(26);
    y += 4;
    write(title.toUpperCase(), { size: 10.5, bold: true, color: navy, after: 0.5 });
    doc.setDrawColor(...navy).setLineWidth(0.3);
    doc.line(PAGE.margin, y, PAGE.width - PAGE.margin, y);
    y += 3;
    for (const { heading, meta, text } of items) {
      if (heading) room(16);
      write(heading, { size: 11, bold: true });
      write(meta, { size: 9.5, color: gray, after: 0.8 });
      write(text);
      y += 2.5;
    }
  }
  doc.setProperties({ title: toPdfText(`CV ${cv.full_name ?? ""}`).trim(), creator: "ULB JOB" });
  return doc;
};

export const pdfFile = (cv) => {
  const name = toPdfText(cv.full_name)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return new File([makePdf(cv).output("blob")], `CV-${name || "ULB-JOB"}.pdf`, {
    type: "application/pdf",
  });
};

/** Enregistre le fichier sur l'appareil. */
export const downloadPdf = (cv) => {
  const file = pdfFile(cv);
  const url = URL.createObjectURL(file);
  const link = Object.assign(document.createElement("a"), { href: url, download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
