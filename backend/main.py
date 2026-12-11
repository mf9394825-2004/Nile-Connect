
from pathlib import Path
from typing import Optional
import ast

import joblib
import pandas as pd

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import Customer


app = FastAPI(
    title="Nile Connect API",
    description="AI Telecom Intelligence Platform",
    version="1.2.0"
)


# =====================================
# CORS Configuration
# =====================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =====================================
# Load Trained Models
# =====================================

BASE_DIR = Path(__file__).resolve().parent


# Billing
billing_bundle = joblib.load(
    BASE_DIR / "billing_model_bundle.joblib"
)

billing_model = billing_bundle["model"]
billing_scaler = billing_bundle["scaler"]
billing_feature_names = billing_bundle["feature_names"]


# Churn
churn_bundle = joblib.load(
    BASE_DIR / "churn_model_bundle.joblib"
)

churn_model = churn_bundle["model"]
churn_feature_names = churn_bundle["feature_names"]


# Segmentation
segmentation_bundle = joblib.load(
    BASE_DIR / "segmentation_bundle.joblib"
)

segmentation_scaler = segmentation_bundle["scaler"]
segmentation_pca = segmentation_bundle["pca"]
segmentation_kmeans = segmentation_bundle["kmeans"]

segmentation_feature_columns = segmentation_bundle["feature_columns"]

social_media_median = segmentation_bundle[
    "social_media_hours_week_median"
]

customer_segments = pd.read_csv(
    BASE_DIR / "customer_segments.csv"
)


# =====================================
# Smart Bundles - Load Association Rules
# =====================================

BUNDLE_RULES_PATH = BASE_DIR / "Top_3_Association_Rules.csv"

bundle_rules = pd.DataFrame()

if BUNDLE_RULES_PATH.exists():

    bundle_rules = pd.read_csv(BUNDLE_RULES_PATH)

    required_columns = [
        "antecedents",
        "consequents",
        "support",
        "confidence",
        "lift"
    ]

    missing_columns = [
        col for col in required_columns
        if col not in bundle_rules.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing columns in bundle rules CSV: {missing_columns}"
        )

    bundle_rules = bundle_rules.dropna(
        subset=required_columns
    )

    print(
        f"Smart Bundles: Loaded {len(bundle_rules)} association rules."
    )

else:
    print(
        f"Warning: Bundle rules file not found: {BUNDLE_RULES_PATH}"
    )


# =====================================
# Smart Bundles - Parse Services
# =====================================

def parse_services(value):

    if isinstance(value, (set, frozenset, list, tuple)):
        return {
            str(item).strip()
            for item in value
        }

    text = str(value).strip()

    try:
        if text.startswith("frozenset(") and text.endswith(")"):
            text = text[len("frozenset("):-1].strip()

        parsed = ast.literal_eval(text)

        if isinstance(parsed, (set, frozenset, list, tuple)):
            return {
                str(item).strip()
                for item in parsed
            }

        return {str(parsed).strip()}

    except (ValueError, SyntaxError):

        return {
            item.strip().strip("'\"")
            for item in text.split("|")
            if item.strip()
        }


# =====================================
# Input Schemas
# =====================================

class CustomerData(BaseModel):
    age: int = Field(ge=18, le=100)
    tenure_months: int = Field(ge=0)
    data_usage_gb: float = Field(ge=0)
    voice_minutes: float = Field(ge=0)
    sms_count: int = Field(ge=0)
    num_services: int = Field(ge=0)
    support_calls: int = Field(ge=0)
    late_payments: int = Field(ge=0)
    monthly_bill_egp: float = Field(ge=0)

    gender: str
    governorate: str
    contract_type: str
    plan: str
    payment_method: str = "Mobile wallet"
    device_type: str
    has_home_internet: str


class CustomerCreate(BaseModel):
    customer_name: str
    age: int
    gender: Optional[str] = None
    governorate: Optional[str] = None
    tenure_months: int
    contract_type: Optional[str] = None
    plan: Optional[str] = None
    payment_method: Optional[str] = None
    device_type: Optional[str] = None
    has_home_internet: Optional[str] = None
    data_usage_gb: float
    voice_minutes: float
    sms_count: int = 0
    num_services: int = 1
    support_calls: int = 0
    late_payments: int = 0
    monthly_bill_egp: Optional[float] = None
    churn: Optional[bool] = None


