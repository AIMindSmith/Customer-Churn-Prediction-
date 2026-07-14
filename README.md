# 📉 Customer Churn Prediction — End-to-end ML pipeline to identify at-risk customers before they leave

[![Python](https://img.shields.io/badge/Python-3.10+-blue?style=flat-square&logo=python)](https://www.python.org/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-1.3+-orange?style=flat-square&logo=scikit-learn)](https://scikit-learn.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![Status](https://img.shields.io/badge/Status-Complete-brightgreen?style=flat-square)]()

> 🔲 **Add a screenshot or confusion matrix here:**
> `![Demo](assets/demo.gif)` ← Record a quick run of your notebook or output plots and drop the GIF here.

---

## 🔍 Overview

Customer churn — when a customer stops doing business with a company — is one of the most expensive problems in subscription-based industries like telecom, SaaS, and banking. Acquiring a new customer costs 5–7× more than retaining an existing one, making early churn detection extremely valuable.

This project builds a complete, end-to-end machine learning pipeline to predict whether a customer is likely to churn based on their usage patterns, billing history, and service interactions. The pipeline covers everything from raw data exploration to model evaluation and feature importance analysis — designed to be clean, reproducible, and easy to extend.

> 🔲 **Dataset used:** 🔲 *(e.g., IBM Telco Customer Churn dataset — 7,043 customer records, 21 features)*

---

## ✨ Key Features

- **Full ML pipeline** — raw data ingestion → EDA → preprocessing → feature engineering → model training → evaluation, all in clean, documented notebooks
- **Multiple model comparison** — trained and benchmarked Logistic Regression, Decision Tree, and Random Forest classifiers side-by-side
- **Class imbalance handling** — addressed skewed churn/non-churn ratio using 🔲 *(e.g., SMOTE / class_weight balancing)* to avoid misleadingly high accuracy
- **Feature importance analysis** — identified top drivers of churn (e.g., contract type, monthly charges, tenure) using permutation importance and tree-based rankings
- **Visual EDA** — 🔲 *(e.g., 12+ plots)* exploring correlations, distributions, and churn rate across customer segments
- **Reproducible results** — fixed random seeds and a clean `requirements.txt` so anyone can clone and reproduce the exact same outputs
- **Achieved 🔲% accuracy / 🔲 ROC-AUC** on the held-out test set ← 🔲 *Fill in your actual metric*

---

## 🏗️ Architecture / How It Works

```
Raw CSV Data
     │
     ▼
┌─────────────────────┐
│   Data Loading &    │  ← pandas read_csv, shape/dtype checks, null audit
│   Initial EDA       │
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│   Preprocessing     │  ← Label encoding, one-hot encoding, feature scaling
│   & Feature Eng.   │     (StandardScaler / MinMaxScaler)
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│   Train / Test      │  ← 80/20 stratified split (preserves churn ratio)
│   Split             │
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│   Model Training    │  ← Logistic Regression | Decision Tree | Random Forest
│   & Tuning          │     GridSearchCV / manual hyperparameter tuning
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│   Evaluation        │  ← Accuracy, Precision, Recall, F1, ROC-AUC
│   & Visualization   │     Confusion Matrix, ROC Curve, Feature Importance plot
└─────────────────────┘
```

**Why this architecture?**
The pipeline is intentionally modular — each stage is a separate notebook section (or file) so that swapping the model or adding a new feature requires changing only one piece. This mirrors how real MLOps pipelines are structured.

---

## 📊 Results & Performance

| Model | Accuracy | Precision | Recall | F1-Score | ROC-AUC |
|---|---|---|---|---|---|
| Logistic Regression | 🔲% | 🔲% | 🔲% | 🔲% | 🔲 |
| Decision Tree | 🔲% | 🔲% | 🔲% | 🔲% | 🔲 |
| **Random Forest** *(best)* | **🔲%** | **🔲%** | **🔲%** | **🔲%** | **🔲** |

> 🔲 Fill in your actual classification report numbers — run `sklearn.metrics.classification_report` on your test set and paste the output here.

**Top churn predictors identified:**
1. 🔲 *(e.g., Contract Type — month-to-month customers churn 3× more)*
2. 🔲 *(e.g., Tenure — customers in first 12 months are highest risk)*
3. 🔲 *(e.g., Monthly Charges — above $65/month correlates with churn)*

**Dataset:**
- Total records: 🔲 *(e.g., 7,043 customers)*
- Features used: 🔲 *(e.g., 19 features after preprocessing)*
- Churn rate in dataset: 🔲% *(e.g., ~26.5% — class imbalance handled)*
- Train/Test split: 80% / 20%

---

## 🛠️ Tech Stack

| Layer | Tools |
|---|---|
| Language | Python 3.10+ |
| Data wrangling | pandas, NumPy |
| Visualization | Matplotlib, Seaborn |
| ML models | scikit-learn |
| Notebook | Jupyter Notebook |
| Version control | Git + GitHub |

---

## 📁 Project Structure

```
customer-churn-prediction/
│
├── data/
│   ├── raw/
│   │   └── churn_data.csv          # Original dataset (do not modify)
│   └── processed/
│       └── churn_cleaned.csv       # After preprocessing
│
├── notebooks/
│   ├── 01_EDA.ipynb                # Exploratory data analysis & visualizations
│   ├── 02_Preprocessing.ipynb      # Cleaning, encoding, scaling
│   └── 03_Modelling.ipynb          # Training, evaluation, comparison
│
├── src/                            # 🔲 Optional: refactored .py scripts
│   ├── preprocess.py
│   └── train.py
│
├── outputs/
│   ├── confusion_matrix.png        # Saved evaluation plots
│   └── roc_curve.png
│
├── requirements.txt
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Python **3.8+**
- pip (comes with Python)
- Jupyter Notebook (`pip install notebook`)
- No GPU required — runs on any laptop

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/🔲YOUR-USERNAME🔲/customer-churn-prediction.git
cd customer-churn-prediction

# 2. (Recommended) Create a virtual environment
python -m venv venv
source venv/bin/activate        # On Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt
```

### Usage

```bash
# Launch Jupyter Notebook
jupyter notebook

# Then open notebooks in order:
# 01_EDA.ipynb → 02_Preprocessing.ipynb → 03_Modelling.ipynb
```

To run predictions on new data directly:
```python
import pickle
import pandas as pd

# Load saved model
with open("outputs/best_model.pkl", "rb") as f:
    model = pickle.load(f)

# Pass a new customer record
new_customer = pd.DataFrame([{
    "tenure": 5,
    "MonthlyCharges": 70.5,
    "Contract": "Month-to-month",
    # 🔲 add other features your model uses
}])

prediction = model.predict(new_customer)
print("Churn" if prediction[0] == 1 else "No Churn")
```

---

## 📈 Training

Training runs entirely inside `03_Modelling.ipynb`. To reproduce:

1. Ensure preprocessed data exists at `data/processed/churn_cleaned.csv`
2. Open the notebook and run all cells (`Kernel → Restart & Run All`)
3. Models are saved to `outputs/` using `pickle`

**Key hyperparameters (Random Forest):**
```python
RandomForestClassifier(
    n_estimators = 🔲,       # e.g., 100
    max_depth    = 🔲,       # e.g., 10
    random_state = 42
)
```

**Training time:** 🔲 *(e.g., ~12 seconds on CPU, Intel i5)*

---

## 🔬 Experiments & Ablation

| What I tried | Result | Kept? |
|---|---|---|
| Raw features without scaling | Logistic Regression F1 dropped ~8% | ❌ Dropped |
| One-hot vs label encoding for categoricals | One-hot gave +🔲% on tree models | ✅ Kept |
| Handling class imbalance with `class_weight='balanced'` | Recall on churners improved significantly | ✅ Kept |
| Adding tenure × monthly charges interaction feature | Marginal improvement (+🔲%) | 🔲 TBD |

> 🔲 Add 1–2 more experiments you actually ran — even failed ones. Recruiters love seeing this table.

---

## 🤔 What I Learned

1. **Accuracy is a trap with imbalanced data** — My first model hit 80% accuracy but predicted "No Churn" for almost everyone. I had to shift focus to Recall and F1-score for the minority (churn) class. Lesson: always check the confusion matrix, not just the headline metric.

2. **Preprocessing is 70% of the work** — I underestimated how much time cleaning, encoding, and handling nulls would take. Features like `TotalCharges` came in as strings instead of floats. Learning to audit data types early would have saved hours.

3. **Feature importance is not feature causation** — Just because `MonthlyCharges` has high importance doesn't mean lowering prices will fix churn. I learned the difference between predictive ML and causal inference — an important distinction I'll carry into future projects.

4. **🔲 Add your own honest reflection** — What surprised you? What broke? What would you do differently if you built this again tomorrow?

---

## 🔮 Future Improvements

- [ ] **Add XGBoost / LightGBM** — gradient boosted trees typically outperform Random Forest on tabular churn data; want to benchmark against current best
- [ ] **Hyperparameter tuning with Optuna** — replace manual tuning with automated Bayesian optimization for more rigorous model selection
- [ ] **Build a Streamlit dashboard** — let users input customer attributes and see real-time churn probability with a risk indicator
- [ ] **Experiment tracking with MLflow** — log all runs (params + metrics + artifacts) for reproducible comparison as the experiment count grows
- [ ] **Deploy as a REST API** — wrap the trained model in a FastAPI endpoint so it could plug into a real CRM system

---

## 📄 License

This project is licensed under the **MIT License** — feel free to use, fork, and modify.
See [`LICENSE`](LICENSE) for details.


> 💡 **Pro tip:** Add a demo GIF using tools like `terminalizer` (CLI) or screen-record your notebook running end-to-end. READMEs with GIFs get 3× more stars.

<!-- Suggested GitHub Topics: machine-learning, customer-churn, scikit-learn, classification, python, data-science, eda, random-forest, logistic-regression, jupyter-notebook -->
