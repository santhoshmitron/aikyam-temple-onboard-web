# 🚀 Quick Start Guide

## Getting Started in 5 Minutes

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Create `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://172.236.82.107:8080/core/api/v1
```

### 3. Start Development Server
```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

---

## 📱 Testing the Application

### Step 1: Login
1. Enter any 10-digit phone number (e.g., `9876543210`)
2. OTP is auto-filled in development (check the green box)
3. Click "Verify & Enter"
4. You're logged in! ✅

### Step 2: View Temples
- Dashboard shows all active temples
- Each temple card displays:
  - Temple name
  - Main deity
  - Description
  - Verification status
- Click "View Profile" to see full details

### Step 3: Onboard a Temple
1. Click "Onboard Temple" button
2. Fill the form in these tabs:
   - **Place Info**: Location details (name, coordinates, aliases)
   - **Deity Info**: Main deity and secondary deities
   - **Temple Info**: Temple details, website, history
   - **Timings**: Darshan timings and address
3. Click "Onboard Temple" to submit

### Step 4: View Temple Profile
1. Click "View Profile" on any temple card
2. See complete temple information:
   - History
   - Deities
   - Darshan timings
   - Contact information
   - Address

---

## 🎯 Key Features

### Authentication
- ✅ OTP-based login with phone number
- ✅ Automatic token storage
- ✅ Session persistence
- ✅ Auto-fill OTP in development

### Temple Management
- ✅ List all active temples
- ✅ View complete temple profiles
- ✅ Onboard new temples with full details
- ✅ Manage deity information
- ✅ Set darshan timings

### Beautiful UI
- ✅ Divine saffron and maroon theme
- ✅ Smooth animations
- ✅ Responsive design
- ✅ Toast notifications
- ✅ Loading states

---

## 🔌 API Endpoints Used

### Authentication
- `POST /auth/otp/request` - Request OTP
- `POST /auth/otp/verify` - Verify OTP and login

### Temples
- `GET /entities/temples?status=ACTIVE` - List active temples
- `GET /temples/{templeId}/profile` - Get temple details
- `POST /onboard/temple` - Create new temple

### Deities
- `POST /entities/deities` - Create deity (if not found)
- `GET /entities/deities` - List deities

---

## 🛠️ Development Commands

### Run Development Server
```bash
npm run dev
```

### Build for Production
```bash
npm run build
```

### Start Production Server
```bash
npm start
```

### Run Linter
```bash
npm run lint
```

---

## 📁 Project Structure

```
src/
├── app/
│   ├── dashboard/page.tsx    # Main dashboard
│   ├── login/page.tsx        # Login page
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Home page
├── components/
│   ├── LoginForm.tsx         # Login component
│   ├── OnboardTemple.tsx     # Temple onboarding
│   ├── TempleProfile.tsx     # Temple details view
│   ├── TempleHeader.tsx      # App header
│   └── ...
├── lib/
│   ├── api.ts               # API client
│   ├── auth-context.tsx     # Auth state
│   └── debug-api.ts         # Debug utilities
└── middleware.ts            # Auth middleware
```

---

## 🎨 Theming

### Colors
- **Saffron**: `#FF9933` - Primary color
- **Maroon**: `#8B1538` - Accent color
- **Cream**: `#FFF8F0` - Background

### CSS Classes
```css
.divine-button { /* Styled button */ }
.divine-card { /* Styled container */ }
.divine-input { /* Styled input */ }
.divine-glow { /* Glow effect */ }
.om-symbol { /* Om ॐ symbol */ }
```

---

## 🔐 Authentication Flow

```
User Input (Phone Number)
        ↓
POST /auth/otp/request
        ↓
OTP Received (Auto-filled)
        ↓
User Verifies
        ↓
POST /auth/otp/verify
        ↓
Access Token Received
        ↓
Token Stored (localStorage + cookie)
        ↓
Redirect to Dashboard
        ↓
All API Calls Include Token
```

---

## 🐛 Debugging

### Check Network Requests
1. Open DevTools (F12)
2. Go to Network tab
3. Look for API calls to `/core/api/v1/*`
4. Check request/response headers and body

### Check Authentication
1. Open DevTools Console
2. Run: `localStorage.getItem('temple_connect_token')`
3. Run: `localStorage.getItem('temple_connect_user')`

### Enable Console Logs
The app includes debug logging:
- 📤 Request logs: `console.log('📤 Submitting...')`
- 📥 Response logs: `console.log('✅ Response...')`
- ❌ Error logs: `console.error('❌ Error...')`

---

## 🚨 Common Issues

### Issue: "Failed to send OTP"
**Solution**: Check if API base URL is correct in `.env.local`

### Issue: "Invalid OTP"
**Solution**: Make sure you're using the OTP shown in the green box (auto-filled)

### Issue: "Failed to fetch temples"
**Solution**: Check network tab, ensure token is present, verify API server is running

### Issue: "Temple onboarding failed"
**Solution**: Check all required fields are filled, check browser console for error details

---

## 📞 API Test Credentials

### Test Phone Numbers
- `9876543210` - Valid 10-digit number
- `9686478846` - From API examples

### Test Temple Data
The API examples include:
- Dodda Basavana Gudi (Bull Temple)
- Halasuru Someshwara Temple
- Bidadi Mahadeva Cave Temple

---

## ✨ Tips & Tricks

### Tip 1: View API Responses
Use browser DevTools Network tab to inspect all API responses. Look for red (error) or green (success) status codes.

### Tip 2: Clear Cache
If things look weird, clear browser cache:
```bash
# In DevTools Console
localStorage.clear()
location.reload()
```

### Tip 3: Test Different Roles
Login with the provided OTP to test different user roles (DEVOTEE, TEMPLE_ADMIN, SYSTEM_ADMIN)

### Tip 4: Responsive Testing
Use Chrome DevTools device toolbar (Ctrl+Shift+M) to test mobile layouts

---

## 📚 Resources

- **Next.js Docs**: https://nextjs.org/docs
- **React Docs**: https://react.dev
- **Tailwind CSS**: https://tailwindcss.com
- **Framer Motion**: https://www.framer.com/motion
- **Lucide Icons**: https://lucide.dev

---

## 🎉 You're Ready!

You now have a fully functional AIKYAMA Temple Connect UI!

### Next Steps:
1. ✅ Explore the dashboard
2. ✅ Try onboarding a temple
3. ✅ View temple profiles
4. ✅ Test on mobile devices
5. ✅ Customize for your needs

**Happy coding! 🙏**
