<div align="center">

<img src="apps/desktop/public/kivo-logo.png" alt="Kibo logo" width="140" />

# Kibo

**Compress, convert, edit and protect your images and PDFs without uploading them anywhere.**

An open-source, local-first desktop alternative to iLovePDF for macOS and Windows.

[![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE)
![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows-111111)

[Download](https://github.com/SebastianUrdaneguiBisalaya/kibo/releases) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

</div>

## Tools

| Tool                      | Input                          | Result                                           |
| ------------------------- | ------------------------------ | ------------------------------------------------ |
| **Compress images**       | PNG, JPG, WebP, AVIF, GIF, SVG | Smaller files in the same format                 |
| **Convert and resize**    | PNG, JPG, WebP, AVIF, GIF      | PNG, JPG, WebP or AVIF, shrunk if you want       |
| **Images to PDF**         | PNG, JPG, WebP, AVIF, GIF      | One PDF with a page per image, in your order     |
| **Compress PDF**          | PDF                            | Recompresses the images inside                   |
| **PDF to images**         | PDF                            | A JPG or PNG per page                            |
| **Merge PDF**             | PDF                            | One file, with the pages in the order you choose |
| **Organize PDF**          | PDF                            | Pages rotated, deleted, reordered or extracted   |
| **Split PDF**             | PDF                            | One file per page range                          |
| **Watermark and numbers** | PDF                            | A text watermark and page numbers on every page  |
| **Protect PDF**           | PDF                            | A copy that asks for a password (AES-256)        |
| **Unlock PDF**            | PDF and its password           | A copy without password                          |
| **Word to PDF**           | DOC, DOCX                      | PDF (needs LibreOffice)                          |
| **PowerPoint to PDF**     | PPT, PPTX                      | PDF (needs LibreOffice)                          |

Originals are never overwritten. Passwords are never saved, and Kibo never tries to guess one. The other PDF tools need an unlocked copy. PDFs made mostly of text barely shrink.

## Private by design

Your files never leave your computer. Kibo uses the network for two things only:

- checking for a newer version, and
- downloading LibreOffice (about 300 MB), **only if you ask**. A copy already installed on your system is used instead.

## Install

Get the installer for your system from [Releases](https://github.com/SebastianUrdaneguiBisalaya/kibo/releases).

| System                          | File   |
| ------------------------------- | ------ |
| macOS (Apple silicon and Intel) | `.dmg` |
| Windows (x64)                   | `.exe` |

The builds are not signed with a developer certificate, so your system warns you the first time:

- **macOS:** open **System Settings → Privacy & Security** and choose **Open Anyway**.
- **Windows:** in the SmartScreen dialog choose **More info → Run anyway**.

## How it works

The interface only handles paths and progress. Reading and writing files happens in separate processes, so the window never freezes.

```mermaid
flowchart LR
    UI["Interface<br/>(sandboxed React)"] <-->|validated IPC| Main["Main process"]
    Main --> Worker["Task process<br/>one per task"]
    Main --> Info["File info process<br/>sizes and thumbnails"]
    Worker <--> Disk[("Your disk")]
    Info --> Disk
    Worker -.-> LO["LibreOffice<br/>(optional)"]
```

## Development

You need [Bun](https://bun.sh) 1.4 or newer.

```bash
git clone https://github.com/SebastianUrdaneguiBisalaya/kibo.git
cd kibo
make install
make dev-desktop
```

| Command                           | Does               |
| --------------------------------- | ------------------ |
| `make help`                       | List every command |
| `make check`                      | Lint and format    |
| `make typecheck`                  | Check the types    |
| `make test`                       | Run the tests      |
| `make dist-mac` / `make dist-win` | Package the app    |

```
apps/
  desktop/     Electron app: main process, preload and interface
  www/         Landing page
packages/
  core/        Shared types, errors and rules
  ipc/         Contract between the interface and the main process
  files/       Output paths and file access rules
  tasks/       Queue, progress and cancellation
  image/       Image compression, conversion and resizing
  pdf/         Merge, split, organize, compress, stamp, passwords and thumbnails
  office/      Documents to PDF
  components/  Optional downloads
  settings/    Local settings
  i18n/        English and Spanish
  ui/          Components and theme
```

**Built with** Electron, TypeScript, React, Tailwind CSS, shadcn/ui, sharp, SVGO, pdf-lib, PDFium and qpdf.

## License

[MIT](LICENSE) © Sebastian Marat Urdanegui Bisalaya

Bundled third-party software keeps its own license; see [third-party licenses](apps/desktop/public/third-party-licenses.txt).
