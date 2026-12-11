
import pandas as pd
from pathlib import Path

from sqlalchemy.orm import Session

from database import SessionLocal
from models import Customer


BASE_DIR = Path(__file__).resolve().parent
CSV_PATH = BASE_DIR / "data" / "customers_dashboard_cleaned.csv"


def import_customers():
    db: Session = SessionLocal()

    try:
        # 1. Read cleaned dataset
        df = pd.read_csv(CSV_PATH, dtype={"customer_id": str})

        print("CSV rows:", len(df))

        # 2. Validate data
        if df["customer_id"].isna().any():
            raise ValueError("Some customer IDs are missing.")

        if df["customer_id"].duplicated().any():
            raise ValueError("Duplicate customer IDs found.")

        # 3. Make sure no customer is imported twice
        existing_ids = {
            row[0]
            for row in db.query(Customer.source_customer_id).all()
            if row[0] is not None
        }

        incoming_ids = set(df["customer_id"].astype(str))

        if existing_ids.intersection(incoming_ids):
            raise ValueError(
                "Some source customer IDs already exist in the database."
            )

        # 4. Delete old demo customers
        old_customers = db.query(Customer).all()

        for customer in old_customers:
            db.delete(customer)

        db.flush()

        # 5. Import new customers
        imported_count = 0

        for _, row in df.iterrows():

            churn_value = str(row["churn"]).strip().lower()

            if churn_value == "yes":
                churn = True
            elif churn_value == "no":
                churn = False
            else:
                raise ValueError(
                    f"Invalid churn value: {row['churn']}"
                )

            customer = Customer(
                source_customer_id=str(row["customer_id"]),
                customer_name=f"Customer {row['customer_id']}",

                age=int(row["age"]),
                gender=row["gender"],
                governorate=row["governorate"],

                tenure_months=int(row["tenure_months"]),
                contract_type=row["contract_type"],
                plan=row["plan"],
                payment_method=row["payment_method"],
                device_type=row["device_type"],
                has_home_internet=row["has_home_internet"],

                data_usage_gb=float(row["data_usage_gb"]),
                voice_minutes=float(row["voice_minutes"]),

                sms_count=int(row["sms_count"]),
                num_services=int(row["num_services"]),
                support_calls=int(row["support_calls"]),
                late_payments=int(row["late_payments"]),

                monthly_bill_egp=float(row["monthly_bill_egp"]),
                churn=churn
            )

            db.add(customer)
            imported_count += 1

        # 6. Commit everything
        db.commit()

        print("\nImport completed successfully!")
        print("Imported customers:", imported_count)
        print("Total customers in database:", db.query(Customer).count())

        print("\nChurn distribution:")
        print("Churned:", db.query(Customer).filter(Customer.churn == True).count())
        print("Not churned:", db.query(Customer).filter(Customer.churn == False).count())

    except Exception as error:
        db.rollback()
        print("\nImport failed!")
        print("Reason:", error)
        raise

    finally:
        db.close()


if __name__ == "__main__":
    import_customers()
