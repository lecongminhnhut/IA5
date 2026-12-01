# Reviews API specification

## General rules

The API uses the eight products in `src/data.js`: `tshirt`, `hoodie`, `somi`, `cap`, `tote`, `socks`, `jacket` and `scarf`. Reviews are stored in memory. Each server start restores the three original `SEED_REVIEWS` (`r1`, `r2` and `r3`) in their original order. No database or file is used for persistence (R1).

The server uses Express 5 and Node.js built-in modules without new dependencies. It listens on port 3001 by default and respects the `PORT` environment variable. Responses have `Content-Type: application/json` except for a successful DELETE, which has no body (R2, R9).

### Review fields (R3)

A review contains exactly these six fields.

| Name | Type | Required in response | Set by | Limits |
|---|---|---|---|---|
| `id` | string | Yes | Server | Unique within a server run; never reused after deletion |
| `productId` | string | Yes | Server, from path | Existing product ID |
| `author` | string | Yes | Client | Trimmed; 1 to 60 characters |
| `rating` | number | Yes | Client | Integer from 1 to 5 |
| `text` | string | Yes | Client | 0 to 500 characters; preserved as sent |
| `createdAt` | string | Yes | Server | Creation time in ISO 8601 UTC format |

### Error responses (R2)

Every error has an `error` object containing a string `code` and a one-sentence string `message`. Only `VALIDATION` errors contain `fields`, an object mapping each invalid request field to its own message. Valid fields are omitted from `fields`. Error messages may vary without changing the error code or field names.

```json
{"error":{"code":"VALIDATION","message":"The request has invalid fields.","fields":{"rating":"Must be a whole number from 1 to 5."}}}
```

| Status | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION` | Request fields violate the specified rules |
| 400 | `INVALID_JSON` | Request body is malformed JSON |
| 404 | `NOT_FOUND` | Product, review or API path does not exist |
| 409 | `CONFLICT` | Author already reviewed this product |
| 500 | `INTERNAL` | Unexpected server error |

Malformed JSON is rejected before endpoint-specific processing (R11). An unexpected server error uses the JSON error shape above without `fields`. Examples below run in order on a fresh server; `…` in an expected response represents a dynamic value.

## GET `/api/health`

### Request

| Name | Type | Required | Limits | Default |
|---|---|---|---|---|
| None | N/A | No | No path or query parameters or body required | N/A |

### Answers

| Status | Code | When |
|---|---|---|
| 200 | N/A | Server is running; returns exactly `{"ok":true}` |
| 400 | `INVALID_JSON` | A supplied JSON body is malformed |
| 500 | `INTERNAL` | Unexpected server error |

### Health check

```http
GET /api/health
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"ok": true}
```

## GET `/api/products/:id/reviews`

Lists the reviews for one product (R4, R10).

### Request

| Name | Type | Required | Limits | Default |
|---|---|---|---|---|
| `id` (path) | string | Yes | Existing product ID | None |
| `page` (query) | integer encoded as a decimal string | No | Positive integer | 1 |
| `limit` (query) | integer encoded as a decimal string | No | 1 to 50 inclusive | 10 |

### Rules

Check that the product exists before validating pagination. An unknown product returns 404. A supplied pagination value must consist of decimal digits and represent an integer in range; empty, repeated, fractional, negative and nonnumeric values are invalid. Missing values alone use the defaults. Report all invalid pagination fields together in `fields` (D1).

Sort reviews by creation order, newest first. If creation timestamps match, the review added later comes first. Select the page beginning at `(page - 1) * limit`. A page beyond the end returns an empty array with status 200.

The response contains exactly four fields:

| Field | Type | Meaning |
|---|---|---|
| `reviews` | array of review objects | Current page, newest first |
| `page` | integer | Requested or default page |
| `limit` | integer | Requested or default page size |
| `total` | integer | Total reviews of this product before pagination |

### Answers

| Status | Code | When |
|---|---|---|
| 200 | N/A | Product exists and pagination is valid, including empty pages |
| 400 | `VALIDATION` | Invalid `page` or `limit` |
| 400 | `INVALID_JSON` | A supplied JSON body is malformed |
| 404 | `NOT_FOUND` | Product does not exist |
| 500 | `INTERNAL` | Unexpected server error |

### List seed reviews

```http
GET /api/products/cap/reviews
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"reviews": [{"id": "r2", "productId": "cap", "author": "Lan", "rating": 4, "text": "Good colour, a little small.", "createdAt": "2026-11-05T10:40:00.000Z"}, {"id": "r1", "productId": "cap", "author": "Minh", "rating": 5, "text": "Fits well, the strap is easy to adjust.", "createdAt": "2026-11-02T03:15:00.000Z"}], "page": 1, "limit": 10, "total": 2}
```

### Second page

```http
GET /api/products/cap/reviews?page=2&limit=1
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"reviews": [{"id": "r1", "productId": "cap", "author": "Minh", "rating": 5, "text": "Fits well, the strap is easy to adjust.", "createdAt": "2026-11-02T03:15:00.000Z"}], "page": 2, "limit": 1, "total": 2}
```

### Page past the end (D1)

```http
GET /api/products/cap/reviews?page=100
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"reviews": [], "page": 100, "limit": 10, "total": 2}
```

### Empty product list

```http
GET /api/products/tshirt/reviews
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"reviews": [], "page": 1, "limit": 10, "total": 0}
```

### Invalid pagination (D1)

```http
GET /api/products/cap/reviews?page=0&limit=100
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "The request has invalid fields.", "fields": {"page": "Must be a positive integer.", "limit": "Must be an integer from 1 to 50."}}}
```

### Fractional and nonnumeric pagination (D1)

```http
GET /api/products/cap/reviews?page=2.5&limit=abc
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "The request has invalid fields.", "fields": {"page": "Must be a positive integer.", "limit": "Must be an integer from 1 to 50."}}}
```

### Unknown product list

```http
GET /api/products/kimono/reviews
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "The requested resource was not found."}}
```

## POST `/api/products/:id/reviews`

Creates one review for an existing product (R5, R6, R7, R10, R11).

### Request

Send a JSON object with `Content-Type: application/json`.

| Name | Type | Required | Limits | Default |
|---|---|---|---|---|
| `id` (path) | string | Yes | Existing product ID | None |
| `author` (body) | string | Yes | Trim leading and trailing whitespace; length 1 to 60 after trimming | None |
| `rating` (body) | JSON number | Yes | Integer from 1 to 5 inclusive | None |
| `text` (body) | string | Yes | Maximum 500 characters; empty allowed; no trimming | None |

### Rules

1. Reject malformed JSON with 400 `INVALID_JSON`.
2. Check product existence before validating body fields (D5).
3. Validate all three fields. Missing fields, incorrect types and out-of-range values are invalid. A string such as `"5"`, a fractional number, or `null` is not a valid rating. A missing body or a JSON value other than an object has no valid review fields. Return 400 `VALIDATION` with one message per invalid field and no messages for valid fields. Create nothing on failure.
4. Trim `author` before checking uniqueness. Compare names case-insensitively within the same product (D3). If the author already has a review for that product, return 409 `CONFLICT` and create nothing. The same author may review another product.
5. On success, generate a new unique string `id`, set `productId` from the URL, and set `createdAt` to the current UTC time. Preserve the trimmed author's casing and the text exactly as supplied (D2). Ignore all other body fields, including client-supplied `id`, `productId`, `createdAt` and `average`. Store the review and return it as the entire response body, with exactly the six review fields.

### Answers

| Status | Code | When |
|---|---|---|
| 201 | N/A | Valid new review created |
| 400 | `VALIDATION` | One or more invalid body fields |
| 400 | `INVALID_JSON` | Malformed JSON body |
| 404 | `NOT_FOUND` | Product does not exist |
| 409 | `CONFLICT` | Author already reviewed this product |
| 500 | `INTERNAL` | Unexpected server error |

### Create review and ignore extra fields

```http
POST /api/products/cap/reviews
Content-Type: application/json

