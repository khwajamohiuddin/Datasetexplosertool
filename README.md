# 📊 Dataset Explorer & Visualization Tool

An interactive web application for exploring and analyzing CSV and Excel datasets. Built using **React + Vite** for the frontend and **FastAPI + Pandas** for the backend.

---

## 🚀 Features

- 📁 Upload CSV and Excel files
- 👀 Preview dataset records
- 📈 Dataset statistics
- 🔍 Detect missing values
- 🗑 Detect duplicate rows
- 🧹 Data cleaning options
- 📊 Interactive dashboard
- ⚡ FastAPI backend
- 🎨 Modern React UI

---

## 🛠 Tech Stack

### Frontend
- React
- Vite
- TypeScript
- Tailwind CSS
- TanStack Router

### Backend
- FastAPI
- Pandas
- NumPy
- OpenPyXL
- Uvicorn

---

## 📂 Project Structure

```
DatasetExplorerTool
│
├── frontend
│   ├── src
│   ├── package.json
│   └── vite.config.ts
│
├── backend
│   ├── main.py
│   └── requirements.txt
│
└── README.md
```

---

## ⚙️ Installation

### Clone Repository

```bash
git clone https://github.com/yourusername/DatasetExplorerTool.git
cd DatasetExplorerTool
```

---

# Backend Setup

Navigate to backend:

```bash
cd backend
```

Install dependencies:

```bash
py -m pip install fastapi uvicorn pandas numpy openpyxl python-multipart
```

Run backend:

```bash
py -m uvicorn main:app --reload
```

Backend runs at:

```
http://127.0.0.1:8000
```

---

# Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Run frontend:

```bash
npm run dev
```

Frontend runs at:

```
http://localhost:8080
```

---

## API Endpoints

### Home

```http
GET /
```

Returns:

```json
{
  "message": "Dataset Explorer Backend Running"
}
```

### Upload Dataset

```http
POST /upload
```

Upload CSV or Excel files.

---

### Preview Dataset

```http
GET /preview
```

Returns first few rows of the dataset.

---

### Summary

```http
GET /summary
```

Returns dataset statistics.

---

### Missing Values

```http
GET /missing
```

Returns missing values information.

---

### Duplicate Rows

```http
GET /duplicates
```

Returns duplicate row count.

---

## Example Workflow

1. Start backend server.
2. Start frontend server.
3. Open browser.
4. Upload a CSV or Excel file.
5. Explore the dataset.
6. Analyze missing values and duplicates.
7. Visualize insights.

---

## Sample Dataset

Supported formats:

- CSV (.csv)
- Excel (.xlsx)

---

## Future Improvements

- Correlation Heatmap
- More Charts
- Data Export
- Feature Engineering
- Machine Learning Integration
- User Authentication

---

## Author

**Khwaja Mohiuddin**

GitHub: https://github.com/yourusername

LinkedIn: https://linkedin.com/in/yourprofile

---

## License

This project is for educational and portfolio purposes.