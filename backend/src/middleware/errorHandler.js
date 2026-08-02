import { ZodError } from 'zod';

export const errorHandler = (err, req, res, next) => {
  console.error('Error occurred:', err);

  // If Zod Validation Error
  if (err instanceof ZodError) {
    const formattedErrors = err.errors.reduce((acc, curr) => {
      acc[curr.path.join('.')] = curr.message;
      return acc;
    }, {});
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors
    });
  }

  // Handle generic JWT or unauthorized errors
  if (err.name === 'UnauthorizedError' || err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token.',
      errors: null
    });
  }

  // Prisma unique constraint violation
  if (err.code === 'P2002') {
    const field = err.meta?.target?.[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists.`,
      errors: null
    });
  }

  // General error fallback
  const status = err.status || 500;
  return res.status(status).json({
    success: false,
    message: err.message || 'An unexpected server error occurred.',
    errors: null
  });
};
