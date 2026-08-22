from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)


class SetupStatus(BaseModel):
    is_completed: bool


class SetupInitRequest(BaseModel):
    username: str = Field(min_length=3, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)


class RegisterRequest(BaseModel):
    """Public self-registration -- Screen 2 in the wireframes.

    The wireframe only shows profile fields (name/email/phone/city/country),
    but a working login still needs credentials, so username + password are
    added here. Everything except username/email/password is optional.
    """

    username: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=8)
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: str | None = None
    city: str | None = None
    country: str | None = None
    additional_info: str | None = None


from app.schemas.user import UserOut  # noqa: E402  (avoid circular import at module load)
TokenResponse.model_rebuild()
