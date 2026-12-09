# Windows Tesseract OCR Installation Guide

`pytesseract` (included in `ai-service/matrimonial-ai/requirements.txt`) is a Python wrapper that requires the native **Tesseract OCR executable** (`tesseract.exe`) installed on Windows.

> **Stage 1 Status:** OCR extraction is not implemented in Stage 1, so Tesseract is not required to run the Stage 1 `/health` endpoint. Install it before beginning OCR stages.

## Installation Steps (Windows 10 / 11)

1. Download the official Windows installer (maintained by UB Mannheim):
   - https://github.com/UB-Mannheim/tesseract/wiki
2. Run the `.exe` installer and keep the default installation path:
   - `C:\Program Files\Tesseract-OCR\tesseract.exe`
3. During installation, ensure **English** (and any desired regional Indian language packs such as **Hindi**, **Marathi**, **Tamil**, **Telugu**, **Gujarati**) are selected under *Additional language data*.
4. Either:
   - Add `C:\Program Files\Tesseract-OCR` to the Windows `PATH` environment variable, **or**
   - Set `TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe` in `MatrimonialApp/.env`.

## Verification

Open a new PowerShell window and run:

```powershell
& "C:\Program Files\Tesseract-OCR\tesseract.exe" --version
```

Or if added to `PATH`:

```powershell
tesseract --version
```
