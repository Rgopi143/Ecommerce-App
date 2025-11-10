# Ecommerce App

A full-stack ecommerce application built with React, TypeScript, Express, and MongoDB.

## Features

- 🛍️ Product catalog with 50+ products across 8 categories
- 🛒 Shopping cart functionality
- 💳 Multiple payment methods (Card, PayPal, Cash on Delivery)
- 👤 User authentication and profiles
- 📦 Order management
- ⭐ Wishlist functionality
- 🔍 Product search and filtering
- 📱 Responsive design

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Backend**: Node.js, Express
- **Database**: MongoDB
- **Authentication**: JWT

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd "Ecommerce App/project"
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp .env.example .env
```

Edit `.env` file with your configuration:
```
MONGODB_URI=mongodb://localhost:27017/
DB_NAME=ecommerce
JWT_SECRET=your-secret-key
PORT=3001
```

4. Seed the database
```bash
npm run seed
```

5. Start the development servers

Terminal 1 - Backend:
```bash
npm run dev:server
```

Terminal 2 - Frontend:
```bash
npm run dev
```

Or run both together:
```bash
npm run dev:all
```

6. Open your browser
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

## Project Structure

```
project/
├── server/           # Backend server
│   ├── index.js     # Express server
│   └── seed.js      # Database seeding script
├── src/             # Frontend source
│   ├── components/  # React components
│   ├── pages/       # Page components
│   ├── contexts/    # React contexts
│   └── lib/         # Utilities and API client
└── public/          # Static assets
```

## API Endpoints

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:slug` - Get product by slug
- `GET /api/products/:productId/reviews` - Get product reviews

### Categories
- `GET /api/categories` - Get all categories

### Cart
- `GET /api/cart` - Get user cart (requires auth)
- `POST /api/cart` - Add item to cart (requires auth)
- `PUT /api/cart/:id` - Update cart item (requires auth)
- `DELETE /api/cart/:id` - Remove cart item (requires auth)

### Orders
- `GET /api/orders` - Get user orders (requires auth)
- `POST /api/orders` - Create order (requires auth)

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/signin` - Login user

## Deployment

### Render.com

1. Push your code to GitHub
2. Create a new Web Service on Render
3. Connect your GitHub repository
4. Configure environment variables:
   - `MONGODB_URI` - Your MongoDB connection string
   - `DB_NAME` - Database name (default: ecommerce)
   - `JWT_SECRET` - Secret key for JWT tokens
   - `PORT` - Port number (Render sets this automatically)
5. Set build command: `npm install`
6. Set start command: `npm start`

### Environment Variables for Production

```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
DB_NAME=ecommerce
JWT_SECRET=your-production-secret-key
NODE_ENV=production
VITE_API_URL=https://your-api-url.onrender.com/api
```

## Database Seeding

To populate the database with sample data:

```bash
npm run seed
```

This will create:
- 8 categories
- 50 products across all categories

## License

MIT

