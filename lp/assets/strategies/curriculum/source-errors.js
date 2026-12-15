// What a teacher reads when a file is refused, in both languages, for any page that imports a file.
// Spanish is a draft awaiting native-speaker review.
export const SOURCE_ERRORS = {
  type: {
    en: "This file type is not supported. Use PowerPoint (.pptx), Word (.docx), PDF, Excel (.xlsx), CSV or plain text. For an older .ppt, .doc or .xls file, open it and save a copy in the newer format.",
    es: "Este tipo de archivo no se admite. Use PowerPoint (.pptx), Word (.docx), PDF, Excel (.xlsx), CSV o texto sin formato. Si el archivo es .ppt, .doc o .xls, ábralo y guarde una copia en el formato más nuevo.",
  },
  size: {
    en: "This file is too large to read here (the limit is 40 MB). Save a copy with fewer pages or smaller pictures, or paste the text.",
    es: "Este archivo es demasiado grande para leerlo aquí (el límite es 40 MB). Guarde una copia con menos páginas o imágenes más pequeñas, o pegue el texto.",
  },
  signature: {
    en: "What is inside this file does not match its name. Open it in the program that made it, save a new copy, and choose that copy.",
    es: "El contenido de este archivo no coincide con su nombre. Ábralo en el programa con el que se creó, guarde una copia nueva y elija esa copia.",
  },
  macro: {
    en: "This file contains macros or active controls, so it was not opened. Save a copy as a regular .pptx, .docx or .xlsx file and choose that copy.",
    es: "Este archivo contiene macros o controles activos, así que no se abrió. Guarde una copia como archivo .pptx, .docx o .xlsx normal y elija esa copia.",
  },
  encrypted: {
    en: "This file is locked with a password. Save a copy without the password and choose that copy, or paste the text.",
    es: "Este archivo está protegido con contraseña. Guarde una copia sin contraseña y elija esa copia, o pegue el texto.",
  },
  "zip-bomb": {
    en: "This file unpacks to far more data than a lesson should, so reading stopped. Save a new copy from the original program, or paste the text.",
    es: "Este archivo contiene muchos más datos de los que tendría una lección, así que la lectura se detuvo. Guarde una copia nueva desde el programa original o pegue el texto.",
  },
  "too-many": {
    en: "This file has too many pages, slides, rows or parts to read at once. Save a copy with only the lessons you need.",
    es: "Este archivo tiene demasiadas páginas, diapositivas, filas o partes para leerlo de una vez. Guarde una copia solo con las lecciones que necesita.",
  },
  xml: {
    en: "This file contains content that is not safe to read, so it was not opened. Save a new copy from the original program, or paste the text.",
    es: "Este archivo incluye contenido que no es seguro leer, así que no se abrió. Guarde una copia nueva desde el programa original o pegue el texto.",
  },
  timeout: {
    en: "Reading this file took too long, so it stopped. Try a copy with fewer pages, or paste the text.",
    es: "La lectura de este archivo tardó demasiado y se detuvo. Pruebe con una copia que tenga menos páginas o pegue el texto.",
  },
  scanned: {
    en: "This PDF has pictures of pages and no text to read. Paste the text, type it into the CSV template, or choose the original Word or PowerPoint file.",
    es: "Este PDF contiene imágenes de páginas, sin texto que se pueda leer. Pegue el texto, escríbalo en la plantilla CSV o elija el archivo original de Word o PowerPoint.",
  },
  empty: {
    en: "No text was found. Check that this is the right file, or paste the text.",
    es: "No se encontró texto. Compruebe que sea el archivo correcto o pegue el texto.",
  },
  corrupt: {
    en: "This file is damaged or incomplete, so it could not be read. Save a new copy from the original program, or paste the text.",
    es: "Este archivo está dañado o incompleto y no se pudo leer. Guarde una copia nueva desde el programa original o pegue el texto.",
  },
};

/** Notes about a file that was read. Not errors: each tells the teacher what to check. */
export const SOURCE_WARNINGS = {
  "hidden-slides": {
    en: "Some slides are hidden in the original. They are included and marked.",
    es: "Algunas diapositivas están ocultas en el original. Se incluyen y están marcadas.",
  },
  "hidden-sheets": {
    en: "Hidden sheets were left out.",
    es: "Se omitieron las hojas ocultas.",
  },
  "merged-cells": {
    en: "A table has merged cells. Check that each value is in the right place.",
    es: "Una tabla tiene celdas combinadas. Compruebe que cada valor esté en su lugar.",
  },
  "equation-text": {
    en: "Some equations were changed to plain text. Check each one.",
    es: "Algunas ecuaciones se convirtieron en texto sin formato. Compruebe cada una.",
  },
  "linked-images": {
    en: "Some pictures are links to other sites. They were not downloaded.",
    es: "Algunas imágenes son enlaces a otros sitios. No se descargaron.",
  },
  "image-limit": {
    en: "Some pictures were too large or too many to bring in.",
    es: "Algunas imágenes eran demasiado grandes o demasiadas para incluirlas.",
  },
  "no-text": {
    en: "This file has pictures and no text. Type what students need to read.",
    es: "Este archivo tiene imágenes y no tiene texto. Escriba lo que los estudiantes deben leer.",
  },
  "pages-without-text": {
    en: "Some pages have no text to read. They may be scans or pictures.",
    es: "Algunas páginas no tienen texto que se pueda leer. Pueden ser imágenes o páginas escaneadas.",
  },
  "long-cells": {
    en: "Some cells were very long and were shortened.",
    es: "Algunas celdas eran muy largas y se acortaron.",
  },
};
