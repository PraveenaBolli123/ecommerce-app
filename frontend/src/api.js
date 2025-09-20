import axios from 'axios';
const API_BASE = process.env.REACT_APP_API_BASE || 'http://your-ec2-public-ip:3000/api';
export const api = axios.create({
  baseURL: API_BASE,
  timeout: 5000
});
