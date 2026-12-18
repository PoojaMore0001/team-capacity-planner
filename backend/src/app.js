const express = require('express');
const cors = require('cors');
const api = require('./routes/api');
const app = express();

app.use(cors(
  { origin: process.env.CLIENT_URL || 'http://localhost:5173' }
  ));

app.use(express.json());

// app.get('/api/health', (req,res)=>res.json({status:'ok'}));
app.use('/api', api);

app.use((err,req,res,next)=> {
   console.error(err);
  const status = err.status ||
   (err.name==='ValidationError'||err.name==='CastError'?400:500);
  res.status(status).json(
    {
      message:err.message || 'Internal server error.', ...(err.details?{conflicts:err.details}:{})
    });
});
module.exports=app;
