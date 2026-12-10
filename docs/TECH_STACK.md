# Technology stack

The frontend uses Next.js 16 App Router, TypeScript, React, Tailwind 4, Inter, Lucide, Motion, TanStack Table and Query, React Hook Form, Zod and Supabase SSR's browser client. The workbench uses native form controls and locally styled components.

The API uses Python 3.12, FastAPI, pydantic-settings, SQLAlchemy 2 and psycopg 3. Indexed PostgreSQL retrieval narrows candidates. RapidFuzz builds similarity features. Scikit-learn trains offline. Inference uses the exported coefficients directly.

Document adapters use pdfplumber, pypdfium2, Pillow, Tesseract, Azure Document Intelligence, openpyxl, extract-msg, defusedxml and Python's email package. A lightweight spaCy EntityRuler recognizes instrument names in unlabelled text. LangGraph runs a bounded investigation. Google GenAI is optional. ReportLab generates confirmation and report PDFs.

Exact installs are recorded in `frontend/package-lock.json`, `backend/requirements.txt` (Linux deployment) and `backend/requirements-dev.txt` (Windows development). The OCR binary comes from the container distribution.

