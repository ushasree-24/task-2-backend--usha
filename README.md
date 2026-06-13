# B2B Multi-Tenant Logistics & Automated Inventory System

Welcome to DecodeLabs' Production-Grade B2B Multi-Tenant Logistics & Automated Inventory System. This application is structured with a layered backend MVC/Services architecture and a responsive frontend dashboard written in semantic HTML5, vanilla CSS3, and JavaScript.

---

## 🚀 Getting Started

### 1. Environment Configurations
Configure the `.env` file at the root of the project:
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/b2b_logistics
JWT_SECRET=decode_labs_super_secret_jwt_key_2026
NODE_ENV=development
```

### 2. Install Dependencies
Run the installation command in your terminal:
```bash
npm install
```

### 3. Seed Database (Optional)
Populate the database with pre-configured tenants, warehouses, suppliers, and items:
```bash
npm run seed
```

### 4. Run Server
Start the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## 🛠️ Tech Stack & Key Abstractions

### 1. Robust Multi-Tenancy Boundary Isolation
Every MongoDB schema contains a mandatory `tenantId` field to separate businesses.
Queries are structured matching the security token:
```javascript
const items = await InventoryItem.find({ tenantId: req.user.tenantId });
```

### 2. Multi-Role Authorization Gates
Allows restricting routes matching user role permissions:
- `protect`: Extracts JWT Bearer credentials.
- `authorize('Tenant_Admin', 'Warehouse_Manager')`: Controls operation targets.

### 3. Semantic Validation Checks
Checks warehouse capacity dynamically before inserting or updating stock levels.
```javascript
if (existingStockSum + newStockCount > warehouse.maxCapacity) {
  return next(new AppError('Warehouse capacity exceeded!', 400));
}
```

### 4. Automated cron procurement scan
The background service runs a scanner (`node-cron`) every 5 minutes:
1. Detects items with stock values below threshold.
2. Groups products by tenant and supplier.
3. Automatically generates a `Draft` PurchaseOrder.
4. Simulates supplier alert emails via Nodemailer.

---

## 🎨 Frontend Responsive Features
- Built with a warm grounded aesthetic using hexadecimal parameters:
  - **Mocha Mousse** (`#A5956F`)
  - **Ethereal Blue** (`#A0D4E0`)
  - **Moonlit Grey** (`#F2F0EA`)
- Grid Layout: Sticky header navigation, multi-column metrics panel, active status list drawer, and system terminal logs console.
- **Mock Sandbox Fallback**: If the MongoDB server is offline, the dashboard automatically falls back to a sandbox memory database so you can demo and interact with all elements instantly inside your browser!

---

## ☁️ Vercel Deployment

This project is configured to run as a serverless application on Vercel.

### 1. Project Configuration Files
* [vercel.json](file:///d:/projects/B2B/vercel.json): Configures route rewrites to route all traffic to the serverless entrypoint.
* [api/index.js](file:///d:/projects/B2B/api/index.js): Serverless handler that initializes the MongoDB connection and handles Express middleware routing.

### 2. Required Environment Variables
Set the following Environment Variables in the Vercel Dashboard under Project Settings -> Environment Variables:
* `MONGODB_URI`: Your production database URI (e.g., MongoDB Atlas instance).
* `JWT_SECRET`: A secure random string for signing JSON Web Tokens.
* `NODE_ENV`: Set to `production`.

### 3. Triggering automated low stock scans
Because Vercel serverless functions shut down when idle, the internal `node-cron` background daemon will not execute periodically in production. To trigger procurement scans:
1. **Manual Scan:** Click the **"Trigger Procurement Scan"** button on the dashboard interface.
2. **Vercel Cron Jobs (Recommended):** You can set up Vercel Cron to hit the simulation endpoint. Add the following to your `vercel.json` if using Vercel Cron:
   ```json
   "crons": [{
     "path": "/api/v1/analytics/trigger-cron-simulation",
     "schedule": "*/5 * * * *"
   }]
   ```
   *(Note: Since this endpoint is protected, you may want to modify the middleware route or provide a secure query token check if calling it externally).*

