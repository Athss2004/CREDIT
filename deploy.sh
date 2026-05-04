#!/bin/bash

echo "🚀 Preparing Micro-Credit App for deployment..."

# Check if .env exists
if [ ! -f "server/.env" ]; then
    echo "❌ server/.env file not found!"
    echo "Please copy server/.env.example to server/.env and configure your environment variables."
    exit 1
fi

# Install dependencies and build
echo "📦 Installing dependencies and building..."
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Build completed successfully!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Push your code to GitHub"
    echo "2. Connect your repository to Render"
    echo "3. Set up your MongoDB Atlas database"
    echo "4. Configure environment variables in Render:"
    echo "   - NODE_ENV=production"
    echo "   - MONGODB_URI=your_mongodb_atlas_connection_string"
    echo "5. Deploy!"
    echo ""
    echo "🌐 Your app will be available at: https://your-app-name.onrender.com"
else
    echo "❌ Build failed!"
    exit 1
fi