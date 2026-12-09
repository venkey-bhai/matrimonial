import io
import logging
import os
import re
import shutil
import zipfile
from datetime import datetime
from pathlib import Path
from typing import Optional

import cv2
import fitz  # PyMuPDF
import numpy as np
import pytesseract
from docx import Document
from PIL import Image
from pydantic import BaseModel

from app.config.settings import get_settings

logger = logging.getLogger(__name__)

_IMAGE_MIME_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

_TAMIL_MONTHS = {
    "ஜனவரி": 1,
    "பிப்ரவரி": 2,
    "மார்ச்": 3,
    "ஏப்ரல்": 4,
    "மே": 5,
    "ஜூன்": 6,
    "ஜுன்": 6,
    "ஜூலை": 7,
    "ஜுலை": 7,
    "ஆகஸ்ட்": 8,
    "செப்டம்பர்": 9,
    "அக்டோபர்": 10,
    "நவம்பர்": 11,
    "டிசம்பர்": 12,
}

_TAMIL_COUNT_WORDS = {
    "இல்லை": 0,
    "ஏதுமில்லை": 0,
    "ஒன்று": 1,
    "ஒருவர்": 1,
    "இரண்டு": 2,
    "இருவர்": 2,
    "மூன்று": 3,
    "நான்கு": 4,
    "ஐந்து": 5,
}


class ExtractedBiodata(BaseModel):
    fullName: Optional[str] = None
    gender: Optional[str] = None
    dateOfBirth: Optional[str] = None
    maritalStatus: Optional[str] = None
    heightCm: Optional[int] = None
    complexion: Optional[str] = None
    religion: Optional[str] = None
    caste: Optional[str] = None
    subCaste: Optional[str] = None
    gothram: Optional[str] = None
    starNakshatra: Optional[str] = None
    motherTongue: Optional[str] = None
    education: Optional[str] = None
    occupation: Optional[str] = None
    annualIncome: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    contactPhone: Optional[str] = None
    aboutMe: Optional[str] = None
    fatherName: Optional[str] = None
    fatherOccupation: Optional[str] = None
    motherName: Optional[str] = None
    motherOccupation: Optional[str] = None
    familyType: Optional[str] = None
    familyValues: Optional[str] = None
    nativePlace: Optional[str] = None
    brothersCount: Optional[int] = None
    marriedBrothersCount: Optional[int] = None
    sistersCount: Optional[int] = None
    marriedSistersCount: Optional[int] = None
    siblingsDetails: Optional[str] = None
    partnerPreferences: Optional[str] = None
    rawText: str = ""
    warnings: list[str] = []


def _resolve_tesseract_path() -> Optional[str]:
    settings = get_settings()
    candidates = [
        settings.tesseract_cmd,
        shutil.which("tesseract"),
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Programs\Tesseract-OCR\tesseract.exe"),
    ]
    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return str(Path(candidate))
    return None


def _resolve_ocr_languages(tesseract_path: str) -> tuple[str, Optional[Path], list[str]]:
    """Prefer Tamil+English ('tam+eng') when tam.traineddata is installed."""
    warnings: list[str] = []
    app_tessdata = Path(__file__).resolve().parents[2] / "tessdata"
    tessdata_dirs: list[Path] = [app_tessdata]

    env_tessdata = os.getenv("TESSDATA_PREFIX")
    if env_tessdata:
        tessdata_dirs.append(Path(env_tessdata))
    tessdata_dirs.append(Path(tesseract_path).parent / "tessdata")

    for directory in tessdata_dirs:
        has_tam = (directory / "tam.traineddata").is_file()
        has_eng = (directory / "eng.traineddata").is_file()
        if has_tam and has_eng:
            custom_dir = directory if directory == app_tessdata else None
            return "tam+eng", custom_dir, warnings
        if has_tam:
            custom_dir = directory if directory == app_tessdata else None
            return "tam", custom_dir, warnings

    warnings.append(
        "Tamil Tesseract pack (tam.traineddata) was not found; OCR used English ('eng') only."
    )
    return "eng", None, warnings


