"""
nlp_service.py — Facial Feature Extraction using spaCy NLP
Parses transcribed text and extracts structured facial features
using rule-based matching and keyword dictionaries.

Example Input:  "The suspect is a male in his mid thirties with dark brown skin,
                 short black hair, narrow eyes, and a thick beard"

Example Output: FacialFeatures(gender="male", age_range="30-40",
                               skin_tone="dark brown", hair_style="short", ...)
"""

import spacy
import re
from loguru import logger
from typing import Optional
from app.models import FacialFeatures


# ─────────────────────────────────────────────
# Feature Keyword Dictionaries
# These map common English descriptions to standardized values
# ─────────────────────────────────────────────

GENDER_KEYWORDS = {
    "male": ["male", "man", "guy", "boy", "gentleman", "he", "his", "him"],
    "female": ["female", "woman", "lady", "girl", "she", "her"],
}

SKIN_TONE_KEYWORDS = {
    "fair / light": ["fair", "light", "pale", "white", "light-skinned", "very fair"],
    "medium / wheatish": ["wheatish", "medium", "olive", "tan", "golden", "dusky"],
    "dark brown": ["dark", "dark brown", "brown", "dark-skinned", "tanned"],
    "very dark": ["very dark", "black", "ebony", "dark complexion"],
}

FACE_SHAPE_KEYWORDS = {
    "oval": ["oval"],
    "round": ["round", "chubby", "fat face"],
    "square": ["square", "angular", "strong jaw"],
    "oblong / rectangular": ["oblong", "long", "rectangular", "elongated"],
    "diamond": ["diamond", "sharp cheekbones"],
    "heart": ["heart", "wide forehead"],
    "triangle": ["triangle", "wide jaw"],
}

HAIR_COLOR_KEYWORDS = {
    "black": ["black", "jet black"],
    "brown": ["brown", "dark brown"],
    "grey / white": ["grey", "gray", "white", "salt and pepper"],
    "bald": ["bald", "no hair", "shaved head"],
    "blonde": ["blonde", "golden hair"],
    "red": ["red", "auburn", "ginger"],
}

HAIR_STYLE_KEYWORDS = {
    "short cropped": ["short", "cropped", "buzz cut", "crew cut"],
    "medium length": ["medium", "medium length"],
    "long": ["long", "long hair"],
    "wavy": ["wavy"],
    "curly": ["curly"],
    "bald": ["bald", "shaved"],
    "spiky": ["spiky", "spiked"],
}

EYE_KEYWORDS = {
    "narrow / small": ["narrow", "small eyes", "squinting", "slit eyes"],
    "large / wide": ["large eyes", "wide eyes", "big eyes", "prominent eyes"],
    "almond shaped": ["almond", "almond-shaped"],
    "deep set": ["deep set", "sunken"],
    "close set": ["close set", "close together"],
}

EYE_COLOR_KEYWORDS = {
    "dark brown": ["dark brown", "very dark", "black eyes"],
    "brown": ["brown eyes", "light brown"],
    "hazel": ["hazel"],
    "green": ["green eyes"],
    "blue": ["blue eyes"],
    "grey": ["grey eyes", "gray eyes"],
}

NOSE_KEYWORDS = {
    "broad / flat": ["broad", "flat", "wide nose", "flat nose", "bulbous"],
    "sharp / pointed": ["sharp", "pointed", "thin nose", "aquiline"],
    "medium": ["medium", "average nose"],
    "hooked": ["hooked", "curved nose", "roman nose"],
}

BEARD_KEYWORDS = {
    "thick beard": ["thick beard", "heavy beard", "full beard", "bushy beard"],
    "light / stubble": ["stubble", "light beard", "5 o clock shadow", "short beard"],
    "clean shaved": ["clean shaved", "no beard", "shaved", "clean"],
    "goatee": ["goatee"],
    "none": ["no beard", "clean-shaven", "smooth face"],
}

AGE_PATTERNS = [
    (r'\b(\d{2})\s*(?:year|yr)s?\s*old\b', lambda m: f"{m.group(1)}-{int(m.group(1))+5}"),
    (r'\bin his\s+(early|mid|late)\s+(\d{2})s\b', lambda m: {
        "early": f"{m.group(2)}-{int(m.group(2))+4}",
        "mid": f"{int(m.group(2))+3}-{int(m.group(2))+7}",
        "late": f"{int(m.group(2))+6}-{int(m.group(2))+9}",
    }.get(m.group(1), m.group(2))),
    (r'\b(\d{2})\s*to\s*(\d{2})\b', lambda m: f"{m.group(1)}-{m.group(2)}"),
    (r'\baround\s+(\d{2})\b', lambda m: f"{int(m.group(1))-3}-{int(m.group(1))+3}"),
    (r'\bteenager\b', lambda m: "13-19"),
    (r'\byoung(?:\s+adult)?\b', lambda m: "18-28"),
    (r'\bmiddle[- ]aged\b', lambda m: "35-55"),
    (r'\belderly\b', lambda m: "60+"),
]


