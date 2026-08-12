import { createSlice } from '@reduxjs/toolkit';

export interface CartState {
  // Populated in Phase 7 (Shopping Cart & Wishlist)
  items: never[];
}

const initialState: CartState = {
  items: [],
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {},
});

export default cartSlice.reducer;
