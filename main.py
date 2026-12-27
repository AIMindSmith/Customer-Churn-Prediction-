from __future__ import annotations

import logging
import os
import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Literal

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, model_validator

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("churn_api")

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend"
DEFAULT_MODEL_PATH = BASE_DIR / "churn_model.joblib"
MODEL_PATH = Path(os.getenv("MODEL_PATH", str(DEFAULT_MODEL_PATH)))
DEFAULT_THRESHOLD = float(os.getenv("CHURN_THRESHOLD", "0.50"))
HIGH_RISK_FLOOR = 0.65
MEDIUM_RISK_FLOOR = 0.35

FEATURE_COLUMNS: tuple[str, ...] = (
    "gender",
    "SeniorCitizen",
    "Partner",
    "Dependents",
    "tenure",
    "PhoneService",
    "MultipleLines",
    "InternetService",
    "OnlineSecurity",
    "OnlineBackup",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
    "Contract",
    "PaperlessBilling",
    "PaymentMethod",
    "MonthlyCharges",
    "TotalCharges",
)


class CustomerFeatures(BaseModel):
    """Input payload matching the 19 Telco Customer Churn training features."""

    model_config = ConfigDict(extra="forbid")

    gender: Literal["Female", "Male"]
    SeniorCitizen: Literal[0, 1]
    Partner: Literal["Yes", "No"]
    Dependents: Literal["Yes", "No"]
    tenure: int = Field(..., ge=0, le=120)
    PhoneService: Literal["Yes", "No"]
    MultipleLines: Literal["No", "Yes", "No phone service"]
    InternetService: Literal["DSL", "Fiber optic", "No"]
    OnlineSecurity: Literal["No", "Yes", "No internet service"]
    OnlineBackup: Literal["No", "Yes", "No internet service"]
    DeviceProtection: Literal["No", "Yes", "No internet service"]
    TechSupport: Literal["No", "Yes", "No internet service"]
    StreamingTV: Literal["No", "Yes", "No internet service"]
    StreamingMovies: Literal["No", "Yes", "No internet service"]
    Contract: Literal["Month-to-month", "One year", "Two year"]
    PaperlessBilling: Literal["Yes", "No"]
    PaymentMethod: Literal[
        "Electronic check",
        "Mailed check",
        "Bank transfer (automatic)",
        "Credit card (automatic)",
    ]
    MonthlyCharges: float = Field(..., ge=0.0, le=500.0)
    TotalCharges: float = Field(..., ge=0.0, le=50000.0)
    threshold: float = Field(default=DEFAULT_THRESHOLD, ge=0.05, le=0.95)

    @model_validator(mode="after")
    def sync_dependent_services(self) -> CustomerFeatures:
        """Align dependent phone/internet add-on values with primary service state."""
        if self.PhoneService == "No":
            self.MultipleLines = "No phone service"
        if self.InternetService == "No":
            self.OnlineSecurity = "No internet service"
            self.OnlineBackup = "No internet service"
            self.DeviceProtection = "No internet service"
            self.TechSupport = "No internet service"
            self.StreamingTV = "No internet service"
            self.StreamingMovies = "No internet service"
        return self


class RiskFactor(BaseModel):
    """Individual factor influencing customer churn risk."""

    label: str
    impact: Literal["high", "medium", "positive"]
    detail: str


class PredictionResponse(BaseModel):
    """Structured prediction response returned to the frontend."""

    prediction: Literal[0, 1]
    label: Literal["Churn", "No Churn"]
    churn_probability: float
    retention_probability: float
    prediction_score_percent: float
    threshold_used: float
    risk_level: Literal["Low", "Medium", "High"]
    model_name: str
    risk_factors: list[RiskFactor]
    recommendations: list[str]


