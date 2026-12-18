
# Team Capacity Planner

Simple MERN project for managing members, projects, leaves and daily allocations.

## Setup

Requirements:

- Node.js 20+
- MongoDB Atlas
- npm

Put your Atlas connection string in `backend/.env`:

```env
PORT=5001
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/team_capacity_planner?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
```

In MongoDB Atlas, create a database user and allow your current IP address.

## Run backend

```bash
cd backend
npm install
npm run seed
npm run dev
```

Backend: `http://localhost:5001`

## Run frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open: `http://localhost:5173`

## Main files

```text
backend/src/routes/api.js              API routes
backend/src/services/allocationService.js  allocation rules
backend/src/utils/dateUtils.js         date and weekday rules
backend/src/seed.js                    sample data
frontend/src/App.jsx                   main screen
frontend/src/components/WeeklyGrid.jsx weekly grid
frontend/src/components/AllocationForm.jsx allocation form
```

## Rules

- Monday-Friday are working days.
- Leave day capacity is zero.
- Allocation dates include start and end dates.
- Overbooking returns HTTP `409` with conflict details.
- The seed command clears the development data before adding sample data.
