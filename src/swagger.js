export const swaggerSpec = {
  openapi: "3.0.0",
  info: {
    title: "Finance Tracker API",
    version: "1.0.0",
    description: "Personal Finance Tracker — JWT-authenticated REST API with RBAC",
  },
  servers: [
    {
      url: "http://localhost:3000/api",
      description: "Local development server",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      // ── Auth ──────────────────────────────────────────────
      RegisterBody: {
        type: "object",
        required: ["name", "email", "password"],
        properties: {
          name:     { type: "string",  example: "Kunal Raj" },
          email:    { type: "string",  format: "email", example: "kunal@example.com" },
          password: { type: "string",  format: "password", example: "secret123" },
          role:     { type: "string",  enum: ["admin", "user", "read-only"], default: "user" },
        },
      },
      LoginBody: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email:    { type: "string", format: "email", example: "kunal@example.com" },
          password: { type: "string", format: "password", example: "secret123" },
        },
      },
      LoginResponse: {
        type: "object",
        properties: {
          token: { type: "string", example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
          user: { $ref: "#/components/schemas/User" },
        },
      },
      // ── User ─────────────────────────────────────────────
      User: {
        type: "object",
        properties: {
          id:         { type: "string", format: "uuid" },
          name:       { type: "string", example: "Kunal Raj" },
          email:      { type: "string", format: "email" },
          role:       { type: "string", enum: ["admin", "user", "read-only"] },
          created_at: { type: "string", format: "date-time" },
        },
      },
      UpdateUserBody: {
        type: "object",
        required: ["name", "email", "role"],
        properties: {
          name:  { type: "string", example: "Kunal Raj" },
          email: { type: "string", format: "email", example: "kunal@example.com" },
          role:  { type: "string", enum: ["admin", "user", "read-only"] },
        },
      },
      // ── Transaction ───────────────────────────────────────
      Transaction: {
        type: "object",
        properties: {
          id:          { type: "string", format: "uuid" },
          user_id:     { type: "string", format: "uuid" },
          amount:      { type: "number", example: 1200 },
          type:        { type: "string", enum: ["income", "expense"] },
          category_id: { type: "string", format: "uuid" },
          description: { type: "string", example: "Dinner at restaurant" },
          created_at:  { type: "string", format: "date-time" },
        },
      },
      TransactionBody: {
        type: "object",
        required: ["amount", "type", "category_id", "description"],
        properties: {
          amount:      { type: "number",  example: 500 },
          type:        { type: "string",  enum: ["income", "expense"] },
          category_id: { type: "string",  format: "uuid", example: "8c2089c2-9d83-41ea-8e76-5b1357041f90" },
          description: { type: "string",  example: "Grocery run" },
          user_id:     { type: "string",  format: "uuid", description: "Admin only — add on behalf of another user" },
        },
      },
      // ── Category ─────────────────────────────────────────
      Category: {
        type: "object",
        properties: {
          id:   { type: "string", format: "uuid" },
          name: { type: "string", example: "Food" },
        },
      },
      // ── Analytics ────────────────────────────────────────
      Analytics: {
        type: "object",
        properties: {
          income:       { type: "number", example: 5000 },
          expense:      { type: "number", example: 1200 },
          balance:      { type: "number", example: 3800 },
          transactions: { type: "integer", example: 10 },
        },
      },
      // ── Errors ───────────────────────────────────────────
      Error: {
        type: "object",
        properties: {
          message: { type: "string", example: "Unauthorized" },
        },
      },
    },
  },

  paths: {
    // ══════════════════════════════════════════════════════
    // AUTH
    // ══════════════════════════════════════════════════════
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a new user",
        description: "Rate limited to **5 requests per 15 minutes**.",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/RegisterBody" } },
          },
        },
        responses: {
          200: {
            description: "User created successfully",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/User" } },
              },
            },
          },
          400: { description: "Validation error or email already exists", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          429: { description: "Too many requests" },
          500: { description: "Server error" },
        },
      },
    },

    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Login and receive a JWT",
        description: "Rate limited to **5 requests per 15 minutes**.",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/LoginBody" } },
          },
        },
        responses: {
          200: {
            description: "Login successful — returns JWT + user object",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/LoginResponse" } },
            },
          },
          401: { description: "Invalid credentials" },
          429: { description: "Too many requests" },
        },
      },
    },

    // ══════════════════════════════════════════════════════
    // TRANSACTIONS
    // ══════════════════════════════════════════════════════
    "/transactions": {
      get: {
        tags: ["Transactions"],
        summary: "Get transactions",
        description: `Returns the authenticated user's transactions.
- **admin** and **read-only** can pass \`?user={uuid}\` to view another user's transactions.
- Results are **cached in Redis for 5 minutes**.`,
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "user",
            in: "query",
            description: "Target user ID (admin / read-only only)",
            required: false,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          200: {
            description: "List of transactions",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/Transaction" } },
              },
            },
          },
          401: { description: "Missing or invalid token" },
        },
      },

      post: {
        tags: ["Transactions"],
        summary: "Add a transaction",
        description: `Creates a new transaction.
- **Roles allowed:** admin, user
- Rate limited to **100 requests per hour**.
- Invalidates \`transactions_\` and \`analytics_\` Redis cache for the owner.
- Admin can pass \`user_id\` in body to add on behalf of another user.`,
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/TransactionBody" } },
          },
        },
        responses: {
          200: {
            description: "Transaction created",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/Transaction" } },
              },
            },
          },
          400: { description: "Validation error" },
          401: { description: "Unauthorized" },
          403: { description: "Forbidden — read-only users cannot create transactions" },
          429: { description: "Rate limit exceeded" },
        },
      },
    },

    "/transactions/{id}": {
      put: {
        tags: ["Transactions"],
        summary: "Update a transaction",
        description: `Updates an existing transaction by ID.
- **Roles allowed:** admin, user
- Users can only update their **own** transactions.
- Admins can update **any** transaction.
- Invalidates Redis cache for the transaction **owner** (not the requester).`,
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/TransactionBody" } },
          },
        },
        responses: {
          200: {
            description: "Transaction updated",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/Transaction" } },
              },
            },
          },
          403: { description: "Forbidden or transaction not found" },
          404: { description: "Transaction not found" },
        },
      },

      delete: {
        tags: ["Transactions"],
        summary: "Delete a transaction",
        description: `Deletes a transaction by ID.
- **Roles allowed:** admin, user
- Users can only delete their **own** transactions.
- Admins can delete **any** transaction.
- Invalidates Redis cache for the transaction **owner**.`,
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          200: { description: "Deleted successfully", content: { "application/json": { schema: { type: "object", properties: { message: { type: "string", example: "Deleted" } } } } } },
          404: { description: "Transaction not found" },
          403: { description: "Forbidden" },
        },
      },
    },

    // ══════════════════════════════════════════════════════
    // ANALYTICS
    // ══════════════════════════════════════════════════════
    "/analytics": {
      get: {
        tags: ["Analytics"],
        summary: "Get financial analytics for the current user",
        description: `Returns income, expense, balance, and transaction count.
- **Roles allowed:** all (admin, user, read-only)
- Rate limited to **50 requests per hour**.
- Results are **cached in Redis for 15 minutes**.
- Cache is invalidated automatically when the user's transactions change.`,
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "Analytics data",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Analytics" } },
            },
          },
          401: { description: "Unauthorized" },
          429: { description: "Rate limit exceeded" },
        },
      },
    },

    // ══════════════════════════════════════════════════════
    // CATEGORIES
    // ══════════════════════════════════════════════════════
    "/categories": {
      get: {
        tags: ["Categories"],
        summary: "Get all categories",
        description: `Returns a list of all transaction categories.
- **Roles allowed:** all authenticated users
- Results are **cached in Redis for 1 hour**.`,
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "List of categories",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/Category" } },
              },
            },
          },
          401: { description: "Unauthorized" },
        },
      },
    },

    // ══════════════════════════════════════════════════════
    // USERS
    // ══════════════════════════════════════════════════════
    "/users": {
      get: {
        tags: ["Users"],
        summary: "Get all users",
        description: "Returns all registered users. **Roles allowed:** admin, read-only.",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "List of users",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/User" } },
              },
            },
          },
          401: { description: "Unauthorized" },
          403: { description: "Forbidden — user role cannot access this endpoint" },
        },
      },
    },

    "/users/{id}": {
      put: {
        tags: ["Users"],
        summary: "Update a user",
        description: "Updates name, email, and role of a user. **Roles allowed:** admin only.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/UpdateUserBody" } },
          },
        },
        responses: {
          200: {
            description: "User updated",
            content: { "application/json": { schema: { $ref: "#/components/schemas/User" } } },
          },
          400: { description: "Invalid input or role" },
          403: { description: "Forbidden" },
          404: { description: "User not found" },
        },
      },

      delete: {
        tags: ["Users"],
        summary: "Delete a user",
        description: "Permanently deletes a user by ID. **Roles allowed:** admin only.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          200: {
            description: "User deleted",
            content: {
              "application/json": {
                schema: { type: "object", properties: { success: { type: "boolean" }, message: { type: "string" } } },
              },
            },
          },
          404: { description: "User not found" },
          403: { description: "Forbidden" },
        },
      },
    },
  },
};