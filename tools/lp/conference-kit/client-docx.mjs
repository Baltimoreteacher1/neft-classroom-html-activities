import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

export async function makeConferenceDocx({ title, sections }) {
  const children = [
    new Paragraph({ text: title, heading: HeadingLevel.TITLE }),
    new Paragraph({
      children: [
        new TextRun({ text: "The Language Page · Family–Teacher Conference Kit", italics: true }),
      ],
    }),
  ];

  for (const section of sections) {
    if (!section.lines.length) continue;
    children.push(new Paragraph({ text: section.title, heading: HeadingLevel.HEADING_1 }));
    for (const line of section.lines) {
      children.push(
        new Paragraph({
          // A line with no value (a checked question) is the label alone, not "Question?: ".
          children: line.value
            ? [
                new TextRun({ text: `${line.label}: `, bold: true }),
                new TextRun({ text: line.value }),
              ]
            : [new TextRun({ text: `• ${line.label}` })],
          spacing: { after: 120 },
        }),
      );
    }
  }

  const doc = new Document({
    creator: "The Language Page",
    title,
    subject: "Family–teacher conference notes",
    sections: [{ properties: {}, children }],
  });
  return Packer.toBlob(doc);
}
