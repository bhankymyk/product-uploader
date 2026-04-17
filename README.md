# Product Uploader (React Native)

A basic mobile app that allows users to upload up to 5 products with:
- product name
- product photo
- product price

The app prevents uploads beyond the limit and notifies users when the limit is reached.

## What Was Built

- Product upload form with validation
  - Name is required
  - Price is required and must be a valid number greater than 0
  - Photo is required
- Product list UI showing image, name, and formatted price
- Remove action for each product
- Hard limit of 5 products
  - Add button is disabled at the limit
  - Alert is shown when trying to add beyond the limit
- Local persistence using AsyncStorage
  - Products are restored when the app reopens

## Why This Approach

### 1) React Native + Expo
- Fast setup and iteration
- Reliable tooling for iOS/Android testing
- Easy integration with native features like image picker

### 2) Context + `useReducer` for local state
- Fits the scope without overengineering
- Keeps state logic centralized and explicit (add/remove/hydrate)
- Scales better than isolated `useState` when behavior grows

### 3) Defensive business rules in both UI and state layer
- UI disables add action at 5 products for clear UX
- Reducer still enforces the same limit to prevent accidental bypass
- Ensures consistency and correctness

### 4) AsyncStorage persistence
- Improves demo experience (data survives restarts)
- Simple and appropriate for local, small dataset persistence

## Project Structure

- `app/_layout.tsx`:
  - App root layout and provider wiring
- `app/index.tsx`:
  - Main screen UI (form + list + interactions)
- `context/products-context.tsx`:
  - Product state, reducer actions, limit logic, hydration/persistence

## How It Works

1. On app load, `ProductsProvider` hydrates products from AsyncStorage.
2. User fills the form (name, price, photo) and taps **Add Product**.
3. Form validates input before dispatching add action.
4. Reducer adds product only if count is less than `MAX_PRODUCTS` (5).
5. Product list updates immediately.
6. Any state change is persisted back to AsyncStorage.

## Run Locally

### Prerequisites
- Node.js
- npm
- Expo CLI (via `npx expo ...`)
- iOS Simulator / Android Emulator or Expo Go app

### Steps

1. Install dependencies

```bash
npm install
```

2. Start the app

```bash
npm start
```

3. Open on a target device
- press `i` for iOS simulator
- press `a` for Android emulator
- or scan QR with Expo Go

## How to Use the App

1. Enter product name.
2. Enter product price.
3. Tap the photo picker and choose an image from gallery.
4. Tap **Add Product**.
5. Repeat until 5 products are added.
6. At 5 products:
   - add is blocked
   - limit message/alert is shown
7. Use **Remove** on any item to free up a slot.