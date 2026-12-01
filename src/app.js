import { constants as bufferConstants } from 'node:buffer';
import { parse as parseQuery } from 'node:querystring';
import express from 'express';
import { PRODUCTS, SEED_REVIEWS } from './data.js';

export const app = express();

const productIds = new Set(PRODUCTS.map(({ id }) => id));
const reviews = new Map(SEED_REVIEWS.map((review) => [review.id, { ...review }]));
let nextReviewId = 1n;

const errors = {
  VALIDATION: [400, 'The request has invalid fields.'],
  INVALID_JSON: [400, 'The request body is not valid JSON.'],
  NOT_FOUND: [404, 'The requested resource was not found.'],
  CONFLICT: [409, 'This author has already reviewed the product.'],
  INTERNAL: [500, 'An unexpected server error occurred.'],
};

function sendError(res, code, fields) {
  const [status, message] = errors[code];
  const error = { code, message };
  if (code === 'VALIDATION') error.fields = fields;
  return res.status(status).json({ error });
}

function reviewsForProduct(productId) {
  return [...reviews.values()].filter((review) => review.productId === productId);
}

function paginationValue(value, defaultValue) {
  if (value === undefined) return defaultValue;
  return typeof value === 'string' && /^\d+$/.test(value) ? BigInt(value) : 0n;
}

app.enable('case sensitive routing');
app.enable('strict routing');
app.set('query parser', (query) => parseQuery(query, '&', '=', { maxKeys: 0 }));

// Valid JSON scalars reach field validation. Extra JSON fields have no API size limit.
app.use(express.json({ strict: false, limit: bufferConstants.MAX_STRING_LENGTH }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.param('productId', (req, res, next, productId) => {
  if (!productIds.has(productId)) return sendError(res, 'NOT_FOUND');
  next();
});

app.get('/api/products/:productId/reviews', (req, res) => {
  const { page: rawPage, limit: rawLimit } = req.query;
  const page = paginationValue(rawPage, 1n);
  const limit = paginationValue(rawLimit, 10n);
  const fields = {};

  if (page < 1n) fields.page = 'Must be a positive integer.';
  if (limit < 1n || limit > 50n) fields.limit = 'Must be an integer from 1 to 50.';
  if (Object.keys(fields).length) return sendError(res, 'VALIDATION', fields);

  const productReviews = reviewsForProduct(req.params.productId).reverse();
  const total = productReviews.length;
  if (page > Number.MAX_SAFE_INTEGER) {
    // Keep the page exact when it exceeds JavaScript's safe integer range.
    return res.type('json').send(`{"reviews":[],"page":${page},"limit":${limit},"total":${total}}`);
  }

  const start = Number((page - 1n) * limit);
  const pageSize = Number(limit);
  return res.json({
    reviews: productReviews.slice(start, start + pageSize),
    page: Number(page),
    limit: pageSize,
    total,
  });
});

app.post('/api/products/:productId/reviews', (req, res) => {
  const { productId } = req.params;
  const body = req.body;
  const { author: rawAuthor, rating, text } =
    body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const author = typeof rawAuthor === 'string' ? rawAuthor.trim() : '';
  const fields = {};

  if (!/^.{1,60}$/su.test(author)) {
    fields.author = 'Must contain 1 to 60 characters after trimming.';
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    fields.rating = 'Must be a whole number from 1 to 5.';
  }
  if (typeof text !== 'string') {
    fields.text = 'Must be a string.';
  } else if (!/^.{0,500}$/su.test(text)) {
    fields.text = 'Must contain at most 500 characters.';
  }
  if (Object.keys(fields).length) return sendError(res, 'VALIDATION', fields);

  const authorKey = author.toLowerCase();
  if (reviewsForProduct(productId).some((review) => review.author.toLowerCase() === authorKey)) {
    return sendError(res, 'CONFLICT');
  }

  const review = {
    id: `review-${nextReviewId++}`,
    productId,
    author,
    rating,
    text,
    createdAt: new Date().toISOString(),
  };
  reviews.set(review.id, review);
  return res.status(201).json(review);
});

app.get('/api/products/:productId/rating', (req, res) => {
  const { productId } = req.params;
  const productReviews = reviewsForProduct(productId);
  const count = productReviews.length;
  const sum = productReviews.reduce((total, review) => total + review.rating, 0);
  const average = count === 0 ? null : Math.round((sum * 100) / count) / 100;
  res.json({ productId, count, average });
});

app.delete('/api/reviews/:id', (req, res) => {
  if (!reviews.delete(req.params.id)) return sendError(res, 'NOT_FOUND');
  return res.status(204).end();
});

app.use((req, res) => sendError(res, 'NOT_FOUND'));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') return sendError(res, 'INVALID_JSON');
  if (error instanceof URIError && error.status === 400) return sendError(res, 'NOT_FOUND');
  return sendError(res, 'INTERNAL');
});

export default app;
