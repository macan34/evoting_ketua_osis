import { strToU8, zipSync } from 'fflate';
import type { Voter } from './types';

function escapeXml(value: string) {
  const validXml = Array.from(value).filter((character) => {
    const code = character.codePointAt(0);
    return code !== undefined && (
      code === 0x9 ||
      code === 0xA ||
      code === 0xD ||
      (code >= 0x20 && code <= 0xD7FF) ||
      (code >= 0xE000 && code <= 0xFFFD) ||
      (code >= 0x10000 && code <= 0x10FFFF)
    );
  }).join('');

  return validXml
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function inlineCell(reference: string, value: string, style: number) {
  return `<c r="${reference}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

export function createVotersWorkbook(voters: Voter[]) {
  const headers = ['No.', 'Nama', 'Kelas', 'Token', 'UID RFID', 'Status Memilih'];
  const votersRows = voters.map((voter, index) => {
    const rowNumber = index + 5;
    const striped = index % 2 === 1;
    const cells = [
      inlineCell(`A${rowNumber}`, String(index + 1), striped ? 9 : 8),
      inlineCell(`B${rowNumber}`, voter.nama, striped ? 5 : 4),
      inlineCell(`C${rowNumber}`, voter.kelas, striped ? 9 : 8),
      inlineCell(`D${rowNumber}`, voter.token, striped ? 7 : 6),
      inlineCell(`E${rowNumber}`, voter.rfid_uid || '', striped ? 7 : 6),
      inlineCell(`F${rowNumber}`, voter.status_memilih === 1 ? 'Sudah memilih' : 'Belum memilih', voter.status_memilih === 1 ? 10 : 11),
    ].join('');
    return `<row r="${rowNumber}" ht="23" customHeight="1">${cells}</row>`;
  }).join('');
  const headerCells = headers.map((header, index) =>
    inlineCell(`${String.fromCharCode(65 + index)}4`, header, 3),
  ).join('');
  const lastRow = Math.max(4, voters.length + 4);
  const generatedDate = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const stylesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="6">' +
    '<font><sz val="11"/><color rgb="FF1E293B"/><name val="Aptos"/></font>' +
    '<font><b/><sz val="16"/><color rgb="FFFFFFFF"/><name val="Aptos Display"/></font>' +
    '<font><i/><sz val="10"/><color rgb="FF64748B"/><name val="Aptos"/></font>' +
    '<font><sz val="10"/><color rgb="FF1D4ED8"/><name val="Consolas"/></font>' +
    '<font><b/><sz val="10"/><color rgb="FF166534"/><name val="Aptos"/></font>' +
    '<font><b/><sz val="10"/><color rgb="FF92400E"/><name val="Aptos"/></font>' +
    '</fonts>' +
    '<fills count="6">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF1E40AF"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/><bgColor indexed="64"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="2">' +
    '<border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FFE2E8F0"/></bottom><diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="12">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="5" fillId="5" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '<dxfs count="0"/><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>' +
    '</styleSheet>';

  const sheetXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
    `<dimension ref="A1:F${lastRow}"/>` +
    '<sheetViews><sheetView showGridLines="0" workbookViewId="0">' +
    '<pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/>' +
    '<selection pane="bottomLeft" activeCell="A5" sqref="A5"/>' +
    '</sheetView></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="20"/>' +
    '<cols>' +
    '<col min="1" max="1" width="8" customWidth="1"/>' +
    '<col min="2" max="2" width="30" customWidth="1"/>' +
    '<col min="3" max="3" width="16" customWidth="1"/>' +
    '<col min="4" max="5" width="22" customWidth="1"/>' +
    '<col min="6" max="6" width="22" customWidth="1"/>' +
    '</cols>' +
    '<sheetData>' +
    `<row r="1" ht="34" customHeight="1">${inlineCell('A1', 'DATA PEMILIH', 1)}</row>` +
    `<row r="2" ht="24" customHeight="1">${inlineCell('A2', `Dibuat ${generatedDate} · Token dan UID RFID bersifat rahasia.`, 2)}</row>` +
    '<row r="3" ht="8" customHeight="1"/>' +
    `<row r="4" ht="26" customHeight="1">${headerCells}</row>` +
    votersRows +
    '</sheetData>' +
    `<autoFilter ref="A4:F${lastRow}"/>` +
    '<mergeCells count="1"><mergeCell ref="A1:F1"/></mergeCells>' +
    '<printOptions horizontalCentered="1"/>' +
    '<pageMargins left="0.35" right="0.35" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>' +
    '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
    '</worksheet>';

  return zipSync({
    '[Content_Types].xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '</Types>',
    ),
    '_rels/.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>',
    ),
    'xl/workbook.xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets><sheet name="Data Pemilih" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '</Relationships>',
    ),
    'xl/worksheets/sheet1.xml': strToU8(sheetXml),
    'xl/styles.xml': strToU8(stylesXml),
  });
}
