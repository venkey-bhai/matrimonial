import re
from typing import Optional
from pydantic import BaseModel


class MatchProfileInput(BaseModel):
    id: str
    profileCode: str
    displayName: str
    gender: str
    age: int
    maritalStatus: str
    religion: str
    caste: Optional[str] = None
    motherTongue: str
    education: str
    occupation: str
    city: str
    state: str
    partnerPreferences: Optional[str] = None
    aboutMe: Optional[str] = None


class MatchRequest(BaseModel):
    target: MatchProfileInput
    candidates: list[MatchProfileInput]
    topK: int = 5


class MatchRecommendation(BaseModel):
    candidateId: str
    profileCode: str
    displayName: str
    gender: str
    age: int
    city: str
    state: str
    religion: str
    motherTongue: str
    education: str
    occupation: str
    compatibilityScore: int
    matchReasons: list[str]


class MatchResponse(BaseModel):
    targetProfileCode: str
    recommendations: list[MatchRecommendation]


_STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "good",
    "in", "is", "looking", "or", "partner", "person", "should", "the", "to",
    "who", "with", "well", "settled", "family", "values", "age", "years",
}


def _tokenize(text: Optional[str]) -> set[str]:
    if not text:
        return set()
    tokens = set(re.findall(r"[a-z0-9]+", text.lower()))
    return {t for t in tokens if len(t) > 1 and t not in _STOP_WORDS}


def compute_matches(request: MatchRequest) -> MatchResponse:
    target = request.target
    target_gender = target.gender.strip().lower()
    expected_gender = "female" if target_gender == "male" else "male"

    target_pref_tokens = _tokenize(target.partnerPreferences)
    scored: list[MatchRecommendation] = []

    for candidate in request.candidates:
        if candidate.id == target.id:
            continue
        if candidate.gender.strip().lower() != expected_gender:
            continue

        score = 0
        reasons: list[str] = []

        # 1. Age compatibility (0-20 pts)
        age_diff = (candidate.age - target.age) if target_gender == "female" else (target.age - candidate.age)
        if 0 <= age_diff <= 5:
            score += 20
            reasons.append(f"Ideal age match ({candidate.age} yrs)")
        elif -2 <= age_diff <= 8:
            score += 13
            reasons.append(f"Compatible age ({candidate.age} yrs)")
        else:
            score += 5

        # 2. Religion & Mother Tongue (0-25 pts)
        if candidate.religion.strip().lower() == target.religion.strip().lower():
            score += 15
            reasons.append(f"Same religion ({candidate.religion})")

        if candidate.motherTongue.strip().lower() == target.motherTongue.strip().lower():
            score += 10
            reasons.append(f"Same mother tongue ({candidate.motherTongue})")

        # 3. Location proximity (0-15 pts)
        if candidate.city.strip().lower() == target.city.strip().lower():
            score += 15
            reasons.append(f"Same city ({candidate.city})")
        elif candidate.state.strip().lower() == target.state.strip().lower():
            score += 10
            reasons.append(f"Same state ({candidate.state})")

        # 4. Marital status & Education/Occupation synergy (0-15 pts)
        if candidate.maritalStatus == target.maritalStatus:
            score += 8
        edu_tokens = _tokenize(candidate.education) | _tokenize(candidate.occupation)
        target_edu_tokens = _tokenize(target.education) | _tokenize(target.occupation)
        if edu_tokens & target_edu_tokens:
            score += 7
            reasons.append("Similar educational/career background")

        # 5. Partner Expectations text alignment (0-25 pts)
        candidate_profile_tokens = (
            _tokenize(candidate.education)
            | _tokenize(candidate.occupation)
            | _tokenize(candidate.city)
            | _tokenize(candidate.state)
            | _tokenize(candidate.religion)
            | _tokenize(candidate.caste)
            | _tokenize(candidate.motherTongue)
            | _tokenize(candidate.aboutMe)
        )

        if target_pref_tokens:
            overlap = sorted(target_pref_tokens & candidate_profile_tokens)
            if overlap:
                pts = min(25, 10 + len(overlap) * 5)
                score += pts
                reasons.append(f"Matches expectations: {', '.join(overlap[:4])}")
        else:
            score += 10

        final_score = max(1, min(100, score))
        if not reasons:
            reasons.append("General profile compatibility")

        scored.append(
            MatchRecommendation(
                candidateId=candidate.id,
                profileCode=candidate.profileCode,
                displayName=candidate.displayName,
                gender=candidate.gender,
                age=candidate.age,
                city=candidate.city,
                state=candidate.state,
                religion=candidate.religion,
                motherTongue=candidate.motherTongue,
                education=candidate.education,
                occupation=candidate.occupation,
                compatibilityScore=final_score,
                matchReasons=reasons,
            )
        )

    scored.sort(key=lambda r: r.compatibilityScore, reverse=True)
    limit = max(1, min(request.topK, 20))
    return MatchResponse(
        targetProfileCode=target.profileCode,
        recommendations=scored[:limit],
    )
