const fs = require('fs');
const zlib = require('zlib');

class ZipFile {
  constructor() {
    this.files = [];
  }
  addFile(name, contentBuffer) {
    const isBuffer = Buffer.isBuffer(contentBuffer);
    const buf = isBuffer ? contentBuffer : Buffer.from(contentBuffer, 'utf8');
    const compressed = zlib.deflateRawSync(buf);
    this.files.push({
      name: name.replace(/\\/g, '/'),
      data: compressed,
      uncompressedSize: buf.length,
      compressedSize: compressed.length,
      crc: this.crc32(buf)
    });
  }
  crc32(buf) {
    let crc = 0 ^ (-1);
    for (let i = 0; i < buf.length; i++) {
      crc = (crc >>> 8) ^ this.table[(crc ^ buf[i]) & 0xFF];
    }
    return (crc ^ (-1)) >>> 0;
  }
  toBuffer() {
    const parts = [];
    const cdParts = [];
    let offset = 0;

    for (const file of this.files) {
      const nameBuf = Buffer.from(file.name, 'utf8');
      const localHeader = Buffer.alloc(30);
      localHeader.writeUInt32LE(0x04034b50, 0);
      localHeader.writeUInt16LE(20, 4);
      localHeader.writeUInt16LE(0, 6);
      localHeader.writeUInt16LE(8, 8);
      localHeader.writeUInt16LE(0, 10);
      localHeader.writeUInt16LE(0, 12);
      localHeader.writeUInt32LE(file.crc, 14);
      localHeader.writeUInt32LE(file.compressedSize, 18);
      localHeader.writeUInt32LE(file.uncompressedSize, 22);
      localHeader.writeUInt16LE(nameBuf.length, 26);
      localHeader.writeUInt16LE(0, 28);

      parts.push(localHeader, nameBuf, file.data);

      const cdHeader = Buffer.alloc(46);
      cdHeader.writeUInt32LE(0x02014b50, 0);
      cdHeader.writeUInt16LE(20, 4);
      cdHeader.writeUInt16LE(20, 6);
      cdHeader.writeUInt16LE(0, 8);
      cdHeader.writeUInt16LE(8, 10);
      cdHeader.writeUInt16LE(0, 12);
      cdHeader.writeUInt16LE(0, 14);
      cdHeader.writeUInt32LE(file.crc, 16);
      cdHeader.writeUInt32LE(file.compressedSize, 20);
      cdHeader.writeUInt32LE(file.uncompressedSize, 24);
      cdHeader.writeUInt16LE(nameBuf.length, 28);
      cdHeader.writeUInt16LE(0, 30);
      cdHeader.writeUInt16LE(0, 32);
      cdHeader.writeUInt16LE(0, 34);
      cdHeader.writeUInt16LE(0, 36);
      cdHeader.writeUInt32LE(0, 38);
      cdHeader.writeUInt32LE(offset, 42);

      cdParts.push(cdHeader, nameBuf);
      offset += localHeader.length + nameBuf.length + file.data.length;
    }

    const cdBuffer = Buffer.concat(cdParts);
    const cdOffset = offset;
    const cdSize = cdBuffer.length;

    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(this.files.length, 8);
    eocd.writeUInt16LE(this.files.length, 10);
    eocd.writeUInt32LE(cdSize, 12);
    eocd.writeUInt32LE(cdOffset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...parts, cdBuffer, eocd]);
  }
}

ZipFile.prototype.table = (() => {
  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c;
  }
  return table;
})();

const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Id="aj-theme" Version="1.1.0" Publisher="AmineJhilel" />
    <DisplayName>AJ-Theme</DisplayName>
    <Description>A premium dark Visual Studio Code theme by Amine Jhilel, featuring sophisticated cyberpunk aesthetics, midnight OLED deep black mode, and optimal contrast for developers.</Description>
    <Icon>extension/images/icon.png</Icon>
    <Categories>Themes</Categories>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code" />
  </Installation>
  <Dependencies />
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/images/icon.png" Addressable="true" />
  </Assets>
</PackageManifest>`;

const contentTypesXml = `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json" />
  <Default Extension="md" ContentType="text/markdown" />
  <Default Extension="png" ContentType="image/png" />
  <Default Extension="xml" ContentType="text/xml" />
  <Default Extension="vsixmanifest" ContentType="text/xml" />
</Types>`;

const zip = new ZipFile();
zip.addFile('[Content_Types].xml', contentTypesXml);
zip.addFile('extension.vsixmanifest', manifestXml);
zip.addFile('extension/package.json', fs.readFileSync('package.json'));
zip.addFile('extension/README.md', fs.readFileSync('README.md'));
zip.addFile('extension/CHANGELOG.md', fs.readFileSync('CHANGELOG.md'));
zip.addFile('extension/themes/aj-theme-color-theme.json', fs.readFileSync('themes/aj-theme-color-theme.json'));
zip.addFile('extension/themes/aj-theme-dark.json', fs.readFileSync('themes/aj-theme-dark.json'));
zip.addFile('extension/images/icon.png', fs.readFileSync('images/icon.png'));
zip.addFile('extension/images/logo.png', fs.readFileSync('images/logo.png'));

const vsixBuf = zip.toBuffer();
fs.writeFileSync('aj-theme-1.1.0.vsix', vsixBuf);
console.log('aj-theme-1.1.0.vsix created successfully! Size:', vsixBuf.length, 'bytes');
