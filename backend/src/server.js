require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const PORT = process.env.PORT || 5001;
connectDB()
.then(() =>  app.listen(PORT, () =>  console.log(`API running at http://localhost:${PORT}`)))
.catch(err => 
    {
         console.error('Database connection failed:', err.message); 
         process.exit(1);
    });
