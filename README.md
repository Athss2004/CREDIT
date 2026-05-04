# Micro-Credit Application

A full-stack credit evaluation application built with React (frontend) and Node.js/Express (backend) with MongoDB.

## Features

- Credit application form with validation
- EMI calculator
- Credit scoring engine
- MongoDB integration for data persistence

## Local Development

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or Atlas)

### Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   npm run install-all
   ```

3. Set up environment variables:
   ```bash
   cp server/.env.example server/.env
   # Edit server/.env with your MongoDB connection string
   ```

4. Start development servers:
   ```bash
   npm run dev
   ```

   This will start both client (http://localhost:5173) and server (http://localhost:5000)

## Production Deployment on Render

### Option 1: Using Render Dashboard

1. **Connect your repository** to Render
2. **Create a new Web Service** with these settings:
   - **Runtime**: Node
   - **Root Directory**: `server` (important!)
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`

3. **Environment Variables**:
   - `NODE_ENV`: `production`
   - `PORT`: (Render will set this automatically)
   - `MONGODB_URI`: Your MongoDB Atlas connection string

4. **Deploy**

### Option 2: Using render.yaml (Blueprint)

1. Connect your repository to Render
2. Use the `render.yaml` file in the root directory
3. Render will automatically configure the service based on the blueprint

### Database Setup

1. Create a MongoDB Atlas cluster (free tier available)
2. Get your connection string
3. Add it to your Render environment variables as `MONGODB_URI`

### Important Notes

- The application serves the React frontend from the Express backend in production
- Make sure your MongoDB Atlas IP whitelist includes `0.0.0.0/0` for Render
- The free tier on Render has some limitations on concurrent connections

## API Endpoints

- `GET /health` - Health check
- `POST /api/credit/apply` - Submit credit application
- `POST /api/credit/calculate-emi` - Calculate EMI
- `GET /api/credit/applications` - Get all applications (requires DB)

## Technologies Used

- **Frontend**: React, Redux Toolkit, Vite
- **Backend**: Node.js, Express, MongoDB, Mongoose
- **Validation**: Zod schemas
- **Deployment**: Render