# ─────────────────────────────────────────────
# Main Extractor
# ─────────────────────────────────────────────

def _match_keywords(text: str, keyword_dict: dict) -> Optional[str]:
    """
    Search text for keywords and return the matched category.
    Returns None if no keyword matches.
    """
    text_lower = text.lower()
    for category, keywords in keyword_dict.items():
        for kw in keywords:
            if kw in text_lower:
                return category
    return None


def _extract_age(text: str) -> Optional[str]:
    """Extract age range using regex patterns."""
    text_lower = text.lower()
    for pattern, transform in AGE_PATTERNS:
        match = re.search(pattern, text_lower)
        if match:
            result = transform(match)
            if isinstance(result, str):
                return result
    return None


def _extract_scars(text: str) -> Optional[str]:
    """Extract scar/tattoo mentions."""
    text_lower = text.lower()
    scar_patterns = [
        r'scar\s+(?:on|near|across)\s+(?:the\s+)?(.+?)(?:\.|\,|$)',
        r'cut\s+(?:on|near)\s+(?:the\s+)?(.+?)(?:\.|\,|$)',
        r'mark\s+(?:on|near)\s+(?:the\s+)?(.+?)(?:\.|\,|$)',
    ]
    for pattern in scar_patterns:
        match = re.search(pattern, text_lower)
        if match:
            return f"Scar on {match.group(1).strip()}"
    if "scar" in text_lower:
        return "Scar present (location unspecified)"
    return None


def _extract_glasses(text: str) -> Optional[str]:
    """Check if glasses were mentioned."""
    text_lower = text.lower()
    if any(w in text_lower for w in ["glasses", "spectacles", "sunglasses"]):
        if "no glasses" in text_lower or "without glasses" in text_lower:
            return None
        if "sunglasses" in text_lower:
            return "wearing sunglasses"
        return "wearing glasses"
    return None


async def extract_facial_features(transcript: str) -> dict:
    """
    Main function: parse transcript text → structured FacialFeatures.

    Args:
        transcript: Raw text from speech-to-text

    Returns:
        dict with 'features' (FacialFeatures) and metadata
    """
    logger.info(f"Extracting features from: {transcript[:100]}...")

    text = transcript

    # Extract each feature
    gender = _match_keywords(text, GENDER_KEYWORDS)
    age_range = _extract_age(text)
    skin_tone = _match_keywords(text, SKIN_TONE_KEYWORDS)
    face_shape = _match_keywords(text, FACE_SHAPE_KEYWORDS)
    hair_color = _match_keywords(text, HAIR_COLOR_KEYWORDS)
    hair_style = _match_keywords(text, HAIR_STYLE_KEYWORDS)
    eye_color = _match_keywords(text, EYE_COLOR_KEYWORDS)
    eye_shape = _match_keywords(text, EYE_KEYWORDS)
    nose_shape = _match_keywords(text, NOSE_KEYWORDS)
    beard = _match_keywords(text, BEARD_KEYWORDS)
    scars = _extract_scars(text)
    glasses = _extract_glasses(text)

    # Build feature object
    features = FacialFeatures(
        gender=gender,
        age_range=age_range,
        skin_tone=skin_tone,
        face_shape=face_shape,
        hair_color=hair_color,
        hair_style=hair_style,
        eye_color=eye_color,
        eye_shape=eye_shape,
        nose_shape=nose_shape,
        beard=beard,
        scars=scars,
        glasses=glasses,
        raw_description=transcript
    )

    # Calculate confidence based on how many features were found
    feature_dict = features.dict(exclude={"raw_description"})
    found = sum(1 for v in feature_dict.values() if v is not None)
    total = len(feature_dict)
    confidence = round(found / total, 2)

    # List features that weren't mentioned
    missing = [k for k, v in feature_dict.items() if v is None]

    logger.info(f"Extracted {found}/{total} features. Confidence: {confidence}")

    return {
        "features": features,
        "extraction_confidence": confidence,
        "missing_features": missing
    }
