# 🧪 AIKYAMA API Testing Guide

This guide provides curl examples for testing all AIKYAMA backend APIs.

## Base URL
```
http://172.236.82.107:8080/core/api/v1
```

---

## 🔐 Authentication APIs

### 1. Request OTP

**Endpoint**: `POST /auth/otp/request`

**Curl Command**:
```bash
curl --location 'http://172.236.82.107:8080/core/api/v1/auth/otp/request' \
--header 'Content-Type: application/json' \
--data '{
  "provider": "phone",
  "value": "+919876543210"
}'
```

**Response**:
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "data": {
    "success": true,
    "otp": "123456",
    "expiresInSeconds": 300
  },
  "timestamp": "2026-01-12T12:00:00Z"
}
```

---

### 2. Verify OTP

**Endpoint**: `POST /auth/otp/verify`

**Curl Command**:
```bash
curl --location 'http://172.236.82.107:8080/core/api/v1/auth/otp/verify' \
--header 'Content-Type: application/json' \
--data '{
  "provider": "phone",
  "value": "+919876543210",
  "otp": "123456",
  "deviceId": "web-device",
  "deviceType": "WEB",
  "appVersion": "1.0.0"
}'
```

**Response**:
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
    "tokenType": "Bearer",
    "expiresIn": 86400,
    "expiresAt": "2026-01-13T12:00:00Z",
    "refreshToken": "eyJhbGciOiJIUzI1NiJ9...",
    "user": {
      "id": "user_000001",
      "provider": "phone",
      "providerValue": "+919876543210",
      "roles": ["DEVOTEE", "SYSTEM_ADMIN"],
      "isProfileCreated": true,
      "verified": true,
      "role": "DEVOTEE"
    }
  },
  "timestamp": "2026-01-12T12:00:00Z"
}
```

**Save the access token**:
```bash
TOKEN="eyJhbGciOiJIUzI1NiJ9..."
```

---

## 🏛️ Temple APIs

### 3. List All Active Temples

**Endpoint**: `GET /entities/temples?status=ACTIVE&page=0&size=50`

**Curl Command**:
```bash
curl --location 'http://172.236.82.107:8080/core/api/v1/entities/temples?status=ACTIVE&page=0&size=50' \
--header 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...'
```

**Response**:
```json
{
  "success": true,
  "message": "Temples retrieved successfully",
  "data": {
    "content": [
      {
        "id": "temple_dodda_basavana_gudi_nandi_shai",
        "entityType": "temple",
        "names": {
          "canonical": "Dodda Basavana Gudi",
          "locale": {
            "kn": ["ದೊಡ್ಡ ಬಸವನಗುಡಿ"],
            "en": ["Bull Temple"],
            "hi": ["बुल टेम्पल"]
          }
        },
        "descriptions": {
          "locale": {
            "en": "Dodda Basavana Gudi, popularly known as the Bull Temple...",
            "kn": "ದೊಡ್ಡ ಬಸವನಗುಡಿ ಬೆಂಗಳೂರಿನ ಅತ್ಯಂತ ಪುರಾತನ...",
            "hi": "दोड्डा बसवाना गुड़ी बेंगलुरु के प्रसिद्ध..."
          }
        },
        "metadata": {
          "isVerified": false,
          "createdBy": "user_000002",
          "createdAt": "2026-01-04T09:11:31.495Z"
        },
        "temple": {
          "mainDeity": "deity_nandi_shaiv",
          "festivals": [],
          "locatedAt": "place_point_basavanagudi"
        },
        "status": "ACTIVE",
        "schemaVersion": 0
      }
    ],
    "totalPages": 1,
    "totalElements": 50
  }
}
```

---

### 4. Get Temple Profile

**Endpoint**: `GET /temples/{templeId}/profile`

**Curl Command**:
```bash
curl --location 'http://172.236.82.107:8080/core/api/v1/temples/temple_bidadi_mahadeva_cave_temple_shiva_shai/profile' \
--header 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...'
```

**Response**:
```json
{
  "success": true,
  "message": "Temple profile retrieved successfully",
  "data": {
    "id": "temple_profile_temple_bidadi_mahadeva_cave_temple_shiva_shai",
    "templeId": "temple_bidadi_mahadeva_cave_temple_shiva_shai",
    "names": {
      "official": "Bidadi Mahadeva Cave Temple",
      "local": "Bidadi Shiva Cave Temple"
    },
    "history": {
      "en": "A lesser-known ancient cave shrine dedicated to Lord Shiva...",
      "kn": "ಸಾಧುಗಳು ಧ್ಯಾನಕ್ಕೆ ಬಳಸುತ್ತಿದ್ದ...",
      "hi": "यह भगवान शिव को समर्पित..."
    },
    "placeId": "place_point_bidadi",
    "address": {
      "countryCode": "IN",
      "city": "Bidadi",
      "stateCode": "KA"
    },
    "deities": [
      {
        "deityId": "deity_shiva_shaiv",
        "role": "primary"
      }
    ],
    "establishment": {
      "year": 1200,
      "foundedBy": "Ancient Sages"
    },
    "timings": {
      "darshan": {
        "morning": {
          "open": "06:00",
          "close": "12:00"
        },
        "evening": {
          "open": "16:00",
          "close": "21:00"
        }
      }
    },
    "website": {
      "official": "https://bidadi-temple.com"
    },
    "helplines": [
      {
        "type": "GENERAL",
        "phone": "+91-XXXXXXXXXX"
      }
    ],
    "email": "info@bidadi-temple.com",
    "lastUpdatedAt": "2026-01-04T09:43:32.194Z"
  },
  "timestamp": "2026-01-12T12:00:00Z"
}
```

