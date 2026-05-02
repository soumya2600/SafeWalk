# SafeWalk Backend

This is the Node.js backend for the SafeWalk – Personal Safety Navigator project.

## Features

- Express server running on port `5000`
- CORS enabled for frontend access from `http://localhost:3000`
- In-memory + JSON file storage for risk zone data
- REST endpoints:
  - `GET /risk-data` — return all stored risk points
  - `POST /add-risk` — add a new risk point
  - `POST /calculate-risk` — calculate a risk score for a route
  - `GET /nearest-police` — lookup nearby police stations with Google Places API
- Haversine distance utility for proximity checks
- Input validation, error handling, and JSON responses

## Setup

1. Install dependencies:

```bash
cd backend
npm install
```

2. Set the Google Places API key in your environment:

```bash
set GOOGLE_PLACES_API_KEY=YOUR_API_KEY
```

3. Start the server:

```bash
npm start
```

The backend will listen on `http://localhost:5000`.

## Example frontend usage

- `GET http://localhost:5000/risk-data`
- `POST http://localhost:5000/add-risk`
- `POST http://localhost:5000/calculate-risk`
- `GET http://localhost:5000/nearest-police?latitude=20.27&longitude=85.83`

## Notes

- If `GOOGLE_PLACES_API_KEY` is not configured, `/nearest-police` will return an error.
- Risk points persist in `backend/data/riskData.json`.
