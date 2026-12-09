# API Overview (Stage 1)

## 1. Backend API (`Matrimonial.Api`)

- **Base URL (HTTPS dev):** `https://localhost:7155`
- **Base URL (HTTP dev):** `http://localhost:5015`
- **Swagger UI (Development):** `/swagger`

### Health Endpoint

- **Method & Path:** `GET /api/v1/health`
- **Auth:** Anonymous
- **Response (`200 OK`):**
  ```json
  {
    "status": "healthy",
    "application": "MatrimonialApp"
  }
  ```

## 2. AI Service (`matrimonial-ai`)

- **Base URL:** `http://localhost:8000`
- **OpenAPI Docs:** `/docs`

### Health Endpoint

- **Method & Path:** `GET /health`
- **Auth:** Internal service
- **Response (`200 OK`):**
  ```json
  {
    "status": "healthy",
    "service": "matrimonial-ai"
  }
  ```
