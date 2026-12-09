import io

import fitz
from docx import Document
from fastapi.testclient import TestClient
from app.services import document_extractor
from main import app

client = TestClient(app)


def test_extract_biodata_from_docx() -> None:
    doc = Document()
    doc.add_paragraph("Full Name: Karthik Subramanian")
    doc.add_paragraph("Gender: Male")
    doc.add_paragraph("Date of Birth: 14-08-1996")
    doc.add_paragraph("Marital Status: Never Married")
    doc.add_paragraph("Height: 175 cm")
    doc.add_paragraph("Religion: Hindu")
    doc.add_paragraph("Mother Tongue: Tamil")
    doc.add_paragraph("Education: M.Tech Computer Science")
    doc.add_paragraph("Occupation: Senior Software Engineer")
    doc.add_paragraph("City: Chennai")
    doc.add_paragraph("State: Tamil Nadu")
    doc.add_paragraph("Father Name: Subramanian R")
    doc.add_paragraph("Mother Name: Lakshmi S")
    doc.add_paragraph("Number of Brothers: 1")
    doc.add_paragraph("Number of Sisters: 0")
    doc.add_paragraph("Partner Expectations: Looking for an educated IT professional from Chennai or Bengaluru.")

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)

    response = client.post(
        "/api/v1/extract-biodata",
        files={
            "file": (
                "biodata.docx",
                buf.getvalue(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["fullName"] == "Karthik Subramanian"
    assert data["gender"] == "Male"
    assert data["dateOfBirth"] == "1996-08-14"
    assert data["maritalStatus"] == "NeverMarried"
    assert data["heightCm"] == 175
    assert data["religion"] == "Hindu"
    assert data["motherTongue"] == "Tamil"
    assert data["fatherName"] == "Subramanian R"
    assert data["brothersCount"] == 1
    assert "Bengaluru" in data["partnerPreferences"]


def test_extract_biodata_from_pdf() -> None:
    pdf = fitz.open()
    page = pdf.new_page()
    page.insert_text(
        (50, 50),
        "Full Name: Priya Sharma\nGender: Female\nReligion: Hindu\nCity: Pune\nState: Maharashtra",
    )
    pdf_bytes = pdf.tobytes()
    pdf.close()

    response = client.post(
        "/api/v1/extract-biodata",
        files={"file": ("biodata.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["fullName"] == "Priya Sharma"
    assert data["gender"] == "Female"
    assert data["city"] == "Pune"


def test_matchmaking_ranks_compatible_opposite_gender() -> None:
    payload = {
        "target": {
            "id": "1",
            "profileCode": "MAT-1001",
            "displayName": "A.K.",
            "gender": "Male",
            "age": 29,
            "maritalStatus": "NeverMarried",
            "religion": "Hindu",
            "motherTongue": "Tamil",
            "education": "MCA",
            "occupation": "Software Engineer",
            "city": "Chennai",
            "state": "Tamil Nadu",
            "partnerPreferences": "Looking for IT engineer in Chennai",
        },
        "candidates": [
            {
                "id": "2",
                "profileCode": "MAT-1002",
                "displayName": "R.D.",
                "gender": "Female",
                "age": 27,
                "maritalStatus": "NeverMarried",
                "religion": "Hindu",
                "motherTongue": "Tamil",
                "education": "BCA",
                "occupation": "IT Engineer",
                "city": "Chennai",
                "state": "Tamil Nadu",
            },
            {
                "id": "3",
                "profileCode": "MAT-1003",
                "displayName": "S.M.",
                "gender": "Male",
                "age": 28,
                "maritalStatus": "NeverMarried",
                "religion": "Hindu",
                "motherTongue": "Tamil",
                "education": "MCA",
                "occupation": "IT",
                "city": "Chennai",
                "state": "Tamil Nadu",
            },
        ],
        "topK": 5,
    }

    response = client.post("/api/v1/match", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert len(data["recommendations"]) == 1
    rec = data["recommendations"][0]
    assert rec["profileCode"] == "MAT-1002"
    assert rec["compatibilityScore"] >= 80
    assert len(rec["matchReasons"]) >= 3


def test_extract_biodata_tamil_docx_offline() -> None:
    doc = Document()
    doc.add_paragraph("பெயர்: ஜெ. வெங்கடேஷ்")
    doc.add_paragraph("பாலினம்: ஆண்")
    doc.add_paragraph("பிறந்த தேதி: 15-05-1986")
    doc.add_paragraph("திருமண நிலை: திருமணமாகாதவர்")
    doc.add_paragraph("உயரம்: 172 செ.மீ")
    doc.add_paragraph("மதம்: இந்து")
    doc.add_paragraph("சாதி: வெள்ளாளர்")
    doc.add_paragraph("நட்சத்திரம்: ரோகிணி")
    doc.add_paragraph("தாய்மொழி: தமிழ்")
    doc.add_paragraph("கல்வி: BCA")
    doc.add_paragraph("தொழில்: IT Professional")
    doc.add_paragraph("ஊர்: நாமக்கல்")
    doc.add_paragraph("மாநிலம்: தமிழ்நாடு")
    doc.add_paragraph("தந்தை பெயர்: ஜெகநாதன்")
    doc.add_paragraph("தாய் பெயர்: மகேஸ்வரி")
    doc.add_paragraph("சகோதரர்கள்: 1")
    doc.add_paragraph("எதிர்பார்ப்புகள்: நல்ல குடும்பம்")

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)

    response = client.post(
        "/api/v1/extract-biodata",
        files={
            "file": (
                "tamil-biodata.docx",
                buf.getvalue(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["fullName"] == "ஜெ. வெங்கடேஷ்"
    assert data["gender"] == "Male"
    assert data["dateOfBirth"] == "1986-05-15"
    assert data["maritalStatus"] == "NeverMarried"
    assert data["heightCm"] == 172
    assert data["religion"] == "Hindu"
    assert data["caste"] == "வெள்ளாளர்"
    assert data["starNakshatra"] == "ரோகிணி"
    assert data["motherTongue"] == "Tamil"
    assert data["education"] == "BCA"
    assert data["occupation"] == "IT Professional"
    assert data["city"] == "நாமக்கல்"
    assert data["fatherName"] == "ஜெகநாதன்"
    assert data["brothersCount"] == 1
    assert data["partnerPreferences"] == "நல்ல குடும்பம்"
    assert data["warnings"] == []


def test_ocr_uses_tam_plus_eng(monkeypatch) -> None:
    from PIL import Image

    calls: dict = {}

    def fake_image_to_string(img, lang="eng", config=""):
        calls["lang"] = lang
        calls["config"] = config
        return "பெயர்: கார்த்திக்\nபாலினம்: ஆண்\nசாதி: வன்னியர்"

    monkeypatch.setattr(document_extractor, "_resolve_tesseract_path", lambda: r"C:\Program Files\Tesseract-OCR\tesseract.exe")
    monkeypatch.setattr(document_extractor.pytesseract, "image_to_string", fake_image_to_string)

    img_buf = io.BytesIO()
    Image.new("RGB", (200, 60), color="white").save(img_buf, format="PNG")

    response = client.post(
        "/api/v1/extract-biodata",
        files={"file": ("tamil-scan.png", img_buf.getvalue(), "image/png")},
    )
    assert response.status_code == 200
    data = response.json()
    assert calls["lang"] == "tam+eng"
    assert "tessdata" in calls["config"]
    assert data["fullName"] == "கார்த்திக்"
    assert data["gender"] == "Male"
    assert data["caste"] == "வன்னியர்"
