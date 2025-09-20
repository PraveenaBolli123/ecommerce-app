const express = require('express');
const router = express.Router();
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, GetCommand, ScanCommand, PutCommand } = require('@aws-sdk/lib-dynamodb');
const AWS = require('aws-sdk');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');

const REGION = process.env.AWS_REGION || 'eu-central-1';
const TABLE = process.env.DYNAMODB_TABLE;
if (!TABLE) {
  console.error("DYNAMODB_TABLE env var is required");
}

const ddbClient = new DynamoDBClient({ region: REGION });
const ddbDoc = DynamoDBDocumentClient.from(ddbClient);

// configure multer (in-memory)
const upload = multer({ storage: multer.memoryStorage() });

// S3 SDK (aws-sdk v2 for simple upload)
const s3 = new AWS.S3({ region: REGION });

// GET /api/products
router.get('/', async (req, res) => {
  try {
    const data = await ddbDoc.send(new ScanCommand({ TableName: TABLE }));
    res.json(data.Items || []);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  const id = req.params.id;
  try {
    const data = await ddbDoc.send(new GetCommand({ TableName: TABLE, Key: { ProductID: id } }));
    if (!data.Item) return res.status(404).json({ error: 'Product not found' });
    res.json(data.Item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// POST /api/products - multipart/form-data (image + json fields)
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const body = JSON.parse(req.body.metadata || '{}'); // expected metadata field as JSON
    const { name, description, price } = body;
    if (!name || !price) return res.status(400).json({ error: 'Missing fields' });

    const id = uuidv4();
    let imageUrl = null;

    if (req.file) {
      const key = `products/${id}/${req.file.originalname}`;
      await s3.upload({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
        ACL: 'public-read'
      }).promise();
      imageUrl = `https://${process.env.S3_BUCKET}.s3.${REGION}.amazonaws.com/${key}`;
    }

    const item = {
      ProductID: id,
      Name: name,
      Description: description || '',
      Price: Number(price),
      ImageURL: imageUrl,
      CreatedAt: new Date().toISOString()
    };

    await ddbDoc.send(new PutCommand({
      TableName: TABLE,
      Item: item
    }));

    res.status(201).json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

module.exports = router;
