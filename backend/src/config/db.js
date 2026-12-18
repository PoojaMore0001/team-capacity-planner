const dns = require('node:dns');
const mongoose = require('mongoose');

// Use public DNS resolvers for Atlas SRV records when the local resolver
// returns a response that Node rejects with querySrv EBADRESP.
dns.setServers(['1.1.1.1', '8.8.8.8']);

async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected');
}
module.exports = connectDB;
