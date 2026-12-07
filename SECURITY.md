# Security Policy

## Supported versions

Only the [latest release](https://github.com/SebastianUrdaneguiBisalaya/kibo/releases/latest) receives fixes.

## Reporting a vulnerability

**Please do not open a public issue.** Report it privately from the repository's [Security tab](https://github.com/SebastianUrdaneguiBisalaya/kibo/security/advisories/new).

Include what an attacker could do, the steps to reproduce it, your system and the app version. Do not send real private documents.

You can expect a first answer within a week. Please allow time for a fix to be released before disclosing it.

## In scope

- Running code or reading files through a crafted document or image.
- The interface reaching files you did not choose.
- Tampering with updates or with the LibreOffice download.
- Anything that sends your files or data off your computer.

Vulnerabilities in third-party software (Electron, LibreOffice, libraries) belong to their projects; tell us if Kibo needs to update.

## How Kibo protects you

- The interface runs sandboxed, with context isolation, no Node access, a strict Content-Security-Policy and every permission denied.
- Each request to the main process is checked for its origin and validated.
- Only files you chose, dropped or created with Kibo can be read.
- The LibreOffice download comes from a fixed official address and is verified by SHA-256.
- Release builds enable Electron Fuses against running other code.

Builds are **not** signed with a developer certificate. Download them only from this repository's Releases.
