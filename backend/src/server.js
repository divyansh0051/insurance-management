import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';

// Import Routes
import authRoutes from './routes/auth.js';
import customerRoutes from './routes/customers.js';
import policyRoutes from './routes/policies.js';
import premiumRoutes from './routes/premiums.js';
import claimRoutes from './routes/claims.js';
import documentRoutes from './routes/documents.js';
import reportRoutes from './routes/reports.js';
import agentRoutes from './routes/agents.js';
import paymentRoutes from './routes/payments.js';

// Import error handler
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security Middlewares
app.use(helmet({
  crossOriginResourcePolicy: false // Allows downloading files from backend server directories
}));
app.use(cors());

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve absolute upload path (static directory for dev, even though download endpoint is safer)
app.use('/uploads', express.static(path.resolve('uploads')));

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/policies', policyRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/claims', claimRoutes);
app.use('/api/premiums', premiumRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/reports', reportRoutes);

// Health Check
app.get('/health', (req, res) => {
  res.json({ success: true, message: 'Insurance core engine up and running' });
});

// Serve 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'API Route Not Found', errors: null });
});

// Centralized Error Handler
app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Insurance backend core listening on http://localhost:${PORT}`);
});
