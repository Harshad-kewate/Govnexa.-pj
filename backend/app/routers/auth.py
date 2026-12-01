from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.audit import AuditLog
from app.schemas.auth import (
    Token,
    UserLogin,
    UserCreate,
    UserResponse,
    PasswordChangeRequest,
    ProfileUpdateRequest,
    ForgotPasswordRequest
)
from app.services.auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=Token)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user account")

    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    
    # Audit log
    audit = AuditLog(user_email=user.email, action="USER_LOGIN", entity_type="USER", entity_id=str(user.id))
    db.add(audit)
    db.commit()

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "full_name": user.full_name,
        "email": user.email
    }

@router.post("/token", response_model=Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "full_name": user.full_name,
        "email": user.email
    }

@router.post("/demo-login", response_model=Token)
def demo_login(role: str = "admin", db: Session = Depends(get_db)):
    """One-click demo login for Hackathon evaluators."""
    role_email_map = {
        "admin": "admin@govnexa.mp.gov.in",
        "officer": "officer.phe@govnexa.mp.gov.in",
        "analyst": "analyst.data@govnexa.mp.gov.in"
    }
    email = role_email_map.get(role.lower(), "admin@govnexa.mp.gov.in")
    user = db.query(User).filter(User.email == email).first()
    if not user:
        # Fallback to first user matching role or first user in db
        user = db.query(User).filter(User.role == role.lower()).first() or db.query(User).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="Demo user account not found")

    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "full_name": user.full_name,
        "email": user.email
    }

@router.post("/register", response_model=UserResponse)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=user_in.email,
        hashed_password=hash_password(user_in.password),
        full_name=user_in.full_name,
        role=user_in.role,
        department=user_in.department,
        is_active=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.patch("/me", response_model=UserResponse)
def update_profile(
    payload: ProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if payload.full_name and payload.full_name.strip():
        current_user.full_name = payload.full_name.strip()
    if payload.department is not None:
        current_user.department = payload.department.strip() or None
    db.commit()
    db.refresh(current_user)
    return current_user

@router.post("/change-password")
def change_password(
    payload: PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if len(payload.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")
    current_user.hashed_password = hash_password(payload.new_password)
    audit = AuditLog(
        user_email=current_user.email,
        action="CHANGE_PASSWORD",
        entity_type="USER",
        entity_id=str(current_user.id),
        details="User updated account password."
    )
    db.add(audit)
    db.commit()
    return {"status": "success", "message": "Password updated successfully."}

@router.post("/forgot-password")
def forgot_password_request(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """Records a password reset request in the audit log without exposing account existence."""
    user = db.query(User).filter(User.email == payload.email).first()
    if user:
        audit = AuditLog(
            user_email=payload.email,
            action="PASSWORD_RESET_REQUEST",
            entity_type="USER",
            entity_id=str(user.id),
            details="Password reset assistance requested via login screen."
        )
        db.add(audit)
        db.commit()
    return {
        "status": "accepted",
        "message": "If an official account matches this email, your departmental IT administrator has been notified to issue a secure reset link."
    }