class CustomerUpdate(BaseModel):
    customer_name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    governorate: Optional[str] = None
    tenure_months: Optional[int] = None
    contract_type: Optional[str] = None
    plan: Optional[str] = None
    payment_method: Optional[str] = None
    device_type: Optional[str] = None
    has_home_internet: Optional[str] = None
    data_usage_gb: Optional[float] = None
    voice_minutes: Optional[float] = None
    sms_count: Optional[int] = None
    num_services: Optional[int] = None
    support_calls: Optional[int] = None
    late_payments: Optional[int] = None
    monthly_bill_egp: Optional[float] = None
    churn: Optional[bool] = None


class SegmentationData(BaseModel):
    avg_daily_data_mb: float = Field(ge=0)
    night_usage_pct: float = Field(ge=0, le=100)
    social_media_hours_week: Optional[float] = Field(
        default=None, ge=0
    )
    gaming_hours_week: float = Field(ge=0)
    calls_per_day: float = Field(ge=0)
    avg_call_minutes: float = Field(ge=0)
    intl_calls_month: float = Field(ge=0)
    roaming_days_year: float = Field(ge=0)
    topups_per_month: float = Field(ge=0)
    monthly_spend_egp: float = Field(ge=0)
    data_usage_gb: float = Field(ge=0)
    voice_minutes: float = Field(ge=0)


class BundleRecommendationRequest(BaseModel):
    current_services: list[str] = Field(
        min_length=1,
        description="Services currently used by the customer"
    )


# =====================================
# Helper Functions
# =====================================

def normalize_customer_data(data: dict) -> dict:
    data = data.copy()

    for key, value in data.items():
        if isinstance(value, str):
            data[key] = value.strip()

    if data.get("contract_type"):
        contract = data["contract_type"].lower()

        mapping = {
            "monthly": "Monthly",
            "1-year": "1-year",
            "2-year": "2-year"
        }

        data["contract_type"] = mapping.get(
            contract, data["contract_type"]
        )

    return data


def prepare_model_input(data: dict, features: list):
    df = pd.DataFrame([data])
    df = pd.get_dummies(df, dtype=int)

    return df.reindex(
        columns=features,
        fill_value=0
    )


def customer_to_dict(customer: Customer):
    return {
        "id": customer.id,
        "source_customer_id": customer.source_customer_id,
        "customer_name": customer.customer_name,
        "age": customer.age,
        "gender": customer.gender,
        "governorate": customer.governorate,
        "tenure_months": customer.tenure_months,
        "contract_type": customer.contract_type,
        "plan": customer.plan,
        "payment_method": customer.payment_method,
        "device_type": customer.device_type,
        "has_home_internet": customer.has_home_internet,
        "data_usage_gb": customer.data_usage_gb,
        "voice_minutes": customer.voice_minutes,
        "sms_count": customer.sms_count,
        "num_services": customer.num_services,
        "support_calls": customer.support_calls,
        "late_payments": customer.late_payments,
        "monthly_bill_egp": customer.monthly_bill_egp,
        "churn": customer.churn,
        "created_at": customer.created_at
    }


# =====================================
# General Endpoints
# =====================================

@app.get("/")
def home():
    return {
        "message": "Welcome to Nile Connect API",
        "status": "Running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "billing_features": len(billing_feature_names),
        "churn_features": len(churn_feature_names),
        "segmentation_features": len(segmentation_feature_columns),
        "segmentation_customers": len(customer_segments),
        "smart_bundle_rules": len(bundle_rules)
    }


# =====================================
# Billing Prediction
# =====================================

