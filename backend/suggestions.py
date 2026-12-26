import json

from pydantic import BaseModel

from advice import available, generate
from db import courses, rows


class Draft(BaseModel):
    reply: str
    next_steps: list[str]


def draft(c, p):
    catalog = [
        {k: x[k] for k in ("name", "price", "minutes", "kind", "credits")} for x in rows(c, courses)
    ]
    if available():
        try:
            return dict(
                source="Gemini · review before sharing",
                **generate(
                    "Draft a brief reply for a driving school enquiry using only this catalogue. Do not promise a time or passing result. Include a follow-up question. Use "
                    + ("Hindi" if p.get("hindi") else "English")
                    + "."
                    + json.dumps([catalog, p["course"], bool(p.get("trial"))], default=str),
                    Draft,
                ),
            )
        except Exception:
            pass
    x = next(x for x in catalog if x["name"] == p["course"])
    return {
        "source": "Local course template",
        "reply": f"{x['name']} · INR {x['price']:,.2f} · {x['credits']['Practical']} × {x['minutes']} min. What time would you prefer for a call?",
        "next_steps": [
            "Confirm trial availability" if p.get("trial") else "Confirm vehicle preference"
        ],
    }
