const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.log('MongoDB Connection Error:', err));

// User Model
const userSchema = new mongoose.Schema({
    username: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: String,
    dob: String,
    country: String,
    fname: String,
    lname: String,
    address: String
});
const User = mongoose.model('User', userSchema);

// Product Model
const productSchema = new mongoose.Schema({
    name: String,
    price: Number,
    image: String,
    category: String,
    rating: Number
});
const Product = mongoose.model('Product', productSchema);

// Auth Routes
app.post('/api/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ username, email, password: hashedPassword });
        await newUser.save();
        res.status(201).json({ message: 'User registered successfully' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ error: 'User not found' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
        res.json({ token, user: { 
            username: user.username, 
            email: user.email,
            phone: user.phone,
            dob: user.dob,
            country: user.country,
            fname: user.fname,
            lname: user.lname,
            address: user.address
        } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/update-profile', async (req, res) => {
    try {
        const { email, phone, dob, country, fname, lname, address } = req.body;
        const user = await User.findOneAndUpdate(
            { email },
            { phone, dob, country, fname, lname, address },
            { new: true }
        );
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json({ message: 'Profile updated', user: {
            username: user.username,
            email: user.email,
            phone: user.phone,
            dob: user.dob,
            country: user.country,
            fname: user.fname,
            lname: user.lname,
            address: user.address
        } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Product Routes
app.get('/api/products', async (req, res) => {
    try {
        const products = await Product.find();
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Seed Products (Optional - for initial setup)
app.post('/api/seed', async (req, res) => {
    const products = [
        { name: "Red Printed T-Shirt", price: 300, image: "images/product-1.jpg", category: "T-Shirt", rating: 4 },
        { name: "Black Running Shoes", price: 799, image: "images/product-2.jpg", category: "Shoes", rating: 5 },
        { name: "Grey Training Pants", price: 699, image: "images/product-3.jpg", category: "Pants", rating: 4 },
        { name: "Blue Polo Shirt", price: 550, image: "images/product-4.jpg", category: "T-Shirt", rating: 5 }
    ];
    await Product.insertMany(products);
    res.json({ message: 'Products seeded' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
