import * as cartRepository from '../repositories/cart.repository';
import * as productRepository from '../repositories/product.repository';
import { AppError } from '../utils/AppError';
import type { CartModel, ProductModel, ProductVariantModel } from '../generated/prisma/models';

interface HydratedCartItem {
  id: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  product: ProductModel;
  variant: ProductVariantModel | null;
}

export interface HydratedCart {
  id: string;
  items: HydratedCartItem[];
  subtotal: number;
  itemCount: number;
}

function unitPriceOf(product: ProductModel, variant: ProductVariantModel | null): number {
  return Number(product.price) + (variant ? Number(variant.priceDelta) : 0);
}

// Cart line prices are always computed here from current product/variant data — never
// stored on CartItem, never trusted from the client.
export async function hydrateCart(cart: CartModel): Promise<HydratedCart> {
  const items = await cartRepository.findItems(cart.id);

  const hydrated: HydratedCartItem[] = items.map((item) => {
    const unitPrice = unitPriceOf(item.product, item.variant);
    return {
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
      unitPrice,
      lineTotal: unitPrice * item.quantity,
      product: item.product,
      variant: item.variant,
    };
  });

  return {
    id: cart.id,
    items: hydrated,
    subtotal: hydrated.reduce((sum, i) => sum + i.lineTotal, 0),
    itemCount: hydrated.reduce((sum, i) => sum + i.quantity, 0),
  };
}

async function loadProductAndVariant(
  productId: string,
  variantId: string | null | undefined,
): Promise<{ product: ProductModel; variant: ProductVariantModel | null; availableStock: number }> {
  const product = await productRepository.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No product with that id');
  }

  let variant: ProductVariantModel | null = null;
  if (variantId) {
    variant = await productRepository.findVariantById(variantId);
    if (!variant || variant.productId !== productId) {
      throw new AppError(400, 'INVALID_VARIANT', 'variantId does not belong to that product');
    }
  }

  return { product, variant, availableStock: variant ? variant.stock : product.stock };
}

export async function addItem(
  cart: CartModel,
  productId: string,
  variantId: string | null | undefined,
  quantity: number,
): Promise<HydratedCart> {
  const { availableStock } = await loadProductAndVariant(productId, variantId);

  const existing = await cartRepository.findItemByProductAndVariant(
    cart.id,
    productId,
    variantId ?? null,
  );
  const newQuantity = (existing?.quantity ?? 0) + quantity;

  if (newQuantity > availableStock) {
    throw new AppError(
      409,
      'INSUFFICIENT_STOCK',
      availableStock > 0 ? `Only ${availableStock} left in stock` : 'This item is out of stock',
    );
  }

  if (existing) {
    await cartRepository.updateItemQuantity(existing.id, newQuantity);
  } else {
    await cartRepository.createItem(cart.id, productId, variantId ?? null, quantity);
  }

  return hydrateCart(cart);
}

export async function updateItemQuantity(
  cart: CartModel,
  itemId: string,
  quantity: number,
): Promise<HydratedCart> {
  const item = await cartRepository.findItemById(itemId);
  if (!item || item.cartId !== cart.id) {
    throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'No cart item with that id');
  }

  const availableStock = item.variant ? item.variant.stock : item.product.stock;
  if (quantity > availableStock) {
    throw new AppError(
      409,
      'INSUFFICIENT_STOCK',
      availableStock > 0 ? `Only ${availableStock} left in stock` : 'This item is out of stock',
    );
  }

  await cartRepository.updateItemQuantity(itemId, quantity);
  return hydrateCart(cart);
}

export async function removeItem(cart: CartModel, itemId: string): Promise<HydratedCart> {
  const item = await cartRepository.findItemById(itemId);
  if (!item || item.cartId !== cart.id) {
    throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'No cart item with that id');
  }

  await cartRepository.deleteItem(itemId);
  return hydrateCart(cart);
}

export async function clearCart(cart: CartModel): Promise<HydratedCart> {
  await cartRepository.deleteAllItems(cart.id);
  return hydrateCart(cart);
}

// Called once, right after a guest logs in or registers. Sums quantities for matching
// product+variant pairs and clamps to current stock (this is an automatic reconciliation,
// not a direct user action, so silent clamping is appropriate here — unlike addItem/
// updateItemQuantity, which reject over-stock requests so the user can see why).
export async function mergeGuestCartIntoUser(
  guestToken: string,
  userId: string,
): Promise<HydratedCart> {
  const guestCart = await cartRepository.findByGuestToken(guestToken);

  let userCart = await cartRepository.findByUserId(userId);
  if (!userCart) {
    userCart = await cartRepository.createForUser(userId);
  }

  if (!guestCart || guestCart.id === userCart.id) {
    return hydrateCart(userCart);
  }

  const guestItems = await cartRepository.findItems(guestCart.id);

  for (const guestItem of guestItems) {
    const availableStock = guestItem.variant ? guestItem.variant.stock : guestItem.product.stock;

    const existing = await cartRepository.findItemByProductAndVariant(
      userCart.id,
      guestItem.productId,
      guestItem.variantId,
    );
    const combinedQuantity = Math.min(
      (existing?.quantity ?? 0) + guestItem.quantity,
      availableStock,
    );

    if (combinedQuantity <= 0) continue;

    if (existing) {
      await cartRepository.updateItemQuantity(existing.id, combinedQuantity);
    } else {
      await cartRepository.createItem(
        userCart.id,
        guestItem.productId,
        guestItem.variantId,
        combinedQuantity,
      );
    }
  }

  await cartRepository.deleteCart(guestCart.id); // cascades to its CartItems

  return hydrateCart(userCart);
}
