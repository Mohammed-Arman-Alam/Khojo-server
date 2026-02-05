const express = require('express');
const cors = require('cors');
const admin = require("firebase-admin");
const app = express();
const port = process.env.PORT || 3000;
require('dotenv').config()

const decoded = Buffer.from(process.env.FB_SECURITY_KEY, 'base64').toString('utf8')
const serviceAccount = JSON.parse(decoded);

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

app.use(cors({
  origin: "https://khojo-75ae6.web.app",
  credentials: true
}));
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_NAME}:${process.env.DB_PASS}@cluster0.jgws5o6.mongodb.net/?appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


const verityToken = async(req, res, next)=>{
 const authHeader = req.headers?.authorization;
 if(!authHeader || !authHeader.startsWith('Bearer ')){
  return res.status(401).send({message:'unauthorized access'})
 }
 const token = authHeader.split(' ')[1];
 try{
  const decoded = await admin.auth().verifyIdToken(token);
  req.decoded = decoded;
  next();
 }
 catch(error){
  return res.status(401).send({message:'unauthorized access'})
 }
}
const verifyEmail = async (req, res, next) => {
  if(req.query.email !== req.decoded.email){
        return res.status(403).send({message: 'forbidden access'})
    }
  next();  
}

async function run() {
  try {
    await client.connect();
    const addedItemsCollection = client.db('Khojo').collection('addedItems');
    const recoveredIyemsCollection = client.db('Khojo').collection('recoveredItems');
    app.get('/lost-found', async(req, res)=>{
        const result = await addedItemsCollection.find().toArray();
        res.send(result);
    })
    app.get('/myItems',verityToken, verifyEmail, async(req,res)=>{
      const email = req.query.email;
      const result = await addedItemsCollection.find({email}).toArray();
      res.send(result);
    })
    app.delete('/lost-found/:id', verityToken, async(req, res)=>{
       const id = req.params.id;
       const query = {_id: new ObjectId(id)}
       const result = await addedItemsCollection.deleteOne(query);
       res.send(result);
    })
    app.patch('/lost-found/:id',verityToken, async(req, res)=>{
      const id = req.params.id;
      const updatedData = req.body;
      const filter ={_id: new ObjectId(id)};
      const updatedDoc = {$set: updatedData};
      const result = await addedItemsCollection.updateOne(filter, updatedDoc);
      res.send(result);
    })

    app.get('/lost-found/lost', async(req, res)=>{
        const result = await addedItemsCollection.find({postType: 'Lost'}).toArray();
        res.send(result);
    })
    app.get('/details/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) }
      const result = await addedItemsCollection.findOne(query);
      res.send(result)
    });
    app.get('/lost-found/found', async(req, res)=>{
        const result = await addedItemsCollection.find({postType: 'Found'}).toArray();
        res.send(result);
    })
    app.post('/lost-found',verityToken, async(req,res)=>{
      const addedItem = req.body;
      const result = await addedItemsCollection.insertOne(addedItem);
      res.send(result);
    })
    app.get('/recoveredItems',verityToken, async(req,res)=>{
      const result = await recoveredIyemsCollection.find().toArray();
      res.send(result);
    })
    app.post('/recoveredItems',verityToken, async(req, res)=>{
      const recoveredItem = req.body;
      const result = await recoveredIyemsCollection.insertOne(recoveredItem);
      res.send(result);
    })

    // await client.db("admin").command({ ping: 1 });
    // console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
  }
}
run().catch(console.dir);
app.get('/', (req, res) => {
  res.send('Khojo backend is runningd')
})

app.listen(port, () => {
  console.log(`Server is running at ${port}`)
})