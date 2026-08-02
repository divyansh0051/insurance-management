import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Tesseract from 'tesseract.js';
import prisma from '../prisma/client.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

const uploadDir = 'uploads/documents';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Multer file filter (Only PDF, JPG, PNG)
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, JPG, JPEG, and PNG are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Helper to check folder access
const verifyCustomerAccess = async (req, res, customerId) => {
  if (req.user.role === 'CUSTOMER') {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId }
    });
    if (!customer || customer.userId !== req.user.id) {
      return false;
    }
  }
  return true;
};

// Regex-based parser for OCR text to extract name, dob and doc number
const parseIdentityOcrText = (text) => {
  // Multi-line searches
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  
  let name = '';
  let dob = '';
  let idNumber = '';

  // Standard searches
  const nameRegex = /(?:name|nom|full\s*name)[:\s]+([A-Za-z\s]+)/i;
  const dobRegex = /(?:dob|d\.o\.b|date\s*of\s*birth|birth|naissance)[:\s]+([\d\-\/]+)/i;
  const idRegex = /(?:id|document|passport|card|number|no|numéro)[:\s#]+([a-z0-9\-]+)/i;

  for (const line of lines) {
    const nameMatch = line.match(nameRegex);
    if (nameMatch && !name) name = nameMatch[1].trim();

    const dobMatch = line.match(dobRegex);
    if (dobMatch && !dob) dob = dobMatch[1].trim();

    const idMatch = line.match(idRegex);
    if (idMatch && !idNumber) idNumber = idMatch[1].trim();
  }

  // Fallbacks if keywords don't exist but we matches dates or numbers directly in small documents
  if (!dob) {
    const rawDateMatch = text.match(/\b\d{2}[\/\-]\d{2}[\/\-]\d{4}\b/) || text.match(/\b\d{4}[\/\-]\d{2}[\/\-]\d{2}\b/);
    if (rawDateMatch) dob = rawDateMatch[0];
  }

  // If name was still not found, check standard capitalised multi-word lines that might correspond to a name line
  if (!name && lines.length > 0) {
    // Try to find a capitalised line that looks like a name
    const nameCandidate = lines.find(l => /^[A-Z][a-z]+\s+[A-Z][a-z]+$/.test(l));
    if (nameCandidate) name = nameCandidate;
  }

  return { name, dob, idNumber };
};

// POST /customers/:id/documents - upload customer documents
router.post('/customers/:id/documents', authenticate, upload.single('document'), async (req, res, next) => {
  try {
    const customerId = req.params.id;
    
    // Auth guard check
    const hasAccess = await verifyCustomerAccess(req, res, customerId);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot upload files for another customer profile',
        errors: null
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a valid document file.',
        errors: null
      });
    }

    // Save to Database
    const dbDoc = await prisma.document.create({
      data: {
        customerId,
        fileName: req.file.originalname,
        filePath: req.file.path
      }
    });

    let ocrData = null;

    // Run Tesseract OCR if file is an image (jpg, jpeg, png)
    const isImage = ['image/jpeg', 'image/png', 'image/jpg'].includes(req.file.mimetype);
    if (isImage) {
      try {
        console.log(`Analyzing file for OCR: ${req.file.path}`);
        const result = await Tesseract.recognize(req.file.path, 'eng');
        const text = result.data.text;
        
        console.log('OCR Raw output:', text);
        const parsed = parseIdentityOcrText(text);
        
        ocrData = {
          rawText: text,
          extracted: parsed
        };
      } catch (ocrError) {
        console.error('OCR processing failed:', ocrError);
        // Do not fail the whole request just because OCR failed
      }
    }

    return res.status(201).json({
      success: true,
      data: {
        document: dbDoc,
        ocr: ocrData
      }
    });

  } catch (error) {
    next(error);
  }
});

// GET /customers/:id/documents - list customer documents
router.get('/customers/:id/documents', authenticate, async (req, res, next) => {
  try {
    const customerId = req.params.id;
    
    const hasAccess = await verifyCustomerAccess(req, res, customerId);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot access documents of another customer.',
        errors: null
      });
    }

    const documents = await prisma.document.findMany({
      where: { customerId },
      orderBy: { uploadedAt: 'desc' }
    });

    return res.json({
      success: true,
      data: documents
    });
  } catch (error) {
    next(error);
  }
});

// GET /documents/:id - download file
router.get('/documents/:id', authenticate, async (req, res, next) => {
  try {
    const document = await prisma.document.findUnique({
      where: { id: req.params.id },
      include: { customer: true }
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found',
        errors: null
      });
    }

    const hasAccess = await verifyCustomerAccess(req, res, document.customerId);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot access this file.',
        errors: null
      });
    }

    const resolvedPath = path.resolve(document.filePath);
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({
        success: false,
        message: 'Document file not found on disk storage.',
        errors: null
      });
    }

    return res.download(resolvedPath, document.fileName);
  } catch (error) {
    next(error);
  }
});

export default router;