---

### 5. Onboard New Temple

**Endpoint**: `POST /onboard/temple`

**Curl Command**:
```bash
curl --location 'http://172.236.82.107:8080/core/api/v1/onboard/temple' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...' \
--data-raw '{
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
      "hi": ["भगवान शिव", "महादेव"],
      "kn": ["ಶಿವ", "ಮಹಾದೇವ"]
    },
    "descriptions": {
      "en": "The destroyer of evil and the transformer",
      "hi": "बुराई का नाश करने वाले और परिवर्तनकर्ता",
      "kn": "ಬುರಾಯಿ ನಾಶ ಮಾಡುವ"
    },
    "religion": "HINDUISM",
    "tradition": "SHAIVISM",
    "isSupremeDeity": true,
    "status": "ACTIVE"
  },
  "secondaryDeityNames": ["Ganesha", "Parvati", "Kartikeya"],
  "temple": {
    "canonicalName": "Kashi-Vishwanath-Varanasi",
    "localeNames": {
      "en": ["Kashi Vishwanath Temple"],
      "hi": ["काशी विश्वनाथ मंदिर"],
      "kn": ["ಕಾಶಿ ವಿಶ್ವನಾಥ ದೇವಾಲಯ"]
    },
    "descriptions": {
      "en": "One of the most famous Hindu temples dedicated to Lord Shiva",
      "hi": "भगवान शिव को समर्पित सबसे प्रसिद्ध हिंदू मंदिरों में से एक",
      "kn": "ಭಗವಾನ ಶಿವನಿಗೆ ಸಮರ್ಪಿತವಾದ"
    },
    "status": "ACTIVE"
  },
  "templeProfile": {
    "names": {
      "en": "Kashi Vishwanath Temple",
      "hi": "काशी विश्वनाथ मंदिर",
      "kn": "ಕಾಶಿ ವಿಶ್ವನಾಥ ದೇವಾಲಯ"
    },
    "history": {
      "en": "The temple has been destroyed and reconstructed several times in history.",
      "hi": "इतिहास में मंदिर को कई बार नष्ट और पुनर्निर्मित किया गया है।",
      "kn": "ಇತಿಹಾಸದಲ್ಲಿ ದೇವಾಲಯವನ್ನು ಹಲವಾರು ಬಾರಿ ನಾಶ"
    },
    "establishment": {
      "year": 1780,
      "foundedBy": "Ahilyabai Holkar"
    },
    "timings": {
      "darshan": {
        "morning": {
          "open": "03:00",
          "close": "11:00"
        },
        "evening": {
          "open": "12:30",
          "close": "23:00"
        }
      },
      "specialDays": {
        "MONDAY": {
          "open": "02:30",
          "close": "23:30"
        }
      }
    },
    "website": {
      "official": "https://shrikashivishwanath.org",
      "donation": "https://shrikashivishwanath.org/donation"
    },
    "helplines": [
      {
        "type": "GENERAL",
        "phone": "+91-542-2392629",
        "language": ["en", "hi"]
      }
    ],
    "email": "info@shrikashivishwanath.org",
    "address": {
      "area": "Lahori Tola",
      "city": "Varanasi",
      "district": "Varanasi",
      "stateCode": "UP",
      "countryCode": "IN",
      "pincode": "221001"
    },
    "verified": true
  }
}'
```

**Response**:
```json
{
  "success": true,
  "message": "Temple onboarded successfully",
  "data": {
    "id": "temple_new_id",
    "entityType": "temple",
    "status": "ACTIVE"
  }
}
```

---

## 🙏 Deity APIs

### 6. Create Deity

**Endpoint**: `POST /entities/deities`

**Curl Command**:
```bash
curl --location 'http://172.236.82.107:8080/core/api/v1/entities/deities' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...' \
--data '{
  "canonicalName": "Ganesha",
  "localeNames": {
    "en": ["Ganesha", "Ganesh"],
    "hi": ["गणेश", "गणपति"],
    "kn": ["ಗಣೇಶ", "ಗಣಪತಿ"]
  },
  "descriptions": {
    "en": "The remover of obstacles",
    "hi": "बाधाओं को दूर करने वाले",
    "kn": "ಅಡ್ಡಚಾಟಿಗಳನ್ನು ತೆಗೆದುಹಾಕುವವ"
  },
  "religion": "HINDUISM",
  "tradition": "SMARTA",
  "isSupremeDeity": false,
  "status": "ACTIVE"
}'
```