@app.post("/predict")
def predict_billing(customer: CustomerData):
    try:
        data = normalize_customer_data(customer.model_dump())
        data.pop("monthly_bill_egp")

        input_df = prepare_model_input(
            data, billing_feature_names
        )

        scaled = billing_scaler.transform(input_df)
        prediction = billing_model.predict(scaled)[0]

        return {
            "predicted_monthly_bill_egp": round(
                float(prediction), 2
            ),
            "currency": "EGP"
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================
# Churn Prediction
# =====================================

@app.post("/predict-churn")
def predict_churn(customer: CustomerData):
    try:
        data = normalize_customer_data(customer.model_dump())

        input_df = prepare_model_input(
            data, churn_feature_names
        )

        prediction = churn_model.predict(input_df)[0]
        probabilities = churn_model.predict_proba(input_df)[0]

        classes = list(churn_model.classes_)
        churn_index = classes.index(1)
        probability = float(probabilities[churn_index])

        return {
            "churn_prediction": (
                "Yes" if int(prediction) == 1 else "No"
            ),
            "churn_probability": round(probability, 4),
            "risk_percentage": round(probability * 100, 2)
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================
# Segmentation - Cluster Summary
# =====================================

@app.get("/segments")
def get_segments():
    try:
        counts = (
            customer_segments["PCA_Cluster"]
            .value_counts()
            .sort_index()
        )

        result = []

        for cluster_id, count in counts.items():
            result.append({
                "cluster": int(cluster_id),
                "customer_count": int(count)
            })

        return {
            "total_customers": int(len(customer_segments)),
            "total_clusters": int(len(counts)),
            "silhouette_score": float(
                segmentation_bundle["silhouette_score"]
            ),
            "clusters": result
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================
# Segmentation - Customers with Clusters
# =====================================

@app.get("/customers/segments")
def get_customers_with_segments():
    try:
        result = customer_segments.copy()

        result["customer_id"] = result["customer_id"].astype(int)
        result["PCA_Cluster"] = result["PCA_Cluster"].astype(int)

        return result.to_dict(orient="records")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================
# Segmentation - Predict New Customer
# =====================================

@app.post("/predict-segment")
def predict_segment(customer: SegmentationData):
    try:
        data = customer.model_dump()

        if data["social_media_hours_week"] is None:
            data["social_media_hours_week"] = social_media_median

        input_df = pd.DataFrame(
            [data],
            columns=segmentation_feature_columns
        )

        scaled = segmentation_scaler.transform(input_df)
        reduced = segmentation_pca.transform(scaled)

        cluster = segmentation_kmeans.predict(reduced)[0]

        return {
            "predicted_cluster": int(cluster),
            "message": (
                f"Customer belongs to Cluster {int(cluster)}"
            )
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================
# Smart Bundles - Available Services
# =====================================

@app.get("/bundle-services")
def get_bundle_services():

    if bundle_rules.empty:
        raise HTTPException(
            status_code=503,
            detail="Association rules are not available."
        )

    services = set()

    for _, rule in bundle_rules.iterrows():

        services.update(
            parse_services(rule["antecedents"])
        )

        services.update(
            parse_services(rule["consequents"])
        )

    return {
        "total_services": len(services),
        "services": sorted(services)
    }


# =====================================
# Smart Bundles - Recommendations
# =====================================

@app.post("/recommend-bundles")
def recommend_bundles(request: BundleRecommendationRequest):

    if bundle_rules.empty:
        raise HTTPException(
            status_code=503,
            detail="Association rules are not available."
        )

    try:
        current_services = {
            service.strip()
            for service in request.current_services
            if service.strip()
        }

        if not current_services:
            raise HTTPException(
                status_code=400,
                detail="Please provide at least one valid service."
            )

        recommendations = []

        for _, rule in bundle_rules.iterrows():

            antecedents = parse_services(rule["antecedents"])
            consequents = parse_services(rule["consequents"])

            if antecedents.issubset(current_services):

                new_services = consequents - current_services

                if not new_services:
                    continue

                recommendations.append({
                    "based_on": sorted(antecedents),
                    "recommended_services": sorted(new_services),
                    "support": round(float(rule["support"]), 4),
                    "confidence": round(float(rule["confidence"]), 4),
                    "confidence_percentage": round(
                        float(rule["confidence"]) * 100, 2
                    ),
                    "lift": round(float(rule["lift"]), 4),
                    "association_strength": (
                        "Positive"
                        if float(rule["lift"]) > 1
                        else "Weak or no positive association"
                    )
                })

        recommendations.sort(
            key=lambda x: (x["confidence"], x["lift"]),
            reverse=True
        )

        all_recommended_services = sorted({
            service
            for recommendation in recommendations
            for service in recommendation["recommended_services"]
        })

        return {
            "current_services": sorted(current_services),
            "recommendations": recommendations,
            "recommended_services": all_recommended_services,
            "total_recommendations": len(all_recommended_services),
            "matched_rules": len(recommendations),
            "message": (
                "Recommendations generated successfully."
                if recommendations
                else "No matching association rules found for these services."
            )
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================
# Create Customer
# =====================================

@app.post("/customers", status_code=201)
def create_customer(
    customer: CustomerCreate,
    db: Session = Depends(get_db)
):
    new_customer = Customer(**customer.model_dump())

    db.add(new_customer)
    db.commit()
    db.refresh(new_customer)

    return {
        "message": "Customer created successfully",
        "customer": customer_to_dict(new_customer)
    }


# =====================================
# Get All Customers
# =====================================

@app.get("/customers")
def get_customers(db: Session = Depends(get_db)):

    customers = (
        db.query(Customer)
        .order_by(Customer.id.desc())
        .all()
    )

    return [customer_to_dict(c) for c in customers]


# =====================================
# Get Customer By ID
# =====================================

@app.get("/customers/{customer_id}")
def get_customer(
    customer_id: int,
    db: Session = Depends(get_db)
):

    customer = db.query(Customer).filter(
        Customer.id == customer_id
    ).first()

    if customer is None:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    return customer_to_dict(customer)


# =====================================
# Update Customer
# =====================================

@app.put("/customers/{customer_id}")
def update_customer(
    customer_id: int,
    customer_data: CustomerUpdate,
    db: Session = Depends(get_db)
):

    customer = db.query(Customer).filter(
        Customer.id == customer_id
    ).first()

    if customer is None:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    updates = customer_data.model_dump(exclude_unset=True)

    for key, value in updates.items():
        setattr(customer, key, value)

    db.commit()
    db.refresh(customer)

    return {
        "message": "Customer updated successfully",
        "customer": customer_to_dict(customer)
    }


# =====================================
# Delete Customer
# =====================================

@app.delete("/customers/{customer_id}")
def delete_customer(
    customer_id: int,
    db: Session = Depends(get_db)
):

    customer = db.query(Customer).filter(
        Customer.id == customer_id
    ).first()

    if customer is None:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    db.delete(customer)
    db.commit()

    return {
        "message": "Customer deleted successfully",
        "customer_id": customer_id
    }


# =====================================
# Overview Analytics - Live Database
# =====================================

@app.get("/analytics/overview")
def get_overview_analytics(db: Session = Depends(get_db)):

    try:
        customers = db.query(Customer).all()
        total_customers = len(customers)

        if total_customers == 0:
            return {
                "total_customers": 0,
                "total_monthly_billings": 0,
                "average_monthly_bill": None,
                "customers_with_bill": 0,
                "actual_churn_rate": None,
                "known_churn_customers": 0,
                "customers_by_plan": [],
                "customers_by_governorate": [],
                "customer_growth": [],
                "usage_statistics": {
                    "average_data_usage_gb": 0,
                    "average_voice_minutes": 0,
                    "average_sms_count": 0
                }
            }

        # Billing Statistics
        valid_bills = [
            float(c.monthly_bill_egp)
            for c in customers
            if c.monthly_bill_egp is not None
        ]

        total_monthly_billings = sum(valid_bills)

        average_monthly_bill = (
            total_monthly_billings / len(valid_bills)
            if valid_bills else None
        )

        # Actual Churn Statistics
        known_churn = [
            c.churn for c in customers
            if c.churn is not None
        ]

        actual_churn_rate = (
            sum(1 for value in known_churn if value)
            / len(known_churn) * 100
            if known_churn else None
        )

        # Grouping Helper
        def group_count(attribute):

            counts = {}

            for customer in customers:
                value = getattr(customer, attribute) or "Unknown"
                counts[value] = counts.get(value, 0) + 1

            return [
                {"name": name, "count": count}
                for name, count in sorted(counts.items())
            ]

        # No real registration dates exist in the source dataset.
        # Do not present import timestamps as customer growth.
        customer_growth = []

        # Usage Statistics
        average_data_usage = sum(
            float(c.data_usage_gb or 0)
            for c in customers
        ) / total_customers

        average_voice_minutes = sum(
            float(c.voice_minutes or 0)
            for c in customers
        ) / total_customers

        average_sms_count = sum(
            int(c.sms_count or 0)
            for c in customers
        ) / total_customers

        return {
            "total_customers": total_customers,

            "total_monthly_billings": round(
                total_monthly_billings, 2
            ),

            "average_monthly_bill": (
                round(average_monthly_bill, 2)
                if average_monthly_bill is not None
                else None
            ),

            "customers_with_bill": len(valid_bills),

            "actual_churn_rate": (
                round(actual_churn_rate, 2)
                if actual_churn_rate is not None
                else None
            ),

            "known_churn_customers": len(known_churn),

            "customers_by_plan": group_count("plan"),

            "customers_by_governorate": group_count(
                "governorate"
            ),

            "customer_growth": customer_growth,

            "usage_statistics": {
                "average_data_usage_gb": round(
                    average_data_usage, 2
                ),

                "average_voice_minutes": round(
                    average_voice_minutes, 2
                ),

                "average_sms_count": round(
                    average_sms_count, 2
                )
            }
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
