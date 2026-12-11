
from datetime import datetime

from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    DateTime,
    ForeignKey
)
from sqlalchemy.orm import relationship

from database import Base


class Customer(Base):
    __tablename__ = "customers"

    # Internal database ID
    id = Column(Integer, primary_key=True, index=True)

    # Original customer ID from the CSV dataset
    source_customer_id = Column(
        String(30),
        unique=True,
        index=True,
        nullable=True
    )

    customer_name = Column(String(100), nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String(20))
    governorate = Column(String(50))
    tenure_months = Column(Integer, nullable=False)
    contract_type = Column(String(30))
    plan = Column(String(30))
    payment_method = Column(String(50))
    device_type = Column(String(30))
    has_home_internet = Column(String(10))

    data_usage_gb = Column(Float, nullable=False)
    voice_minutes = Column(Float, nullable=False)

    sms_count = Column(Integer, default=0)
    num_services = Column(Integer, default=1)
    support_calls = Column(Integer, default=0)
    late_payments = Column(Integer, default=0)

    monthly_bill_egp = Column(Float, nullable=True)
    churn = Column(Boolean, nullable=True)

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )

    predictions = relationship(
        "PredictionHistory",
        back_populates="customer",
        cascade="all, delete-orphan"
    )


class PredictionHistory(Base):
    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, index=True)

    customer_id = Column(
        Integer,
        ForeignKey("customers.id"),
        nullable=False
    )

    prediction_type = Column(String(30), nullable=False)
    prediction_result = Column(String(100))
    probability = Column(Float, nullable=True)

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )

    customer = relationship(
        "Customer",
        back_populates="predictions"
    )
