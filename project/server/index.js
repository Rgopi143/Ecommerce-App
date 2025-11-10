import express from 'express';
import cors from 'cors';
import { MongoClient, ObjectId } from 'mongodb';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/';
const DB_NAME = process.env.DB_NAME || 'ecommerce';

let db;
let client;

async function connectDB() {
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    db = client.db(DB_NAME);
    console.log('✅ Connected to MongoDB');
    console.log(`📊 Database: ${DB_NAME}`);
    
    // Verify collections exist
    const collections = await db.listCollections().toArray();
    console.log(`📁 Collections found: ${collections.length}`);
    
    // Check product count
    const productCount = await db.collection('products').countDocuments();
    console.log(`📦 Products in database: ${productCount}`);
    
    // Check category count
    const categoryCount = await db.collection('categories').countDocuments();
    console.log(`📂 Categories in database: ${categoryCount}`);
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
}

// Auth middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// Routes

// Categories
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await db.collection('categories').find({}).sort({ name: 1 }).toArray();
    
    // Convert MongoDB _id to id for frontend compatibility
    const formattedCategories = categories.map((category) => ({
      ...category,
      id: category._id.toString(),
      _id: category._id.toString(), // Keep _id as string for compatibility
    }));
    
    res.json(formattedCategories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Products
app.get('/api/products', async (req, res) => {
  try {
    const {
      category_id,
      minPrice = 0,
      maxPrice = 100000,
      minRating = 0,
      search,
      sortBy = 'featured',
      limit,
    } = req.query;

    let query = {
      is_active: true,
      price: { $gte: Number(minPrice), $lte: Number(maxPrice) },
      rating: { $gte: Number(minRating) },
    };

    if (category_id) {
      query.category_id = new ObjectId(category_id);
    }

    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    let sort = {};
    switch (sortBy) {
      case 'price-asc':
        sort = { price: 1 };
        break;
      case 'price-desc':
        sort = { price: -1 };
        break;
      case 'rating':
        sort = { rating: -1 };
        break;
      case 'newest':
        sort = { created_at: -1 };
        break;
      default:
        sort = { is_featured: -1, created_at: -1 };
    }

    let cursor = db.collection('products').find(query).sort(sort);
    if (limit) {
      cursor = cursor.limit(Number(limit));
    }

    const products = await cursor.toArray();
    
    // Convert MongoDB _id to id for frontend compatibility
    const formattedProducts = products.map((product) => ({
      ...product,
      id: product._id.toString(),
      _id: product._id.toString(), // Keep _id as string for compatibility
      category_id: product.category_id ? product.category_id.toString() : null,
    }));
    
    res.json(formattedProducts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/products/:slug', async (req, res) => {
  try {
    const product = await db.collection('products').findOne({
      slug: req.params.slug,
      is_active: true,
    });
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Convert MongoDB _id to id for frontend compatibility
    const formattedProduct = {
      ...product,
      id: product._id.toString(),
      _id: product._id.toString(), // Keep _id as string for compatibility
      category_id: product.category_id ? product.category_id.toString() : null,
    };
    
    res.json(formattedProduct);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cart
app.get('/api/cart', authenticateToken, async (req, res) => {
  try {
    const cartItems = await db
      .collection('cart_items')
      .aggregate([
        { $match: { user_id: req.user.id } },
        {
          $lookup: {
            from: 'products',
            localField: 'product_id',
            foreignField: '_id',
            as: 'product',
          },
        },
        { $unwind: '$product' },
        {
          $project: {
            _id: 1,
            product_id: 1,
            quantity: 1,
            variant: 1,
            product: {
              id: '$product._id',
              name: '$product.name',
              price: '$product.price',
              images: '$product.images',
              stock: '$product.stock',
            },
          },
        },
      ])
      .toArray();

    // Convert _id to id for frontend compatibility
    const formatted = cartItems.map((item) => ({
      id: item._id.toString(),
      product_id: item.product_id.toString(),
      quantity: item.quantity,
      variant: item.variant,
      product: {
        id: item.product.id.toString(),
        ...item.product,
      },
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/cart', authenticateToken, async (req, res) => {
  try {
    const { product_id, quantity = 1, variant = {} } = req.body;

    const existingItem = await db.collection('cart_items').findOne({
      user_id: req.user.id,
      product_id: new ObjectId(product_id),
      variant: variant,
    });

    if (existingItem) {
      await db.collection('cart_items').updateOne(
        { _id: existingItem._id },
        { $set: { quantity: existingItem.quantity + quantity } }
      );
    } else {
      await db.collection('cart_items').insertOne({
        user_id: req.user.id,
        product_id: new ObjectId(product_id),
        quantity,
        variant,
        created_at: new Date(),
        updated_at: new Date(),
      });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/cart/:id', authenticateToken, async (req, res) => {
  try {
    await db.collection('cart_items').updateOne(
      { _id: new ObjectId(req.params.id), user_id: req.user.id },
      { $set: { quantity: req.body.quantity, updated_at: new Date() } }
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/cart/:id', authenticateToken, async (req, res) => {
  try {
    await db.collection('cart_items').deleteOne({
      _id: new ObjectId(req.params.id),
      user_id: req.user.id,
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Auth
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, full_name } = req.body;

    const existingUser = await db.collection('users').findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.collection('users').insertOne({
      email,
      password: hashedPassword,
      full_name: full_name || '',
      avatar_url: '',
      phone: '',
      is_admin: false,
      created_at: new Date(),
      updated_at: new Date(),
    });

    const token = jwt.sign(
      { id: result.insertedId.toString(), email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.json({ token, user: { id: result.insertedId.toString(), email, full_name } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/signin', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await db.collection('users').findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user._id.toString(), email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id.toString(),
        email: user.email,
        full_name: user.full_name,
        is_admin: user.is_admin,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Orders
app.post('/api/orders', authenticateToken, async (req, res) => {
  try {
    const { items, shipping_address, payment_method } = req.body;

    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = subtotal * 0.1;
    const shipping = subtotal > 500 ? 0 : 50;
    const total = subtotal + tax + shipping;

    const order = {
      user_id: req.user.id,
      order_number: `ORD-${Date.now()}`,
      status: 'pending',
      subtotal,
      shipping,
      tax,
      total,
      shipping_address,
      payment_method,
      payment_status: 'pending',
      created_at: new Date(),
      updated_at: new Date(),
    };

    const result = await db.collection('orders').insertOne(order);

    const orderItems = items.map((item) => ({
      order_id: result.insertedId,
      product_id: new ObjectId(item.product_id),
      quantity: item.quantity,
      price: item.price,
      variant: item.variant || {},
      created_at: new Date(),
    }));

    await db.collection('order_items').insertMany(orderItems);

    // Clear cart
    await db.collection('cart_items').deleteMany({ user_id: req.user.id });

    res.json({ success: true, order_id: result.insertedId.toString() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Orders
app.get('/api/orders', authenticateToken, async (req, res) => {
  try {
    const orders = await db
      .collection('orders')
      .find({ user_id: req.user.id })
      .sort({ created_at: -1 })
      .toArray();

    // Get order items for each order
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const orderItems = await db
          .collection('order_items')
          .aggregate([
            { $match: { order_id: order._id } },
            {
              $lookup: {
                from: 'products',
                localField: 'product_id',
                foreignField: '_id',
                as: 'product',
              },
            },
            { $unwind: '$product' },
            {
              $project: {
                _id: 1,
                product_id: 1,
                quantity: 1,
                price: 1,
                variant: 1,
                product: {
                  id: '$product._id',
                  name: '$product.name',
                  images: '$product.images',
                },
              },
            },
          ])
          .toArray();

        // Convert MongoDB _id to id for frontend compatibility
        const formattedOrder = {
          ...order,
          id: order._id.toString(),
          _id: order._id.toString(),
          items: orderItems.map((item) => ({
            ...item,
            id: item._id.toString(),
            _id: item._id.toString(),
            product_id: item.product_id.toString(),
            product: {
              ...item.product,
              id: item.product.id.toString(),
            },
          })),
        };

        return formattedOrder;
      })
    );

    res.json(ordersWithItems);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Wishlist
app.post('/api/wishlist', authenticateToken, async (req, res) => {
  try {
    await db.collection('wishlists').insertOne({
      user_id: req.user.id,
      product_id: new ObjectId(req.body.product_id),
      created_at: new Date(),
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reviews
app.get('/api/products/:productId/reviews', async (req, res) => {
  try {
    const reviews = await db
      .collection('reviews')
      .aggregate([
        { $match: { product_id: new ObjectId(req.params.productId) } },
        {
          $lookup: {
            from: 'users',
            localField: 'user_id',
            foreignField: '_id',
            as: 'user',
          },
        },
        { $unwind: '$user' },
        {
          $project: {
            _id: 1,
            rating: 1,
            title: 1,
            comment: 1,
            created_at: 1,
            profiles: {
              full_name: '$user.full_name',
              avatar_url: '$user.avatar_url',
            },
          },
        },
        { $sort: { created_at: -1 } },
        { $limit: 10 },
      ])
      .toArray();

    const formatted = reviews.map((review) => ({
      id: review._id.toString(),
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      created_at: review.created_at,
      profiles: review.profiles,
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin - Products
app.get('/api/admin/products', authenticateToken, async (req, res) => {
  try {
    const user = await db.collection('users').findOne({ _id: new ObjectId(req.user.id) });
    if (!user || !user.is_admin) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const products = await db
      .collection('products')
      .find({})
      .sort({ created_at: -1 })
      .toArray();

    const formatted = products.map((p) => ({
      id: p._id.toString(),
      ...p,
      _id: undefined,
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/products', authenticateToken, async (req, res) => {
  try {
    const user = await db.collection('users').findOne({ _id: new ObjectId(req.user.id) });
    if (!user || !user.is_admin) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const product = {
      ...req.body,
      category_id: req.body.category_id ? new ObjectId(req.body.category_id) : null,
      created_at: new Date(),
      updated_at: new Date(),
    };

    const result = await db.collection('products').insertOne(product);
    res.json({ id: result.insertedId.toString() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/products/:id', authenticateToken, async (req, res) => {
  try {
    const user = await db.collection('users').findOne({ _id: new ObjectId(req.user.id) });
    if (!user || !user.is_admin) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const update = { ...req.body, updated_at: new Date() };
    if (update.category_id) {
      update.category_id = new ObjectId(update.category_id);
    }

    await db.collection('products').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: update }
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/admin/products/:id', authenticateToken, async (req, res) => {
  try {
    const user = await db.collection('users').findOne({ _id: new ObjectId(req.user.id) });
    if (!user || !user.is_admin) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await db.collection('products').deleteOne({ _id: new ObjectId(req.params.id) });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Serve static files from Vite build in production
if (process.env.NODE_ENV === 'production') {
  import('path').then((path) => {
    import('url').then((url) => {
      const __filename = url.fileURLToPath(import.meta.url);
      const __dirname = path.dirname(__filename);
      app.use(express.static(path.join(__dirname, '../dist')));
      
      // Serve index.html for all routes (SPA fallback)
      app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../dist/index.html'));
      });
    });
  });
}

// Serve static files from Vite build in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../dist')));
  
  // Serve index.html for all routes (SPA fallback)
  app.get('*', (req, res) => {
    // Don't serve index.html for API routes
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'API endpoint not found' });
    }
    res.sendFile(path.join(__dirname, '../dist/index.html'));
  });
}

// Start server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    if (process.env.NODE_ENV === 'production') {
      console.log('Production mode: Serving static files from /dist');
    }
  });
});


