# 🏛️ AIKYAMA Temple Connect UI

A beautiful, divine digital experience for managing Hindu temples and their sacred information. Built with Next.js, React, and modern web technologies.

## ✨ Features

### 🔐 Authentication
- **OTP-based Login**: Secure phone-based authentication with OTP verification
- **Session Management**: Automatic token storage and session handling
- **Role-based Access**: Support for different user roles (DEVOTEE, TEMPLE_ADMIN, SYSTEM_ADMIN)

### 🏛️ Temple Management
- **List Active Temples**: View all active temples with detailed information
- **Temple Profiles**: View comprehensive temple details including:
  - History and establishment information
  - Main and secondary deities
  - Darshan (prayer viewing) timings
  - Contact information (phone, email, website)
  - Address and location details
- **Onboard Temples**: Add new temples with complete information:
  - Place details (name, coordinates, aliases)
  - Main deity information
  - Temple profile (history, establishment, timings)
  - Contact and address details

### 🎨 Beautiful UI
- **Divine Theme**: Saffron, maroon, and cream color scheme inspired by Indian temple aesthetics
- **Smooth Animations**: Framer Motion animations for delightful user interactions
- **Responsive Design**: Mobile, tablet, and desktop optimized layouts
- **Accessible**: WCAG compliant with proper ARIA labels and semantic HTML

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>

# Install dependencies
npm install

# Set environment variables
cp .env.local.example .env.local

# Configure API endpoint
NEXT_PUBLIC_API_URL=http://172.236.82.107:8080/core/api/v1
```

### Running the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

## 🏗️ Project Structure

```
├── app/
│   ├── dashboard/      # Main temple listing dashboard
│   ├── login/          # OTP-based login page
│   ├── layout.tsx      # Root layout with auth provider
│   └── page.tsx        # Home page (redirects to dashboard)
├── components/
│   ├── LoginForm.tsx              # OTP login component
│   ├── OnboardTemple.tsx          # Temple onboarding modal
│   ├── TempleProfile.tsx          # Temple details display
│   ├── TempleHeader.tsx           # App header with user menu
│   ├── ProtectedRoute.tsx         # Route protection component
│   └── LoadingSpinner.tsx         # Loading state component
├── lib/
│   ├── api.ts          # API client with all endpoints
│   ├── auth-context.tsx # Authentication context
│   ├── debug-api.ts    # API debugging utilities
│   └── utils.ts        # Utility functions
└── middleware.ts       # Next.js middleware for auth

```

## 🔌 API Integration

### Base URL
```
http://172.236.82.107:8080/core/api/v1
```

### Authentication Endpoints

#### Request OTP
```typescript
POST /auth/otp/request
{
  "provider": "phone",
  "value": "+919876543210"
}
```

#### Verify OTP
```typescript
POST /auth/otp/verify
{
  "provider": "phone",
  "value": "+919876543210",
  "otp": "123456",
  "deviceId": "web-device",
  "deviceType": "WEB",
  "appVersion": "1.0.0"
}
```

### Temple Endpoints

#### List Active Temples
```typescript
GET /entities/temples?status=ACTIVE&page=0&size=50
```

Response:
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "id": "temple_id",
        "entityType": "temple",
        "names": {
          "canonical": "Temple Name",
          "locale": {
            "en": ["Temple Name"],
            "kn": ["ದೇವಸ್ಥಾನ"]
          }
        },
        "descriptions": {
          "locale": {
            "en": "Description...",
            "kn": "ವಿವರಣೆ..."
          }
        },
        "temple": {
          "mainDeity": "deity_id",
          "locatedAt": "place_id"
        },
        "status": "ACTIVE"
      }
    ]
  }
}
```

#### Get Temple Profile
```typescript
GET /temples/{templeId}/profile
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "temple_profile_id",
    "templeId": "temple_id",
    "names": {
      "official": "Kashi Vishwanath Temple",
      "local": "काशी विश्वनाथ मंदिर"
    },
    "history": {
      "en": "History text...",
      "kn": "ಇತಿಹಾಸ..."
    },
    "establishment": {
      "year": 1780,
      "foundedBy": "Founder Name"
    },
    "timings": {
      "darshan": {
        "morning": { "open": "03:00", "close": "11:00" },
        "evening": { "open": "12:30", "close": "23:00" }
      }
    },
    "address": {
      "city": "Varanasi",
      "stateCode": "UP",
      "countryCode": "IN",
      "pincode": "221001"
    },
    "deities": [
      {
        "deityId": "deity_shiva_shaiv",
        "role": "primary"
      }
    ]
  }
}
```

