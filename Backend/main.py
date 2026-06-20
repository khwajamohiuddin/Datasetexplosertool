from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

df = None

@app.get("/")
def home():
    return {"message": "Dataset Explorer Backend Running"}

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    global df

    if file.filename.endswith(".csv"):
        df = pd.read_csv(file.file)

    elif file.filename.endswith(".xlsx"):
        df = pd.read_excel(file.file)

    else:
        return {"error": "Unsupported file"}

    return {
        "rows": df.shape[0],
        "columns": df.shape[1],
        "missing_values": int(df.isnull().sum().sum()),
        "duplicates": int(df.duplicated().sum())
    }


@app.get("/preview")
def preview():
    global df

    if df is None:
        return {"error": "Upload a dataset first"}

    return df.head(10).to_dict(orient="records")


@app.get("/summary")
def summary():
    global df

    if df is None:
        return {"error": "Upload a dataset first"}

    return df.describe(include='all').fillna("").to_dict()


@app.get("/missing")
def missing():
    global df

    if df is None:
        return {"error": "Upload a dataset first"}

    return df.isnull().sum().to_dict()


@app.get("/duplicates")
def duplicates():
    global df

    if df is None:
        return {"error": "Upload a dataset first"}

    return {"duplicates": int(df.duplicated().sum())}