class ModelStore:
    """Thread-safe container holding the loaded joblib model pipeline."""

    def __init__(self, path: Path) -> None:
        self.path = path
        self.model: Any | None = None
        self.load_error: str | None = None

    def load(self) -> None:
        if not self.path.exists():
            self.model = None
            self.load_error = (
                f"Model file not found at {self.path.name}. "
                "Run CUSTOMER_CHURN_PREDICATIONS.ipynb first to generate churn_model.joblib."
            )
            logger.warning(self.load_error)
            return
        try:
            self.model = joblib.load(self.path)
            self.load_error = None
            logger.info("Loaded model %s from %s", self.model_name, self.path)
        except Exception as exc:
            self.model = None
            self.load_error = f"Failed to load model from {self.path.name}: {exc}"
            logger.exception("Model loading failed")

    @property
    def is_loaded(self) -> bool:
        return self.model is not None

    @property
    def model_name(self) -> str:
        if self.model is None:
            return "Unavailable"
        classifier = getattr(self.model, "named_steps", {}).get("classifier")
        if classifier is not None:
            return type(classifier).__name__
        return type(self.model).__name__


model_store = ModelStore(MODEL_PATH)


def build_error_payload(
    code: str,
    message: str,
    details: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    return {
        "error": {
            "code": code,
            "message": message,
            "details": details or [],
        }
    }


def classify_risk_level(probability: float) -> Literal["Low", "Medium", "High"]:
    if probability >= HIGH_RISK_FLOOR:
        return "High"
    if probability >= MEDIUM_RISK_FLOOR:
        return "Medium"
    return "Low"


def analyze_customer_insights(
    payload: CustomerFeatures,
) -> tuple[list[RiskFactor], list[str]]:
    """Derive human-readable churn drivers and tailored retention actions."""
    factors: list[RiskFactor] = []
    recommendations: list[str] = []

    if payload.Contract == "Month-to-month":
        factors.append(
            RiskFactor(
                label="Month-to-month contract",
                impact="high",
                detail="No long-term commitment increases churn likelihood significantly.",
            )
        )
        recommendations.append(
            "Offer a discounted 1-year or 2-year renewal plan to lock in tenure."
        )
    else:
        factors.append(
            RiskFactor(
                label=f"{payload.Contract} contract",
                impact="positive",
                detail="Long-term commitment strongly anchors customer retention.",
            )
        )

    if payload.tenure < 12:
        factors.append(
            RiskFactor(
                label=f"Short tenure ({payload.tenure} mo)",
                impact="high",
                detail="First-year customers are at peak early-churn risk.",
            )
        )
        recommendations.append(
            "Enroll the customer in a 90-day onboarding check-in and usage review."
        )
    elif payload.tenure >= 36:
        factors.append(
            RiskFactor(
                label=f"Long tenure ({payload.tenure} mo)",
                impact="positive",
                detail="Established relationship reduces switching propensity.",
            )
        )

    if payload.InternetService == "Fiber optic":
        factors.append(
            RiskFactor(
                label="Fiber optic internet",
                impact="medium",
                detail="Fiber subscribers historically show higher price sensitivity.",
            )
        )
        if payload.MonthlyCharges >= 80:
            recommendations.append(
                "Review fiber bundle pricing or offer a loyalty credit to offset high monthly charges."
            )

    if payload.PaymentMethod == "Electronic check":
        factors.append(
            RiskFactor(
                label="Electronic check billing",
                impact="medium",
                detail="Manual payment methods correlate with higher involuntary and active churn.",
            )
        )
        recommendations.append(
            "Incentivize switching to automatic bank transfer or credit card autopay."
        )

    if payload.InternetService != "No":
        if payload.OnlineSecurity == "No" or payload.TechSupport == "No":
            missing_services = [
                name
                for name, val in (
                    ("Online Security", payload.OnlineSecurity),
                    ("Tech Support", payload.TechSupport),
                )
                if val == "No"
            ]
            factors.append(
                RiskFactor(
                    label=f"Missing {' & '.join(missing_services)}",
                    impact="medium",
                    detail="Protection and support add-ons measurably improve stickiness.",
                )
            )
            recommendations.append(
                f"Bundle a 3-month trial of {' and '.join(missing_services)} at no extra cost."
            )

    if not recommendations:
        recommendations.append(
            "Maintain proactive satisfaction outreach and recognize loyalty with periodic perks."
        )

    return factors[:5], recommendations[:4]


@asynccontextmanager
async def lifespan(_: FastAPI):
    model_store.load()
    yield


app = FastAPI(
    title="Customer Churn Prediction API",
    description="FastAPI service exposing the scikit-learn/XGBoost churn pipeline.",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "https://customer-churn-prediction-4p4l.onrender.com,http://localhost:8000,http://127.0.0.1:8000,http://localhost:5500,http://127.0.0.1:5500,http://localhost:3000,http://localhost:5173,null",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"^https://([a-zA-Z0-9-]+\.github\.io|[a-zA-Z0-9-]+\.onrender\.com)$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Request-ID"],
)


