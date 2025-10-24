import { Request, Response, NextFunction } from 'express';

/**
 * Middleware to capture raw body for HMAC validation
 * Must be used before express.json() middleware
 */
export function captureRawBody(req: Request, res: Response, next: NextFunction) {
  if (req.path === '/api/webhooks/exact') {
    let data = '';
    req.setEncoding('utf8');
    
    req.on('data', (chunk) => {
      data += chunk;
    });
    
    req.on('end', () => {
      (req as any).rawBody = data;
      next();
    });
  } else {
    next();
  }
}