#### Onboard New Temple
```typescript
POST /onboard/temple
{
  "place": {
    "canonicalName": "Varanasi",
    "aliases": ["Kashi", "Banaras"],
    "description": "The spiritual capital of India",
    "geo": {
      "type": "Point",
      "coordinates": [82.9739, 25.3176]
    },
    "countryCode": "IN"
  },
  "mainDeity": {
    "canonicalName": "Shiva",
    "localeNames": {
      "en": ["Lord Shiva", "Mahadev"],
      "hi": ["भगवान शिव", "महादेव"]
    },
    "descriptions": {
      "en": "The destroyer of evil",
      "hi": "बुराई का नाश करने वाले"
    },
    "religion": "HINDUISM",
    "tradition": "SHAIVISM",
    "isSupremeDeity": true,
    "status": "ACTIVE"
  },
  "secondaryDeityNames": ["Ganesha", "Parvati"],
  "temple": {
    "canonicalName": "Kashi Vishwanath",
    "localeNames": {
      "en": ["Kashi Vishwanath Temple"],
      "hi": ["काशी विश्वनाथ मंदिर"]
    },
    "descriptions": {
      "en": "One of the most famous temples",
      "hi": "सबसे प्रसिद्ध मंदिरों में से एक"
    },
    "status": "ACTIVE"
  },
  "templeProfile": {
    "names": {
      "en": "Kashi Vishwanath Temple",
      "hi": "काशी विश्वनाथ मंदिर"
    },
    "history": {
      "en": "The temple has been rebuilt several times...",
      "hi": "मंदिर को कई बार पुनर्निर्मित किया गया है..."
    },
    "establishment": {
      "year": 1780,
      "foundedBy": "Ahilyabai Holkar"
    },
    "timings": {
      "darshan": {
        "morning": { "open": "03:00", "close": "11:00" },
        "evening": { "open": "12:30", "close": "23:00" }
      }
    },
    "website": {
      "official": "https://example.com"
    },
    "helplines": [
      {
        "type": "GENERAL",
        "phone": "+91-542-2392629",
        "language": ["en", "hi"]
      }
    ],
    "email": "info@temple.com",
    "address": {
      "city": "Varanasi",
      "stateCode": "UP",
      "countryCode": "IN",
      "pincode": "221001"
    },
    "verified": false
  }
}
```

### Deity Endpoints

#### Create Deity
```typescript
POST /entities/deities
{
  "canonicalName": "Ganesha",
  "localeNames": {
    "en": ["Ganesha", "Ganesh"],
    "hi": ["गणेश", "गणपति"]
  },
  "descriptions": {
    "en": "The remover of obstacles",
    "hi": "बाधाओं को दूर करने वाले"
  },
  "religion": "HINDUISM",
  "tradition": "SMARTA",
  "isSupremeDeity": false,
  "status": "ACTIVE"
}
```

## 🎨 Theming

The app uses a custom Tailwind CSS configuration with a divine Indian temple color palette:

```css
/* Saffron (Orange) - Primary Color */
--color-saffron: #FF9933

/* Maroon (Deep Red) - Accent Color */
--color-maroon: #8B1538

/* Cream - Background Color */
--color-cream: #FFF8F0
```

Custom CSS classes:
- `.divine-button` - Styled primary button
- `.divine-card` - Styled card container
- `.divine-input` - Styled form input
- `.divine-glow` - Glowing effect
- `.om-symbol` - Om (ॐ) symbol styling

## 🔐 Authentication Flow

1. **User enters phone number** → Send OTP request
2. **OTP received** → Auto-filled in development
3. **User verifies OTP** → Receive access token
4. **Token stored** → In localStorage and as cookie
5. **Authenticated requests** → Token automatically added to all API calls

## 🛡️ Error Handling

- **401 Unauthorized**: Automatically clears auth data and redirects to login
- **Network Errors**: Toast notifications with error messages
- **Validation Errors**: Field-level error messages
- **API Errors**: User-friendly error descriptions from backend

## 📱 Responsive Design

- **Mobile**: Single column layout, touch-optimized
- **Tablet**: Two column layout
- **Desktop**: Three column grid layout

## 🚀 Build & Deployment

### Build for Production
```bash
npm run build
```

### Start Production Server
```bash
npm start
```

### Export Static HTML (if needed)
```bash
npm run export
```

## 📦 Dependencies

### Core
- **Next.js**: React framework for production
- **React**: UI library
- **TypeScript**: Type safety

### UI & Animation
- **Framer Motion**: Animation library
- **React Hot Toast**: Toast notifications
- **Lucide React**: Icon library
- **Tailwind CSS**: Utility-first CSS

### API & Data
- **Axios**: HTTP client
- **snakecase-keys**: Case conversion for API requests
- **camelcase-keys**: Case conversion for API responses

## 🔧 Configuration

### Environment Variables

Create `.env.local`:
```env
# API Configuration
NEXT_PUBLIC_API_URL=http://172.236.82.107:8080/core/api/v1

# Optional: Analytics, etc.
NEXT_PUBLIC_APP_NAME=AIKYAMA Temple Connect
```

## 📝 Development Notes

### Adding New API Endpoints

1. Add to `lib/api.ts`:
```typescript
export const newAPI = {
  endpoint: (params) => {
    return api.post('/new-endpoint', params)
  }
}
```

2. Use in components:
```typescript
import { newAPI } from '@/lib/api'
const response = await newAPI.endpoint(data)
```

### Authentication Context

Access auth state anywhere:
```typescript
import { useAuth } from '@/lib/auth-context'

export default function MyComponent() {
  const { user, token, login, logout, isLoading } = useAuth()
  // Use auth state...
}
```

## 🐛 Debugging

### Enable API Logging

The app includes debug logging for all API calls. Check browser console for:
- 📤 Request logs with payload
- 📥 Response logs with data
- ❌ Error logs with details

### Debug Storage

Check localStorage in DevTools:
- `temple_connect_token` - JWT access token
- `temple_connect_user` - Logged-in user data

## 📄 License

This project is part of the AIKYAMA initiative for digital temple management.

## 🙏 Contributing

We welcome contributions! Please follow:
1. Create feature branches
2. Write meaningful commit messages
3. Submit PRs with descriptions
4. Follow code style (we use ESLint + Prettier)

## 📧 Support

For issues or questions:
- Create GitHub issues
- Contact the AIKYAMA team

---

**Built with ❤️ for the divine digital experience**
