"""FastAPI router for the Drivora RAG-based AI Assistant."""

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

import rag
from auth import current, limit
from db import (
    add,
    ai_conversations,
    ai_messages,
    change,
    check,
    engine,
    get,
    one,
    rows,
    utc_now,
)

router = APIRouter(prefix="/api/ai", tags=["AI Assistant"])


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    conversation_id: int | None = None


@router.get("/suggestions")
def ai_suggestions(r: Request):
    with engine.connect() as c:
        current(c, r)
    status = rag.build_or_load_index()
    return {
        "suggestions": rag.SUGGESTED_QUESTIONS,
        "index": status,
    }


@router.post("/chat")
def ai_chat(r: Request, p: ChatRequest):
    with engine.begin() as c:
        u = current(c, r)
        limit("ai-chat:" + str(u["id"]), 20)
        conv_id = p.conversation_id
        stamp = utc_now()
        if conv_id:
            conv = one(
                c,
                ai_conversations,
                ai_conversations.c.id == conv_id,
                ai_conversations.c.user_id == u["id"],
            )
            check(conv, "Conversation not found", 404)
        else:
            title = p.message.strip()[:80] or "Drivora Assistant"
            conv_id = add(
                c,
                ai_conversations,
                user_id=u["id"],
                title=title,
                created_at=stamp,
                updated_at=stamp,
            )
        add(
            c,
            ai_messages,
            conversation_id=conv_id,
            user_id=u["id"],
            role="user",
            content=p.message.strip(),
            citations=[],
            source="user",
            created_at=stamp,
        )

    result = rag.answer_question(p.message)

    with engine.begin() as c:
        u = current(c, r)
        stamp2 = utc_now()
        msg_id = add(
            c,
            ai_messages,
            conversation_id=conv_id,
            user_id=u["id"],
            role="assistant",
            content=result["answer"],
            citations=result["citations"],
            source=result["source"],
            created_at=stamp2,
        )
        change(c, ai_conversations, conv_id, updated_at=stamp2)

    return {
        "conversation_id": conv_id,
        "message_id": msg_id,
        "answer": result["answer"],
        "citations": result["citations"],
        "source": result["source"],
        "in_scope": result["in_scope"],
        "created_at": stamp2.isoformat(),
    }


@router.get("/history")
def ai_history(r: Request, conversation_id: int | None = None):
    with engine.connect() as c:
        u = current(c, r)
        convs = sorted(
            rows(c, ai_conversations, ai_conversations.c.user_id == u["id"]),
            key=lambda x: x["updated_at"],
            reverse=True,
        )
        if conversation_id:
            conv = get(c, ai_conversations, conversation_id)
            check(conv["user_id"] == u["id"])
            msgs = sorted(
                rows(
                    c,
                    ai_messages,
                    ai_messages.c.conversation_id == conversation_id,
                    ai_messages.c.user_id == u["id"],
                ),
                key=lambda x: x["id"],
            )
            return {"conversations": convs, "messages": msgs, "conversation_id": conversation_id}
        all_msgs = sorted(
            rows(c, ai_messages, ai_messages.c.user_id == u["id"]),
            key=lambda x: x["id"],
        )
        return {"conversations": convs, "messages": all_msgs}


@router.delete("/history")
def ai_clear_history(r: Request, conversation_id: int | None = None):
    with engine.begin() as c:
        u = current(c, r)
        if conversation_id:
            conv = one(
                c,
                ai_conversations,
                ai_conversations.c.id == conversation_id,
                ai_conversations.c.user_id == u["id"],
            )
            check(conv, "Conversation not found", 404)
            c.execute(
                ai_messages.delete().where(
                    ai_messages.c.conversation_id == conversation_id,
                    ai_messages.c.user_id == u["id"],
                )
            )
            c.execute(
                ai_conversations.delete().where(
                    ai_conversations.c.id == conversation_id,
                    ai_conversations.c.user_id == u["id"],
                )
            )
        else:
            c.execute(ai_messages.delete().where(ai_messages.c.user_id == u["id"]))
            c.execute(ai_conversations.delete().where(ai_conversations.c.user_id == u["id"]))
    return {"ok": True}


@router.post("/rebuild-index")
def ai_rebuild_index(r: Request):
    with engine.connect() as c:
        u = current(c, r)
        check(u["role"] == "Owner")
    return rag.build_or_load_index(force_rebuild=True)
