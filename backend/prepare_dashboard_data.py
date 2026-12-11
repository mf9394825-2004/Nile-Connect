
import pandas as pd
from pathlib import Path

# Paths
BASE_DIR = Path(__file__).resolve().parent
input_path = BASE_DIR / "data" / "customers.csv"
output_path = BASE_DIR / "data" / "customers_dashboard_cleaned.csv"

# 1. Read original data
df = pd.read_csv(input_path)

print("Original shape:", df.shape)

# 2. Remove exact duplicate rows
df = df.drop_duplicates().copy()

# 3. Clean text columns
text_columns = df.select_dtypes(include="object").columns

for col in text_columns:
    df[col] = df[col].str.strip()

# 4. Standardize contract type
df["contract_type"] = df["contract_type"].str.title()

# 5. Fill missing numerical values
for col in ["age", "data_usage_gb", "voice_minutes"]:
    df[col] = df[col].fillna(df[col].median())

# 6. Fill missing categorical values
df["payment_method"] = df["payment_method"].fillna(
    df["payment_method"].mode()[0]
)

# 7. Validate customer IDs
print("Duplicate customer IDs:", df["customer_id"].duplicated().sum())

# 8. Preserve original categories, customer_id and churn
df.to_csv(output_path, index=False)

print("\nCleaned shape:", df.shape)
print("Missing values:", df.isnull().sum().sum())
print("Churn distribution:")
print(df["churn"].value_counts())

print("\nSaved to:", output_path)
