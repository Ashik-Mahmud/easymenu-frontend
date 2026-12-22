Please add a clean, compact, thermal-receipt style **Order Receipt Component** that can be viewed, printed (Save as PDF), downloaded as PNG, or shared directly (via Web Share API / WhatsApp) from both the Customer QR App and the Hotel Dashboard.

IMPORTANT: DO NOT overwrite or redesign my existing pages or custom edits. Only add this reusable receipt modal/component and wire the trigger button cleanly.

1. PACKAGE (if needed for PNG download/share):
- Install `html-to-image` (lightweight and handles webfonts cleanly).

2. REUSABLE COMPONENT (`components/shared/order-receipt-modal.tsx`):
- Clean compact receipt card (`max-w-[340px] mx-auto`, crisp white background with dark monospace/clean text even in dark mode so it prints and shares cleanly like a real receipt).
- Content:
  - Hotel Name, Slogan/Address/Phone (if available).
  - Invoice Number, Date/Time, Order Type (`DINE_IN` + Table Name OR `TAKEAWAY`).
  - Itemized table (`Item`, `Qty`, `Price`).
  - `Subtotal`, `VAT` (only if > 0), `Discount` (only if > 0), bold `Grand Total`.
  - `Payment Status` (`PAID` / `UNPAID`) & `Payment Method` (if paid).
  - Footer note: Bangla/English "ধন্যবাদ, আবার আসবেন! / Thank you, visit again!" + subtle "Powered by EasyMenu".
- Action Buttons below the receipt (hidden during `@media print`):
  1. **Download PNG** (using `html-to-image` `toPng`, filename `receipt-${invoiceNumber}.png`).
  2. **Print / PDF** (opens clean print view via `window.print()`).
  3. **Share** (uses `navigator.share` with the PNG file or text summary on mobile; falls back gracefully to copying the receipt summary text with a `sonner` toast).

3. WIRE IT INTO 2 PLACES (SURGICAL UPDATE):
- **Customer QR Order Tracker (`order-tracker-sheet.tsx`):** Show a compact "Receipt" button for orders that are `PAID`, `SERVED`, or `COMPLETED`.
- **Dashboard Orders (`/dashboard/orders` & Quick-View Order Detail Dialog):** Show a "Receipt" icon/button on order cards (and right inside the success state or menu after settling payment) so staff can print or share the receipt with the customer in 1 click.

4. TRANSLATIONS & VERIFICATION:
- Add keys (`receipt`, `downloadReceipt`, `printReceipt`, `shareReceipt`, `receiptShared`, `thankYouNote`) to BOTH `messages/bn.json` and `messages/en.json`.
- Run `npm run build` and ensure 0 errors.