{"author": "  An  ", "rating": 5, "text": "Nice.", "id": "r1", "productId": "tote", "createdAt": "2000-01-01T00:00:00.000Z", "average": 0}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"id": "…", "productId": "cap", "author": "An", "rating": 5, "text": "Nice.", "createdAt": "…"}
```

### Empty text is allowed (D2)

```http
POST /api/products/hoodie/reviews
Content-Type: application/json

{"author": "An", "rating": 4, "text": ""}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"id": "…", "productId": "hoodie", "author": "An", "rating": 4, "text": "", "createdAt": "…"}
```

### Preserve text whitespace (D2)

```http
POST /api/products/hoodie/reviews
Content-Type: application/json

{"author": "Binh", "rating": 3, "text": "  Good.  "}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"id": "…", "productId": "hoodie", "author": "Binh", "rating": 3, "text": "  Good.  ", "createdAt": "…"}
```

### Missing text (D2)

```http
POST /api/products/hoodie/reviews
Content-Type: application/json

{"author": "Chi", "rating": 5}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "The request has invalid fields.", "fields": {"text": "Must be a string."}}}
```

### Case-insensitive duplicate (D3)

```http
POST /api/products/cap/reviews
Content-Type: application/json

{"author": "  an  ", "rating": 4, "text": "Another review."}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "This author has already reviewed the product."}}
```

### String rating is invalid

```http
POST /api/products/cap/reviews
Content-Type: application/json

{"author": "Chi", "rating": "5", "text": "Nice."}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "The request has invalid fields.", "fields": {"rating": "Must be a whole number from 1 to 5."}}}
```

### All invalid fields reported

```http
POST /api/products/cap/reviews
Content-Type: application/json

{"author": " ", "rating": 6, "text": 42}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "The request has invalid fields.", "fields": {"author": "Must contain 1 to 60 characters after trimming.", "rating": "Must be a whole number from 1 to 5.", "text": "Must be a string."}}}
```

### Unknown product with valid body

```http
POST /api/products/kimono/reviews
Content-Type: application/json

