// Usage: node s3-upload.js path/to/image.jpg products/<id>/image.jpg
const AWS = require('aws-sdk');
const fs = require('fs');
require('dotenv').config();
const s3 = new AWS.S3({ region: process.env.AWS_REGION });

const filePath = process.argv[2];
const key = process.argv[3];

if (!filePath || !key) {
  console.error('Usage: node s3-upload.js <filePath> <s3-key>');
  process.exit(1);
}

const bucket = process.env.S3_BUCKET;
const body = fs.readFileSync(filePath);

s3.putObject({
  Bucket: bucket,
  Key: key,
  Body: body,
  ACL: 'public-read'
}, (err, data) => {
  if (err) return console.error('Upload failed', err);
  console.log(`Uploaded to https://${bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`);
});
