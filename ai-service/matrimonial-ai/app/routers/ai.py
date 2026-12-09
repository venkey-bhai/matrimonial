import logging
from fastapi import APIRouter, File, UploadFile
from app.services.document_extractor import (
    ExtractedBiodata,
    extract_biodata_document,
)
from app.services.matchmaking import MatchRequest, MatchResponse, compute_matches

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1", tags=["AI"])


@router.post("/extract-biodata", response_model=ExtractedBiodata)
async def extract_biodata(file: UploadFile = File(...)) -> ExtractedBiodata:
    """Extract structured matrimonial biodata fields from a PDF, DOCX, or image file."""
    content = await file.read()
    filename = file.filename or "biodata.pdf"
    logger.info("Extracting biodata from %s (%d bytes)", filename, len(content))

    return extract_biodata_document(filename, content)


@router.post("/match", response_model=MatchResponse)
async def match_profiles(request: MatchRequest) -> MatchResponse:
    """Rank compatible opposite-gender profiles for a target candidate."""
    logger.info(
        "Computing AI matches for %s against %d candidates",
        request.target.profileCode,
        len(request.candidates),
    )
    return compute_matches(request)