**Response**:
```json
{
  "success": true,
  "message": "Deity created successfully",
  "data": {
    "id": "deity_ganesha_new",
    "canonicalName": "Ganesha",
    "status": "ACTIVE"
  }
}
```

---

### 7. List Deities

**Endpoint**: `GET /entities/deities?page=0&size=50`

**Curl Command**:
```bash
curl --location 'http://172.236.82.107:8080/core/api/v1/entities/deities?page=0&size=50' \
--header 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...'
```

**Response**:
```json
{
  "success": true,
  "message": "Deities retrieved successfully",
  "data": {
    "content": [
      {
        "id": "deity_shiva_shaiv",
        "canonicalName": "Shiva",
        "localeNames": {
          "en": ["Lord Shiva", "Mahadev"],
          "hi": ["भगवान शिव"],
          "kn": ["ಶಿವ"]
        },
        "status": "ACTIVE",
        "religion": "HINDUISM",
        "tradition": "SHAIVISM"
      },
      {
        "id": "deity_ganesha_smarta",
        "canonicalName": "Ganesha",
        "localeNames": {
          "en": ["Ganesha", "Ganesh"],
          "hi": ["गणेश"],
          "kn": ["ಗಣೇಶ"]
        },
        "status": "ACTIVE",
        "religion": "HINDUISM",
        "tradition": "SMARTA"
      }
    ],
    "totalPages": 1,
    "totalElements": 50
  }
}
```

---

## 📋 Using Authorization Header

For all protected endpoints, include the Authorization header:

```bash
--header 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

Replace `YOUR_ACCESS_TOKEN` with the token received from the OTP verification response.

---

## 🔧 Testing in Postman

### 1. Import Collection
- Create new collection "AIKYAMA Temple Connect"
- Add these requests

### 2. Environment Variables
Create Postman environment with:
- `base_url`: `http://172.236.82.107:8080/core/api/v1`
- `token`: (set after OTP verification)
- `phone`: `9876543210`

### 3. Test Flow
1. **Request OTP** → Get OTP from response
2. **Verify OTP** → Get token, save to `{{token}}`
3. **List Temples** → Use `{{token}}` header
4. **Get Temple Profile** → Use temple ID from list
5. **Onboard Temple** → Submit new temple data

---

## 🧪 Example Test Workflow

### Step 1: Get OTP
```bash
curl -X POST http://172.236.82.107:8080/core/api/v1/auth/otp/request \
  -H "Content-Type: application/json" \
  -d '{"provider":"phone","value":"+919876543210"}'
```
**Copy OTP from response** → e.g., `123456`

---

### Step 2: Verify OTP
```bash
curl -X POST http://172.236.82.107:8080/core/api/v1/auth/otp/verify \
  -H "Content-Type: application/json" \
  -d '{
    "provider":"phone",
    "value":"+919876543210",
    "otp":"123456",
    "deviceId":"web-device",
    "deviceType":"WEB",
    "appVersion":"1.0.0"
  }'
```
**Copy token from response**

---

### Step 3: List Temples
```bash
TOKEN="eyJhbGciOiJIUzI1NiJ9..."
curl -X GET http://172.236.82.107:8080/core/api/v1/entities/temples?status=ACTIVE \
  -H "Authorization: Bearer $TOKEN"
```

---

### Step 4: Get Temple Profile
```bash
TOKEN="eyJhbGciOiJIUzI1NiJ9..."
TEMPLE_ID="temple_dodda_basavana_gudi_nandi_shai"
curl -X GET "http://172.236.82.107:8080/core/api/v1/temples/$TEMPLE_ID/profile" \
  -H "Authorization: Bearer $TOKEN"
```

---

### Step 5: Onboard Temple
```bash
TOKEN="eyJhbGciOiJIUzI1NiJ9..."
curl -X POST http://172.236.82.107:8080/core/api/v1/onboard/temple \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{ ... temple data ... }'
```

---

## 💡 Tips

1. **Save Token**: Store the token in a variable to reuse in multiple requests
2. **Check Status Code**: 200 = Success, 401 = Unauthorized, 400 = Bad Request
3. **Use jq for formatting**: `curl ... | jq '.'`
4. **Test in Postman**: Use GUI for easier testing with saved requests
5. **Check Response**: Always verify the `"success": true` field

---

## 🐛 Troubleshooting

### 401 Unauthorized
- Token expired (validity: 24 hours)
- Token not included in header
- Wrong token format

**Solution**: Get new token by verifying OTP again

### 400 Bad Request
- Missing required fields
- Wrong data format
- Invalid field values

**Solution**: Check request payload matches API specification

### 500 Internal Server Error
- Server issue
- Database connection problem
- API bug

**Solution**: Contact API support or check server logs

---

## 📚 Reference

- **API Server**: http://172.236.82.107:8080
- **Base Path**: `/core/api/v1`
- **Auth Type**: Bearer Token (JWT)
- **Content-Type**: application/json
- **Token Expiry**: 24 hours (86400 seconds)

---

**Happy Testing! 🙏**