{"author": "Chi", "rating": 5, "text": "Nice."}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "The requested resource was not found."}}
```

### Unknown product before field validation (D5)

```http
POST /api/products/kimono/reviews
Content-Type: application/json

{"author": "", "rating": 10, "text": ""}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "The requested resource was not found."}}
```

### Malformed JSON (R11)

```http
POST /api/products/cap/reviews
Content-Type: application/json

{"author":"Chi","rating":5,
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "INVALID_JSON", "message": "The request body is not valid JSON."}}
```

## GET `/api/products/:id/rating`

Returns the current rating summary of one product (R8, R10).

### Request

| Name | Type | Required | Limits | Default |
|---|---|---|---|---|
| `id` (path) | string | Yes | Existing product ID | None |

### Rules

Calculate the summary using all current reviews of the product, including new reviews and excluding deleted reviews. Divide the sum of ratings by their count and round to two decimal places. Return a JSON number, not a formatted string. If the count is zero, return `null` as the average (D4).

| Field | Type | Meaning |
|---|---|---|
| `productId` | string | Product ID from the path |
| `count` | integer | Number of current reviews |
| `average` | number or null | Arithmetic mean rounded to two decimal places, or null when count is zero |

### Answers

| Status | Code | When |
|---|---|---|
| 200 | N/A | Product exists, even if it has no reviews |
| 400 | `INVALID_JSON` | A supplied JSON body is malformed |
| 404 | `NOT_FOUND` | Product does not exist |
| 500 | `INTERNAL` | Unexpected server error |

### Rating after creation

```http
GET /api/products/cap/rating
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"productId": "cap", "count": 3, "average": 4.67}
```

### Product without reviews (D4)

```http
GET /api/products/tshirt/rating
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"productId": "tshirt", "count": 0, "average": null}
```

### Unknown product rating

```http
GET /api/products/kimono/rating
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "The requested resource was not found."}}
```

## DELETE `/api/reviews/:id`

Removes one review (R9).

### Request

| Name | Type | Required | Limits | Default |
|---|---|---|---|---|
| `id` (path) | string | Yes | Existing review ID | None |

### Rules

Remove the review from memory and return 204 with no response body. Subsequent list and rating requests must exclude it. Its author may review the same product again. Never reuse an assigned review ID during the server run, even after deletion. An unknown or previously deleted review ID returns 404.

### Answers

| Status | Code | When |
|---|---|---|
| 204 | N/A | Review removed successfully; no body |
| 400 | `INVALID_JSON` | A supplied JSON body is malformed |
| 404 | `NOT_FOUND` | Review does not exist or was already deleted |
| 500 | `INTERNAL` | Unexpected server error |

### Delete seed review

```http
DELETE /api/reviews/r1
```

```http
HTTP/1.1 204 No Content
```

### Delete the same review again

```http
DELETE /api/reviews/r1
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "The requested resource was not found."}}
```

### Delete unknown review

```http
DELETE /api/reviews/no-such-review
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "The requested resource was not found."}}
```

### Rating after deletion

```http
GET /api/products/cap/rating
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"productId": "cap", "count": 2, "average": 4.5}
```

### List after deletion

```http
GET /api/products/cap/reviews
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"reviews": [{"id": "…", "productId": "cap", "author": "An", "rating": 5, "text": "Nice.", "createdAt": "…"}, {"id": "r2", "productId": "cap", "author": "Lan", "rating": 4, "text": "Good colour, a little small.", "createdAt": "2026-11-05T10:40:00.000Z"}], "page": 1, "limit": 10, "total": 2}
```

### Author may review again after deletion

```http
POST /api/products/cap/reviews
Content-Type: application/json

{"author": "Minh", "rating": 3, "text": "Updated review."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"id": "…", "productId": "cap", "author": "Minh", "rating": 3, "text": "Updated review.", "createdAt": "…"}
```

## Unknown API paths (R12)

Any other path under `/api` returns 404 `NOT_FOUND` using the standard error shape. This example is a text block because the path is not an endpoint in the API table.

```text
GET /api/nope

HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":{"code":"NOT_FOUND","message":"The requested resource was not found."}}
```

## Decisions

- D1: Invalid supplied pagination values (`0`, `-1`, `abc`, `2.5`, and values above 50 for `limit`) return 400 `VALIDATION`, while `page=100` is valid; see **Invalid pagination (D1)**, **Fractional and nonnumeric pagination (D1)** and **Page past the end (D1)**.
- D2: `text` is required, accepts an empty string and is stored without trimming; see **Empty text is allowed (D2)**, **Preserve text whitespace (D2)** and **Missing text (D2)**.
- D3: Author uniqueness is case-insensitive after trimming, and stored names preserve their casing; see **Case-insensitive duplicate (D3)**.
- D4: A product with no reviews has `count: 0` and `average: null`; see **Product without reviews (D4)**.
- D5: For syntactically valid JSON, an unknown product returns 404 before body field validation; see **Unknown product before field validation (D5)**.

## Changes
