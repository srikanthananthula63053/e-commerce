# Entity-Relationship Diagram

Generated from `schema.prisma` (Phase 3 — Database Design). Renders natively on GitHub
and in any Mermaid-aware viewer.

```mermaid
erDiagram
    User ||--o{ Address : has
    User ||--o| Cart : owns
    User ||--o{ Wishlist : has
    User ||--o{ Order : places
    User ||--o{ Review : writes

    Address ||--o{ Order : "ships to"

    Category ||--o{ Category : "parent of"
    Category ||--o{ Product : contains

    Product ||--o{ ProductImage : has
    Product ||--o{ ProductVariant : has
    Product ||--o{ CartItem : "in"
    Product ||--o{ Wishlist : "saved as"
    Product ||--o{ OrderItem : "ordered as"
    Product ||--o{ Review : receives

    Cart ||--o{ CartItem : contains

    Order ||--o{ OrderItem : contains
    Order ||--o| Payment : has

    User {
        string id PK
        string email UK
        string passwordHash
        string name
        Role role
    }

    Address {
        string id PK
        string userId FK
        string line1
        string city
        string state
        string postalCode
        string country
        boolean isDefault
    }

    Category {
        string id PK
        string name
        string slug UK
        string parentId FK "nullable, self-referencing"
    }

    Product {
        string id PK
        string name
        string slug UK
        decimal price "CHECK >= 0"
        string sku UK
        int stock
        string categoryId FK
        boolean isActive "soft delete"
        datetime deletedAt
    }

    ProductImage {
        string id PK
        string productId FK
        string url
        int position
    }

    ProductVariant {
        string id PK
        string productId FK
        string name
        string value
        int stock
        decimal priceDelta
    }

    Cart {
        string id PK
        string userId FK "nullable = guest cart"
        string guestToken UK "nullable"
    }

    CartItem {
        string id PK
        string cartId FK
        string productId FK
        int quantity
    }

    Wishlist {
        string id PK
        string userId FK
        string productId FK
    }

    Order {
        string id PK
        string userId FK
        OrderStatus status
        decimal total
        string shippingAddressId FK "nullable"
    }

    OrderItem {
        string id PK
        string orderId FK
        string productId FK "nullable, survives product deletion"
        string productName "snapshot"
        decimal unitPrice "snapshot"
        int quantity
    }

    Payment {
        string id PK
        string orderId FK, UK
        string provider
        string providerRef
        PaymentStatus status
        decimal amount
    }

    Review {
        string id PK
        string productId FK
        string userId FK
        int rating
        string comment
    }
```

## Notes

- `Order.userId` uses `onDelete: Restrict` — a user with order history can't be hard-deleted
  (see Phase 14: accounts are disabled, not deleted).
- `OrderItem.productId` is nullable with `onDelete: SetNull` — order history survives even if
  the referenced product is later removed; `productName`/`unitPrice` are snapshotted at
  purchase time regardless.
- `Cart.userId` is nullable and `guestToken` exists alongside it to support guest carts
  (Phase 7) that later merge into a user's cart on login.
- `Product.price` also has a `CHECK (price >= 0)` constraint added via raw SQL — see
  `prisma/migrations/20260810144218_add_constraints_and_search/migration.sql` — since Prisma's
  schema DSL has no `@@check` attribute.
- Full-text search (a generated `tsvector` column + GIN index on `Product`) is intentionally
  not modeled yet — see the comment at the top of `schema.prisma`; it's deferred to Phase 6.
