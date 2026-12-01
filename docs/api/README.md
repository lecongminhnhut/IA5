# Reviews API

Base URL: `http://localhost:3001`

The API manages reviews for the eight products defined in `src/data.js`. Reviews are stored in memory, and each server start restores the three original seed reviews. See [reviews.md](reviews.md) for request fields, validation rules, response tables and HTTP examples.

## Endpoints

| Method | Path | What it does |
|---|---|---|
| `GET` | `/api/health` | Check whether the server is running |
| `GET` | `/api/products/:id/reviews` | List a product's reviews, newest first, with pagination |
| `POST` | `/api/products/:id/reviews` | Add a review to a product |
| `GET` | `/api/products/:id/rating` | Return a product's review count and average rating |
| `DELETE` | `/api/reviews/:id` | Remove a review by its ID |

The `:id` parameter identifies a product on the three product endpoints and a review on the DELETE endpoint.

## Error responses

All responses use `Content-Type: application/json`, except a successful DELETE, which returns 204 with no body.

Errors use the following structure (R2):

```json
{
  "error": {
    "code": "VALIDATION",
    "message": "The request has invalid fields.",
    "fields": {
      "rating": "Must be a whole number from 1 to 5."
    }
  }
}
```

| Field | Type | Description |
|---|---|---|
| `error` | object | Contains the error details |
| `error.code` | string | One of the codes listed below |
| `error.message` | string | A human-readable sentence describing the error |
| `error.fields` | object | Appears only with `VALIDATION`; contains one message per invalid request field and no entries for valid fields |

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION` | One or more request fields violate the validation rules |
| 400 | `INVALID_JSON` | The request body contains malformed JSON |
| 404 | `NOT_FOUND` | The product, review or API path does not exist |
| 409 | `CONFLICT` | The author has already reviewed the same product |
| 500 | `INTERNAL` | An unexpected server error occurs |

## Decisions

- D1: Invalid supplied pagination values (`0`, `-1`, `abc`, `2.5` for either parameter, and values above 50 for `limit`) return 400 `VALIDATION`, while `page=100` is valid; see "Invalid pagination (D1)", "Fractional and nonnumeric pagination (D1)" and "Page past the end (D1)" in [reviews.md](reviews.md).
- D2: The `text` field is required, accepts an empty string and is stored without trimming; see "Empty text is allowed (D2)", "Preserve text whitespace (D2)" and "Missing text (D2)" in [reviews.md](reviews.md).
- D3: Author names are compared case-insensitively after trimming, while the stored names preserve their casing; see "Case-insensitive duplicate (D3)" in [reviews.md](reviews.md).
- D4: A product with no reviews returns `count: 0` and `average: null`; see "Product without reviews (D4)" in [reviews.md](reviews.md).
- D5: For syntactically valid JSON, an unknown product returns 404 `NOT_FOUND` before body field validation; see "Unknown product before field validation (D5)" in [reviews.md](reviews.md).

## Changes
