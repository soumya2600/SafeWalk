# SafeWalk - Campus Safety Route Planner

SafeWalk is a web application designed to help users (especially students) find the safest routes across their campus and city. By analyzing reported risk points and cross-referencing them with mapping data, SafeWalk provides an intuitive map interface comparing the "Fastest" vs. "Safest" routes, along with live risk scores and nearby emergency resources.

## Features

- **Route Safety Comparison:** Choose between the fastest route and the safest route.
- **Risk Calculation:** Dynamic scoring of routes based on known risk points (e.g., crime, accidents, dark areas) fetched from the backend.
- **Interactive Map Integration:** Embedded Google Maps interface showing paths between your start and end destinations.
- **Report Risk Points:** Users can report new risk areas with coordinates, risk type, and weight.
- **Nearest Police Stations:** Automatically displays nearby police stations with estimated times of arrival (ETA) and a one-click call button.
- **No Login Required:** Core features are accessible without requiring user authentication, ensuring immediate utility during emergencies.

## Tech Stack

### Frontend
- **Framework:** React 19 + Vite
- **Styling:** Tailwind CSS 4
- **Language:** TypeScript
- **Maps:** Google Maps Embed API

### Backend
- **Environment:** Node.js (v18+)
- **Framework:** Express.js
- **Architecture:** Modular routes and controllers

## Project Structure

```text
safewalk/
├── backend/                  # Express.js server
│   ├── controllers/          # Request handlers (riskController.js, policeController.js)
│   ├── routes/               # API endpoints
│   ├── utils/                # Helper functions (distance calc, data store)
│   ├── server.js             # Main entry point
│   └── package.json
└── frontend/                 # React frontend
    ├── src/
    │   ├── App.tsx           # Main application logic and UI
    │   ├── index.css         # Tailwind directives
    │   └── main.tsx          # React DOM render entry
    ├── vite.config.ts        # Vite configuration
    ├── package.json
    └── tailwind.config.js
```

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.0 or higher)
- npm or yarn

### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   - Copy `.env.example` to `.env` (if available) or create a `.env` file.
   - Configure the necessary variables (like `PORT=5000`).
4. Start the backend server:
   ```bash
   npm run dev
   ```
   *The server typically runs on port 5000.*

### 2. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   - Create a `.env.local` file.
   - Add your Google Maps API key and backend URL:
     ```env
     VITE_GOOGLE_MAPS_API_KEY=your_api_key_here
     VITE_BACKEND_URL=http://localhost:5000
     ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   *The frontend will typically be accessible at `http://localhost:5173`.*

## API Endpoints

- `GET /risk-data`: Fetch all active risk points.
- `POST /add-risk`: Report a new risk point (requires latitude, longitude, type, and weight).
- `POST /calculate-risk`: Calculate the total risk score for a given route (requires an array of route coordinates).
- `GET /nearest-police`: Retrieve a list of nearby police stations based on location data.

## Future Enhancements
- Integration with external routing APIs (e.g., Google Maps Directions API) for real-time dynamic route generation.
- User accounts for saving favorite routes, emergency SOS contacts, and location history.
- Real-time location tracking for a "follow me" feature.