def _ocr_image_bytes(data: bytes) -> tuple[str, list[str]]:
    tesseract_path = _resolve_tesseract_path()
    if not tesseract_path:
        return "", [
            "Tesseract OCR executable is not installed on Windows. "
            "Install Tesseract OCR for scanned images/PDFs; text-based PDF and DOCX files work without it."
        ]

    pytesseract.pytesseract.tesseract_cmd = tesseract_path
    ocr_lang, tessdata_dir, warnings = _resolve_ocr_languages(tesseract_path)
    config = f'--tessdata-dir "{tessdata_dir}"' if tessdata_dir else ""

    arr = np.frombuffer(data, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        try:
            pil_img = Image.open(io.BytesIO(data)).convert("RGB")
        except Exception:
            warnings.append("Unable to decode the uploaded image file.")
            return "", warnings
        text = pytesseract.image_to_string(pil_img, lang=ocr_lang, config=config)
        return text.strip(), warnings

    # Upscale lower-resolution biodata images so Tamil vowel modifiers stay crisp
    height, width = img.shape[:2]
    if width < 1400:
        scale = min(2.0, 1600.0 / max(width, 1))
        img = cv2.resize(
            img,
            (int(width * scale), int(height * scale)),
            interpolation=cv2.INTER_CUBIC,
        )

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    gray = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
    text = pytesseract.image_to_string(gray, lang=ocr_lang, config=config)
    return text.strip(), warnings


def _extract_docx_images_raw(content: bytes) -> list[bytes]:
    images: list[bytes] = []
    with zipfile.ZipFile(io.BytesIO(content)) as archive:
        for name in sorted(archive.namelist()):
            if not name.startswith("word/media/"):
                continue
            ext = os.path.splitext(name.lower())[1]
            if ext in _IMAGE_MIME_EXTENSIONS:
                images.append(archive.read(name))
            if len(images) >= 4:
                break
    return images


def extract_text_from_file(filename: str, content: bytes) -> tuple[str, list[str]]:
    ext = os.path.splitext(filename.lower())[1]
    warnings: list[str] = []

    if ext == ".pdf":
        text_parts: list[str] = []
        with fitz.open(stream=content, filetype="pdf") as doc:
            for page in doc:
                text_parts.append(page.get_text("text"))
        combined = "\n".join(text_parts).strip()
        if combined:
            return combined, warnings

        # Scanned PDF fallback via OCR (tam+eng)
        tesseract_path = _resolve_tesseract_path()
        if not tesseract_path:
            warnings.append(
                "This PDF appears to be scanned (no selectable text), and Tesseract OCR is not installed."
            )
            return "", warnings

        ocr_parts: list[str] = []
        with fitz.open(stream=content, filetype="pdf") as doc:
            for page in doc[:5]:
                pix = page.get_pixmap(dpi=250)
                page_text, page_warn = _ocr_image_bytes(pix.tobytes("png"))
                ocr_parts.append(page_text)
                for w in page_warn:
                    if w not in warnings:
                        warnings.append(w)
        return "\n".join(ocr_parts).strip(), warnings

    if ext == ".docx":
        doc = Document(io.BytesIO(content))
        lines: list[str] = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                cells = [c.text.strip() for c in row.cells if c.text.strip()]
                if cells:
                    lines.append(" : ".join(cells))
        combined = "\n".join(lines).strip()
        if combined:
            return combined, warnings

        # Fallback for DOCX wrapping scanned Tamil/English biodata images
        ocr_parts = []
        for img_bytes in _extract_docx_images_raw(content):
            page_text, page_warn = _ocr_image_bytes(img_bytes)
            if page_text:
                ocr_parts.append(page_text)
            for w in page_warn:
                if w not in warnings:
                    warnings.append(w)
        return "\n".join(ocr_parts).strip(), warnings

    if ext in _IMAGE_MIME_EXTENSIONS:
        return _ocr_image_bytes(content)

    warnings.append(f"Unsupported file extension '{ext}'. Use PDF, DOCX, JPG, PNG, or WEBP.")
    return "", warnings


def _find_field(text: str, labels: list[str]) -> Optional[str]:
    joined = "|".join(re.escape(lbl) for lbl in labels)
    pattern = (
        rf"(?im)^\s*(?:\d+[\.\)]\s*|[•●▪\-*]\s*)?"
        rf"(?:{joined})(?:\s*(?:\([^)\n]{{1,40}}\)|/\s*[^:\n\-–=]{{1,40}}))?"
        rf"\s*[:：=\-–]+\s*(.+?)\s*$"
    )
    match = re.search(pattern, text)
    if match:
        val = match.group(1).strip()
        return val if val else None
    return None


def _parse_dob(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    cleaned = raw.strip()
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%d.%m.%Y", "%Y/%m/%d", "%d %b %Y", "%d %B %Y"):
        try:
            return datetime.strptime(cleaned, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue

    match = re.search(r"(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})", cleaned)
    if match:
        day, month, year = int(match.group(1)), int(match.group(2)), int(match.group(3))
        if 1 <= day <= 31 and 1 <= month <= 12 and 1940 <= year <= 2010:
            return f"{year:04d}-{month:02d}-{day:02d}"

    for tamil_month, month_num in _TAMIL_MONTHS.items():
        tm = re.search(rf"(\d{{1,2}})\s*{re.escape(tamil_month)}\s*,?\s*(\d{{4}})", cleaned)
        if tm:
            day, year = int(tm.group(1)), int(tm.group(2))
            if 1 <= day <= 31 and 1940 <= year <= 2010:
                return f"{year:04d}-{month_num:02d}-{day:02d}"

    return None


def _parse_height_cm(raw: Optional[str]) -> Optional[int]:
    if not raw:
        return None
    cm_match = re.search(r"(\d{3})\s*(?:cm|செ\.?மீ|செமீ)", raw, re.IGNORECASE)
    if cm_match:
        val = int(cm_match.group(1))
        return val if 100 <= val <= 250 else None
    ft_match = re.search(
        r"(\d)\s*(?:ft|feet|'|அடி)\s*(\d{1,2})?",
        raw,
        re.IGNORECASE,
    )
    if ft_match:
        feet = int(ft_match.group(1))
        inches = int(ft_match.group(2) or 0)
        cm = round((feet * 12 + inches) * 2.54)
        return cm if 100 <= cm <= 250 else None
    return None


def _parse_int(raw: Optional[str]) -> Optional[int]:
    if not raw:
        return None
    m = re.search(r"\d+", raw)
    if m:
        return int(m.group(0))
    lower = raw.strip().lower()
    if any(tok in lower for tok in ("none", "nil", "no")):
        return 0
    for word, count in _TAMIL_COUNT_WORDS.items():
        if word in raw:
            return count
    return None


def _normalize_gender(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    lower = raw.strip().lower()
    if any(tok in lower for tok in ("female", "bride", "girl", "woman", "பெண்", "மணமகள்")):
        return "Female"
    if any(tok in lower for tok in ("male", "groom", "boy", "man", "ஆண்", "மணமகன்")):
        return "Male"
    return None


def _normalize_marital_status(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    lower = raw.strip().lower()
    if any(tok in lower for tok in ("never", "unmarried", "single", "திருமணமாகாத", "முதல் மணம்")):
        return "NeverMarried"
    if "await" in lower:
        return "AwaitingDivorce"
    if any(tok in lower for tok in ("divorc", "விவாகரத்து", "மறுமணம்")):
        return "Divorced"
    if any(tok in lower for tok in ("widow", "கைம்பெண்", "மனைவி இழந்த", "கணவரை இழந்த")):
        return "Widowed"
    return None


def _normalize_religion(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    trimmed = raw.strip()
    if "இந்து" in trimmed:
        return "Hindu"
    if "கிறிஸ்த" in trimmed or "கிறித்த" in trimmed:
        return "Christian"
    if "முஸ்லிம்" in trimmed or "இஸ்லாம்" in trimmed:
        return "Muslim"
    if "சமண" in trimmed:
        return "Jain"
    if "சீக்கிய" in trimmed:
        return "Sikh"
    return trimmed


def _normalize_mother_tongue(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    trimmed = raw.strip()
    if "தமிழ்" in trimmed:
        return "Tamil"
    if "தெலுங்கு" in trimmed:
        return "Telugu"
    if "மலையாளம்" in trimmed:
        return "Malayalam"
    if "கன்னடம்" in trimmed:
        return "Kannada"
    if "இந்தி" in trimmed or "ஹிந்தி" in trimmed:
        return "Hindi"
    return trimmed


def _normalize_family_type(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    lower = raw.strip().lower()
    if "joint" in lower or "கூட்டு" in raw:
        return "Joint"
    if "nuclear" in lower or "தனி" in raw:
        return "Nuclear"
    return None


def _normalize_family_values(raw: Optional[str]) -> Optional[str]:
    if not raw:
        return None
    lower = raw.strip().lower()
    if "tradition" in lower or "பாரம்பரிய" in raw:
        return "Traditional"
    if "liberal" in lower:
        return "Liberal"
    if "moderate" in lower or "நடுத்தர" in raw or "சாதாரண" in raw:
        return "Moderate"
    return None


def parse_biodata(text: str, warnings: list[str]) -> ExtractedBiodata:
    if not text:
        return ExtractedBiodata(rawText="", warnings=warnings)

    raw_gender = _find_field(text, ["Gender", "Sex", "பாலினம்", "பால்"])
    gender = _normalize_gender(raw_gender)
    if not gender:
        if _find_field(text, ["மணமகள் பெயர்", "Bride Name"]):
            gender = "Female"
        elif _find_field(text, ["மணமகன் பெயர்", "Groom Name", "வரன் பெயர்"]):
            gender = "Male"

    raw_marital = _find_field(text, ["Marital Status", "Status", "திருமண நிலை"])
    marital = _normalize_marital_status(raw_marital)

    expectations = _find_field(
        text,
        [
            "Partner Expectations",
            "Partner Preferences",
            "Expectations",
            "Expected Partner",
            "Partner Requirement",
            "Requirements",
            "எதிர்பார்ப்புகள்",
            "எதிர்பார்ப்பு",
            "மணமகன் எதிர்பார்ப்பு",
            "மணமகள் எதிர்பார்ப்பு",
            "துணை எதிர்பார்ப்பு",
            "வாழ்க்கைத் துணை எதிர்பார்ப்பு",
        ],
    )
    if not expectations:
        exp_block = re.search(
            r"(?is)(?:Partner\s*(?:Expectations|Preferences|Requirements)|Expectations|எதிர்பார்ப்பு(?:கள்)?)\s*[:：=\-–]?\s*\n?(.{5,1500})",
            text,
        )
        if exp_block:
            expectations = exp_block.group(1).strip()

    phone_raw = _find_field(
        text,
        [
            "Phone",
            "Mobile",
            "Contact",
            "Contact Number",
            "Contact Phone",
            "Phone Number",
            "Mobile Number",
            "தொலைபேசி",
            "கைபேசி",
            "அலைபேசி",
            "தொடர்பு எண்",
            "போன்",
            "மொபைல்",
        ],
    )
    if not phone_raw:
        pm = re.search(r"(?:\+91[\s\-]?)?[6-9]\d{9}", text)
        if pm:
            phone_raw = pm.group(0)

    return ExtractedBiodata(
        fullName=_find_field(
            text,
            [
                "Full Name",
                "Name",
                "Candidate Name",
                "Bride Name",
                "Groom Name",
                "முழு பெயர்",
                "முழுப் பெயர்",
                "மணமகன் பெயர்",
                "மணமகள் பெயர்",
                "வரன் பெயர்",
                "பெயர்",
            ],
        ),
        gender=gender,
        dateOfBirth=_parse_dob(
            _find_field(
                text,
                ["Date of Birth", "DOB", "Birth Date", "D.O.B", "பிறந்த தேதி", "பிறந்த நாள்"],
            )
        ),
        maritalStatus=marital,
        heightCm=_parse_height_cm(_find_field(text, ["Height", "உயரம்"])),
        complexion=_find_field(text, ["Complexion", "Skin Tone", "Color", "நிறம்", "தோற்றம்"]),
        religion=_normalize_religion(_find_field(text, ["Religion", "மதம்"])),
        caste=_find_field(text, ["Caste", "Community", "சாதி", "இனம்", "சமூகம்"]),
        subCaste=_find_field(text, ["Sub Caste", "Sub-Caste", "Subcaste", "உட்சாதி", "உட்பிரிவு", "பிரிவு"]),
        gothram=_find_field(text, ["Gothram", "Gotra", "கோத்திரம்"]),
        starNakshatra=_find_field(
            text,
            [
                "Star",
                "Nakshatra",
                "Star / Nakshatra",
                "Rashi / Star",
                "Birth Star",
                "ஜென்ம நட்சத்திரம்",
                "நட்சத்திரம்",
            ],
        ),
        motherTongue=_normalize_mother_tongue(
            _find_field(text, ["Mother Tongue", "Language", "தாய்மொழி", "மொழி"])
        ),
        education=_find_field(
            text,
            [
                "Education",
                "Qualification",
                "Highest Education",
                "Educational Qualification",
                "கல்வித் தகுதி",
                "கல்வி தகுதி",
                "கல்வி",
                "படிப்பு",
            ],
        ),
        occupation=_find_field(
            text,
            ["Occupation", "Profession", "Job", "Work", "Employment", "தொழில்", "வேலை", "பணி"],
        ),
        annualIncome=_find_field(
            text,
            [
                "Annual Income",
                "Income",
                "Salary",
                "Package",
                "Monthly Income",
                "ஆண்டு வருமானம்",
                "மாத வருமானம்",
                "வருமானம்",
                "சம்பளம்",
            ],
        ),
        city=_find_field(
            text,
            ["City", "Current City", "Location", "Residence", "நகரம்", "ஊர்", "வசிப்பிடம்", "இருப்பிடம்"],
        ),
        state=_find_field(text, ["State", "மாநிலம்"]),
        contactPhone=phone_raw,
        aboutMe=_find_field(
            text,
            ["About", "About Me", "About Candidate", "Bio", "சுய விவரம்", "குறிப்பு"],
        ),
        fatherName=_find_field(
            text,
            [
                "Father Name",
                "Father's Name",
                "Father",
                "தந்தையார் பெயர்",
                "தந்தை பெயர்",
                "அப்பா பெயர்",
            ],
        ),
        fatherOccupation=_find_field(
            text,
            [
                "Father Occupation",
                "Father's Occupation",
                "தந்தையார் தொழில்",
                "தந்தை தொழில்",
                "அப்பா தொழில்",
            ],
        ),
        motherName=_find_field(
            text,
            [
                "Mother Name",
                "Mother's Name",
                "Mother",
                "தாயார் பெயர்",
                "தாய் பெயர்",
                "அம்மா பெயர்",
            ],
        ),
        motherOccupation=_find_field(
            text,
            [
                "Mother Occupation",
                "Mother's Occupation",
                "தாயார் தொழில்",
                "தாய் தொழில்",
                "அம்மா தொழில்",
            ],
        ),
        familyType=_normalize_family_type(
            _find_field(text, ["Family Type", "குடும்ப வகை", "குடும்ப அமைப்பு"])
        ),
        familyValues=_normalize_family_values(
            _find_field(text, ["Family Values", "குடும்ப பண்பாடு", "குடும்ப நிலை"])
        ),
        nativePlace=_find_field(
            text,
            [
                "Native Place",
                "Hometown",
                "Ancestral Place",
                "Native",
                "சொந்த ஊர்",
                "பூர்வீக ஊர்",
                "பூர்வீகம்",
            ],
        ),
        brothersCount=_parse_int(
            _find_field(text, ["Brothers", "No. of Brothers", "Number of Brothers", "சகோதரர்கள்", "சகோதரர்"])
        ),
        marriedBrothersCount=_parse_int(
            _find_field(text, ["Married Brothers", "திருமணமான சகோதரர்கள்", "திருமணமான சகோதரர்"])
        ),
        sistersCount=_parse_int(
            _find_field(text, ["Sisters", "No. of Sisters", "Number of Sisters", "சகோதரிகள்", "சகோதரி"])
        ),
        marriedSistersCount=_parse_int(
            _find_field(text, ["Married Sisters", "திருமணமான சகோதரிகள்", "திருமணமான சகோதரி"])
        ),
        siblingsDetails=_find_field(text, ["Siblings", "Siblings Details", "உடன்பிறப்புகள்", "சகோதர விவரம்"]),
        partnerPreferences=expectations,
        rawText=text[:4000],
        warnings=warnings,
    )


def extract_biodata_document(filename: str, content: bytes) -> ExtractedBiodata:
    """100% offline/local biodata extractor using PyMuPDF, python-docx, Tesseract (tam+eng), and Tamil/English label rules."""
    text, warnings = extract_text_from_file(filename, content)
    return parse_biodata(text, warnings)
