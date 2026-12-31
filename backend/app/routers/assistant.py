from typing import List
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User, ChatHistory
from app.schemas.schemas import ChatRequest, ChatMessageResponse
from app.auth import get_current_user
from app.services.ai_assistant import generate_assistant_reply

router = APIRouter(prefix="/assistant", tags=["AI Study Assistant"])


@router.get("/history", response_model=List[ChatMessageResponse])
def get_chat_history(
    session_id: str = Query(default="default"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(ChatHistory)
        .filter(ChatHistory.user_id == current_user.id, ChatHistory.session_id == session_id)
        .order_by(ChatHistory.created_at.asc(), ChatHistory.id.asc())
        .all()
    )


@router.post("/chat", response_model=ChatMessageResponse)
async def send_chat_message(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_msg = ChatHistory(
        user_id=current_user.id,
        session_id=payload.session_id,
        role="user",
        content=payload.message.strip(),
        source="user",
    )
    db.add(user_msg)
    db.commit()

    reply_text, source = await generate_assistant_reply(
        message=payload.message.strip(),
        user=current_user,
        db=db,
        notes_context=payload.notes_context,
    )

    assistant_msg = ChatHistory(
        user_id=current_user.id,
        session_id=payload.session_id,
        role="assistant",
        content=reply_text,
        source=source,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)
    return assistant_msg


@router.delete("/history", status_code=status.HTTP_204_NO_CONTENT)
def clear_chat_history(
    session_id: str = Query(default="default"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(ChatHistory).filter(
        ChatHistory.user_id == current_user.id,
        ChatHistory.session_id == session_id,
    ).delete(synchronize_session=False)
    db.commit()

