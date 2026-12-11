
# Nile Connect – AI-Powered Telecom Customer Intelligence Platform

An AI-powered Telecom Customer Intelligence Platform that uses Machine Learning to analyze customer behavior, predict customer churn, estimate monthly bills, segment customers, and discover service associations.

The project combines Machine Learning models with a full-stack web application to support data-driven decision-making for telecom operators.

---

## Project Overview

Nile Connect is designed to help telecom companies understand their customers, predict future behavior, and improve customer retention through AI-driven insights.

The platform provides:
- Monthly bill prediction.
- Customer churn prediction.
- Customer segmentation.
- Market Basket Analysis.
- Intelligent service bundle recommendations.
- Interactive dashboards for exploring predictions and model performance.

## Machine Learning Models

### 1. Billing Prediction – Regression

A Linear Regression model is used to estimate customers' monthly bills based on their usage behavior, subscription plans, and service information.

**Evaluation Results:**

| Metric | Score |
|---|---:|
| R² Score | 0.9220 |
| MAE | 31.27 |
| RMSE | 52.35 |
| MSE | 2740.64 |

### 2. Churn Prediction – Classification

Multiple classification algorithms were evaluated to predict whether a customer is likely to leave the telecom service.

Models evaluated:
- Logistic Regression
- Support Vector Machine (SVM)
- K-Nearest Neighbors (KNN)
- Decision Tree
- Random Forest
- Naive Bayes
- XGBoost

**Best Model: Logistic Regression**

| Metric | Score |
|---|---:|
| Accuracy | 85.17% |
| Precision | 74.81% |
| Recall | 64.74% |
| F1-Score | 69.42% |

A cost-sensitive evaluation was also considered to account for the different business impacts of missed churners and unnecessary retention offers.

### 3. Customer Segmentation – Clustering

Unsupervised Learning techniques were used to discover customer groups based on their behavior and usage patterns.

Techniques:
- Principal Component Analysis (PCA)
- K-Means Clustering
- Hierarchical Clustering
- DBSCAN

**Selected Approach: PCA + K-Means**

| Metric | Result |
|---|---:|
| Silhouette Score | 0.7320 |
| PCA Components | 4 |
| Explained Variance | 89.3% |

The resulting customer segments help identify different customer behavior patterns and potential churn risks.

### 4. Market Basket Analysis – Apriori

The Apriori algorithm was applied to discover associations between telecom services and identify potential service combinations.

This analysis supports intelligent bundle recommendations based on relationships between services.

**Key Result:**

- Highest Association Rule Lift: 13.394

---

## Machine Learning Pipeline

The project follows a structured Machine Learning workflow:

1. Data Collection and Exploration
2. Data Cleaning and Preprocessing
3. Exploratory Data Analysis (EDA)
4. Feature Engineering
5. Model Training
6. Model Evaluation
7. Hyperparameter Tuning
8. Model Selection and Deployment

The classification workflow also includes cross-validation and hyperparameter optimization.

## Technology Stack

### Machine Learning & Data Science
- Python
- Pandas
- NumPy
- Scikit-learn
- XGBoost
- Matplotlib
- Seaborn
- MLxtend

### Backend
- FastAPI
- SQLAlchemy
- SQLite
- Joblib

### Frontend
- React
- Vite
- JavaScript

### Development Tools
- Jupyter Notebook
- VS Code
- Git & GitHub

## Application Architecture

The platform consists of three main components:

- **Frontend:** Interactive React dashboard for customer management, predictions, segmentation, and analytics.
- **Backend:** FastAPI application responsible for API endpoints, database operations, and model inference.
- **ML Models:** Trained Machine Learning models used to generate predictions and analytical insights.

## Application Screenshots

### Overview
![Overview](ML_Capstone/screenshots/overview.png)

### Customers Management
![Customers Management](ML_Capstone/screenshots/customers.png)

### Billing Prediction
![Billing Prediction](ML_Capstone/screenshots/billing-prediction.png)

### Churn Prediction
![Churn Prediction](ML_Capstone/screenshots/churn-prediction.png)

### Customer Segmentation
![Customer Segmentation](ML_Capstone/screenshots/customer-segmentation.png)

### Smart Bundles
![Smart Bundles](ML_Capstone/screenshots/smart-bundles.png)

### Model Performance
![Model Performance](ML_Capstone/screenshots/model-performance.png)

## Project Structure

```text
Nile-Connect/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── billing_model_bundle.joblib
│   ├── churn_model_bundle.joblib
│   └── segmentation_bundle.joblib
│
├── frontend/
│   └── src/
│
├── ML_Capstone/
│   ├── datasets/
│   ├── docs/
│   ├── notebooks/
│   └── screenshots/
│
├── .gitignore
└── README.md
```

## Installation & Usage

### 1. Clone the Repository

```bash
git clone https://github.com/mf9394825-2004/Nile-Connect.git
cd Nile-Connect
```

### 2. Run the Backend

Open a terminal:

```bash
cd backend
```

Activate your Python environment and install the project's required dependencies.

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

API Health Check:

```text
http://127.0.0.1:8000/health
```

### 3. Run the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## Future Improvements

- Advanced customer behavior prediction.
- Improved churn detection and retention strategies.
- More personalized service recommendations.
- Continuous model evaluation and retraining.
- Integration with real-time telecom data.

## Author

**Mohamed Fathy**

Computer Science Student | AI & Machine Learning Enthusiast

GitHub: [mf9394825-2004](https://github.com/mf9394825-2004)
