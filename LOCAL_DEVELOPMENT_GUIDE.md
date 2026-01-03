# Local Development Troubleshooting Guide

## ❌ **Problem: Login Failed - Connecting to Azure Backend**

### **Why This Happens:**
- Frontend tries to connect to `https://tradenxt-server.azurewebsites.net` instead of local backend
- Local backend server (`server.js`) is not running
- API configuration is hardcoded to production URL

### **✅ Solution:**

#### **Step 1: Start Local Backend**
```bash
# In terminal 1
node server.js
```
You should see: `Backend server running on port 5000`

#### **Step 2: Start Frontend (New Terminal)**
```bash
# In terminal 2  
npm run dev
```
You should see: `Local: http://localhost:5173/`

#### **Step 3: Use Development Scripts**
```bash
# Option 1: Windows
start-dev.bat

# Option 2: Linux/Mac
./start-dev.sh

# Option 3: Manual concurrent
npm run dev:full
```

## 🔧 **Quick Fixes:**

### **Fix 1: Verify API Configuration**
Check `src/services/api.ts` - should use `/api/v1` in development:
```typescript
const getBaseURL = () => {
  if (import.meta.env.DEV) {
    return '/api/v1' // Uses Vite proxy to localhost:5000
  }
  return 'https://tradenxt-server.azurewebsites.net/api/v1'
}
```

### **Fix 2: Check Vite Proxy**
Verify `vite.config.ts` has proxy configuration:
```typescript
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:5000',
      changeOrigin: true
    }
  }
}
```

### **Fix 3: Verify Backend is Running**
Test backend directly: `http://localhost:5000/api/v1/catalog/products`

## 🚀 **Development Workflow:**

1. **Start Backend**: `node server.js` (Terminal 1)
2. **Start Frontend**: `npm run dev` (Terminal 2)  
3. **Access App**: `http://localhost:5173`
4. **Login**: `john@gmail.com / john@gmail.com`

## 🐛 **Common Issues:**

### **Port Already in Use**
```bash
# Kill process on port 5000
npx kill-port 5000

# Kill process on port 5173  
npx kill-port 5173
```

### **CORS Errors**
- Ensure backend CORS is configured for `http://localhost:5173`
- Check browser console for specific CORS messages

### **Module Not Found**
```bash
# Reinstall dependencies
npm install
```

### **Build Issues**
```bash
# Clean build
rm -rf dist node_modules
npm install
npm run build
```

## 📱 **Testing Login:**

1. Open `http://localhost:5173`
2. Use credentials: `john@gmail.com / john@gmail.com`
3. Check Network tab for API calls to `localhost:5173/api/v1/auth/login`
4. Verify 15 products load on home page

## 🔍 **Debug Steps:**

1. **Check Backend Logs**: Look for login requests in backend terminal
2. **Check Browser Console**: Look for JavaScript errors
3. **Check Network Tab**: Verify API calls go to correct URL
4. **Test Backend Direct**: `curl http://localhost:5000/api/v1/catalog/products`

## 📞 **Still Having Issues?**

1. Restart both servers
2. Clear browser cache
3. Check if ports 5000 and 5173 are available
4. Verify Node.js version (should be 18+)