@app.middleware("http")
async def attach_request_id_and_log(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
    started_at = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - started_at) * 1000
    response.headers["X-Request-ID"] = request_id
    logger.info(
        "%s %s -> %d (%.1f ms) [req=%s]",
        request.method,
        request.url.path,
        response.status_code,
        elapsed_ms,
        request_id,
    )
    return response


@app.exception_handler(RequestValidationError)
async def handle_validation_error(
    _: Request, exc: RequestValidationError
) -> JSONResponse:
    details = [
        {
            "field": ".".join(str(part) for part in err.get("loc", ())),
            "message": err.get("msg", "Invalid value"),
        }
        for err in exc.errors()
    ]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content=build_error_payload(
            code="VALIDATION_ERROR",
            message="One or more customer fields are invalid.",
            details=details,
        ),
    )


@app.exception_handler(HTTPException)
async def handle_http_error(_: Request, exc: HTTPException) -> JSONResponse:
    code = "MODEL_UNAVAILABLE" if exc.status_code == 503 else "HTTP_ERROR"
    return JSONResponse(
        status_code=exc.status_code,
        content=build_error_payload(code=code, message=str(exc.detail)),
    )


@app.get("/health")
def health_check() -> dict[str, Any]:
    """Return service and model readiness status."""
    return {
        "status": "ok" if model_store.is_loaded else "degraded",
        "model_loaded": model_store.is_loaded,
        "model_name": model_store.model_name,
        "model_path": model_store.path.name,
        "default_threshold": DEFAULT_THRESHOLD,
        "message": model_store.load_error or "Model ready for inference.",
    }


@app.post("/api/model/reload")
def reload_model() -> dict[str, Any]:
    """Reload churn_model.joblib after retraining without restarting the server."""
    model_store.load()
    if not model_store.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=model_store.load_error or "Model file could not be loaded.",
        )
    return {
        "status": "ok",
        "model_loaded": True,
        "model_name": model_store.model_name,
    }


@app.post("/api/predict", response_model=PredictionResponse)
def predict_churn(payload: CustomerFeatures) -> PredictionResponse:
    """Predict churn probability and risk insights for a single customer."""
    if not model_store.is_loaded:
        model_store.load()
    if not model_store.is_loaded or model_store.model is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=model_store.load_error
            or "Model is unavailable. Run the notebook to generate churn_model.joblib.",
        )

    feature_data = payload.model_dump(exclude={"threshold"})
    ordered_row = {col: [feature_data[col]] for col in FEATURE_COLUMNS}
    input_frame = pd.DataFrame(ordered_row)

    try:
        probabilities = model_store.model.predict_proba(input_frame)
        churn_probability = float(probabilities[0, 1])
    except Exception as exc:
        logger.exception("Inference failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Prediction failed: {exc}",
        ) from exc

    clamped_prob = max(0.0, min(1.0, churn_probability))
    prediction: Literal[0, 1] = 1 if clamped_prob >= payload.threshold else 0
    factors, recommendations = analyze_customer_insights(payload)

    return PredictionResponse(
        prediction=prediction,
        label="Churn" if prediction == 1 else "No Churn",
        churn_probability=round(clamped_prob, 4),
        retention_probability=round(1.0 - clamped_prob, 4),
        prediction_score_percent=round(clamped_prob * 100.0, 2),
        threshold_used=payload.threshold,
        risk_level=classify_risk_level(clamped_prob),
        model_name=model_store.model_name,
        risk_factors=factors,
        recommendations=recommendations,
    )


if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


@app.get("/", include_in_schema=False)
def serve_frontend() -> FileResponse:
    index_path = FRONTEND_DIR / "index.html"
    if not index_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Frontend entry file frontend/index.html not found.",
        )
    return FileResponse(index_path)
